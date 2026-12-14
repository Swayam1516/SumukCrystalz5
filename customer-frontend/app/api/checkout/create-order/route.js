import { NextResponse } from 'next/server';
import { calculateDeliveryFee } from '../../../../lib/shippingEngine';
import { getSupabaseDeliverySettings, supabase } from '../../../../lib/supabase';

const KEY_ID = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';

export async function POST(request) {
    try {
        const body = await request.json();
        const { items, shippingAddress, buyerName, buyerEmail } = body;

        // Strict input validation
        if (!items || !Array.isArray(items) || items.length === 0) {
            return NextResponse.json({ error: 'Cart is empty. Please select crystal specimens.' }, { status: 400 });
        }

        if (!buyerName ? .trim() ||
            !buyerEmail ? .trim() ||
            !shippingAddress ? .line1 ? .trim() ||
            !shippingAddress ? .city ? .trim() ||
            !shippingAddress ? .state ? .trim() ||
            !shippingAddress ? .postalCode ? .trim()
        ) {
            return NextResponse.json({ error: 'All delivery address fields marked with * are required.' }, { status: 400 });
        }

        const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:4000';

        // 1. Forward to Backend Payment Engine (Source of Truth)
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

        // 2. Standalone Zero-Trust Price Computation
        // Standalone fallback: never trust client prices
        let subtotal = 0;
        const productIds = items.map((line) => String(line.productId || line.id)).filter(Boolean);
        const { data: liveProducts, error: productsError } = await supabase
            .from('products')
            .select('id, name, price, stock_count, total_stock, variants, active')
            .in('id', productIds);

        if (productsError) throw new Error('Unable to verify live product prices.');

        const productMap = new Map((liveProducts || []).map((product) => [String(product.id), product]));
        const orderItems = [];

        for (const line of items) {
            const productId = String(line.productId || line.id || '');
            const product = productMap.get(productId);
            if (!product || product.active === false) throw new Error('One or more cart items are unavailable.');

            const quantity = Math.max(1, parseInt(line.quantity, 10) || 1);
            const stock = product.stock_count ? ? product.total_stock;
            if (stock !== null && stock !== undefined && Number(stock) < quantity) {
                throw new Error(`Insufficient stock for ${product.name}.`);
            }

            let unitPrice = Number(product.price || 0);
            const variantLabel = line.variantLabel || line.variantName || '';
            const variant = (product.variants || []).find((entry) =>
                entry.name === variantLabel || entry.sizeOrWeight === variantLabel || entry.label === variantLabel
            );
            if (variant && Number.isFinite(Number(variant.price))) unitPrice = Number(variant.price);
            if (!Number.isFinite(unitPrice) || unitPrice <= 0) throw new Error(`Invalid live price for ${product.name}.`);

            subtotal += unitPrice * quantity;
            orderItems.push({
                productId,
                name: product.name,
                variantLabel,
                unitPrice,
                price: unitPrice,
                quantity,
            });
        }

        const deliverySettings = await getSupabaseDeliverySettings().catch(() => null);
        const shippingCalc = await calculateDeliveryFee(shippingAddress.postalCode, subtotal, deliverySettings || undefined);
        const shippingFee = Number(shippingCalc ? .fee ? ? 0);
        const total = subtotal + shippingFee;
        const amountInPaise = Math.round(total * 100);

        if (!KEY_ID || !KEY_SECRET || KEY_ID.includes('xxxx') || KEY_SECRET.includes('xxxx')) {
            return NextResponse.json({ error: 'Razorpay is not configured.' }, { status: 503 });
        }

        const orderNumber = `ORD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
        let razorpayOrderId = null;

        // Call Official Razorpay Orders API
        if (KEY_ID && KEY_SECRET && !KEY_ID.includes('xxxx') && !KEY_SECRET.includes('xxxx')) {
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
              buyerPhone: (shippingAddress.phone || '').trim(),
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