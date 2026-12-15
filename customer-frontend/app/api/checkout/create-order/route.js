import { NextResponse } from 'next/server';
import { calculateDeliveryFee } from '../../../../lib/shippingEngine';
import { getSupabaseDeliverySettings, supabase } from '../../../../lib/supabase';

const KEY_ID = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';

export async function POST(request) {
  try {
    const body = await request.json();
    const { items, shippingAddress, buyerName, buyerEmail } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'Cart is empty. Please select crystal specimens.' }, { status: 400 });
    }

    const cleanPhone = String(shippingAddress?.phone || body.buyerPhone || '').replace(/\D/g, '');
    const cleanPin = String(shippingAddress?.postalCode || shippingAddress?.pincode || '').replace(/\D/g, '');
    const cleanLine1 = String(shippingAddress?.line1 || shippingAddress?.address_line_1 || '').trim();

    if (
      !buyerName?.trim() ||
      !buyerEmail?.trim() ||
      !cleanLine1 ||
      !shippingAddress?.city?.trim() ||
      !shippingAddress?.state?.trim() ||
      !/^\d{10}$/.test(cleanPhone) ||
      !/^\d{6}$/.test(cleanPin)
    ) {
      return NextResponse.json(
        { error: 'All delivery address fields, 10-digit phone, and 6-digit PIN code are required.' },
        { status: 400 }
      );
    }

    if (
      cleanLine1.toLowerCase().includes('villa 14') ||
      cleanLine1.toLowerCase().includes('suite 402') ||
      cleanPin === '411045'
    ) {
      return NextResponse.json({ error: 'Please provide an authentic shipping address.' }, { status: 400 });
    }

    const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_BASE || '';

    // 1. Forward to Backend Payment Engine when configured
    if (backendUrl) {
      try {
        const res = await fetch(`${backendUrl}/api/payment/create-order`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (res.status < 500 && data.amount && (data.razorpayOrderId || data.orderId)) {
          return NextResponse.json(data, { status: res.status });
        }
      } catch (err) {
        console.warn('Backend proxy create-order notice, calculating via Supabase product records:', err.message);
      }
    }

    // 2. Authoritative Zero-Trust Price & Stock Computation from Supabase
    let subtotal = 0;
    const productIds = items.map((line) => String(line.productId || line.id)).filter(Boolean);
    const { data: liveProducts, error: productsError } = await supabase
      .from('products')
      .select('*, product_variants(*)')
      .in('id', productIds);

    if (productsError) throw new Error('Unable to verify live product prices.');

    const productMap = new Map((liveProducts || []).map((product) => [String(product.id), product]));

    for (const line of items) {
      const productId = String(line.productId || line.id || '');
      const product = productMap.get(productId);
      if (!product || product.active === false) {
        throw new Error(`Specimen "${line.name || productId}" is currently unavailable.`);
      }

      const quantity = Math.max(1, parseInt(line.quantity, 10) || 1);
      const activeVariants = (product.product_variants || []).filter((v) => v.available !== false);

      let unitPrice = Number(product.selling_price ?? product.price ?? product.base_price ?? 0);
      let availableStock =
        activeVariants.length > 0
          ? activeVariants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)
          : product.total_stock ?? product.stock_count ?? 0;

      const variantLabel = line.variantLabel || line.variantName || '';
      if (variantLabel || line.variantId) {
        const matchedVariant = activeVariants.find(
          (v) =>
            (line.variantId && String(v.id) === String(line.variantId)) ||
            (variantLabel && (v.variant_name === variantLabel || v.name === variantLabel || v.bead_size === variantLabel))
        );
        if (matchedVariant) {
          const vPrice = Number(matchedVariant.selling_price ?? matchedVariant.price ?? 0);
          if (vPrice > 0) unitPrice = vPrice;
          if (matchedVariant.stock !== undefined && matchedVariant.stock !== null) {
            availableStock = Number(matchedVariant.stock);
          }
        }
      }

      if (Number(availableStock) <= 0) {
        return NextResponse.json({ error: `Out of stock / Not available for ${product.name}` }, { status: 400 });
      }
      if (quantity > Number(availableStock)) {
        return NextResponse.json(
          { error: `Not available — only ${availableStock} left in stock for ${product.name}` },
          { status: 400 }
        );
      }

      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        throw new Error(`Invalid live price for ${product.name}.`);
      }

      subtotal += unitPrice * quantity;
    }

    const deliverySettings = await getSupabaseDeliverySettings().catch(() => null);
    const shippingCalc = await calculateDeliveryFee(cleanPin, subtotal, deliverySettings || undefined);
    const shippingFee = Number(shippingCalc?.fee ?? 0);
    const total = subtotal + shippingFee;
    const amountInPaise = Math.round(total * 100);

    if (!KEY_ID || !KEY_SECRET || KEY_ID.includes('xxxx') || KEY_SECRET.includes('xxxx')) {
      return NextResponse.json({ error: 'Razorpay is not configured.' }, { status: 503 });
    }

    const orderNumber = `ORD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    let razorpayOrderId = null;

    try {
      const authHeader = `Basic ${Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString('base64')}`;
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountInPaise,
          currency: 'INR',
          receipt: `rcpt_${orderNumber.slice(-10)}`,
          payment_capture: 1,
          notes: {
            orderNumber,
            buyerName: buyerName.trim(),
            buyerEmail: buyerEmail.trim().toLowerCase(),
            buyerPhone: cleanPhone,
            subtotal: String(subtotal),
            shippingFee: String(shippingFee),
          },
        }),
      });

      if (rzpRes.ok) {
        const rzpData = await rzpRes.json();
        razorpayOrderId = rzpData.id;
      } else {
        const errData = await rzpRes.json().catch(() => ({}));
        return NextResponse.json({ error: errData.error?.description || 'Razorpay order creation failed.' }, { status: 502 });
      }
    } catch (err) {
      return NextResponse.json({ error: 'Razorpay Gateway unreachable: ' + err.message }, { status: 502 });
    }

    if (!razorpayOrderId) {
      return NextResponse.json({ error: 'Razorpay did not return an order ID.' }, { status: 502 });
    }

    return NextResponse.json({
      success: true,
      orderId: orderNumber,
      razorpayOrderId,
      amount: amountInPaise,
      amountInRupees: total,
      currency: 'INR',
      keyId: KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
      subtotal,
      shippingFee,
      total,
      buyerName: buyerName.trim(),
      buyerEmail: buyerEmail.trim().toLowerCase(),
    });
  } catch (err) {
    console.error('Create-order API Exception:', err);
    return NextResponse.json({ error: 'Failed to initialize order: ' + err.message }, { status: 500 });
  }
}