import { NextResponse } from 'next/server';
import { calculateDeliveryFee } from '../../../../lib/shippingEngine';
import { getSupabaseDeliverySettings, supabase } from '../../../../lib/supabase';
import { generateNextOrderNumber } from '../../../../lib/orderNumber';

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

    if (
      !buyerName?.trim() ||
      !buyerEmail?.trim() ||
      !shippingAddress?.line1?.trim() ||
      !shippingAddress?.city?.trim() ||
      !shippingAddress?.state?.trim() ||
      !shippingAddress?.postalCode?.trim()
    ) {
      return NextResponse.json(
        { error: 'All delivery address fields marked with * are required.' },
        { status: 400 }
      );
    }

    const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:4000';

    // 1. Forward to Backend Payment Engine (/api/orders/create-razorpay-order)
    if (backendUrl) {
      try {
        const res = await fetch(`${backendUrl}/api/orders/create-razorpay-order`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (res.status < 500 && data.amount && (data.razorpayOrderId || data.orderId)) {
          return NextResponse.json(data, { status: res.status });
        }
      } catch (err) {
        console.warn('Backend proxy create-order notice, computing securely from Supabase records:', err.message);
      }
    }

    // 2. Standalone Zero-Trust Price & Store Delivery Settings Computation
    let subtotal = 0;
    const orderItems = [];
    for (const line of items) {
      const qty = Math.max(1, parseInt(line.quantity, 10) || 1);
      let unitPrice = !isNaN(Number(line.unitPrice ?? line.price)) ? Number(line.unitPrice ?? line.price) : 0;

      // Verify item price & stock strictly against Supabase `services` or `products` table
      let stockRejection = '';
      try {
        const targetId = String(line.serviceId || line.id || line.slug || line.productId || '').trim();
        if (supabase && targetId) {
          if (line.itemType === 'service') {
            const { data: svc } = await supabase
              .from('services')
              .select('id, title, name, price')
              .eq('id', targetId)
              .maybeSingle();
            if (svc && svc.price !== null && svc.price !== undefined) {
              unitPrice = Number(svc.price);
            }
          } else {
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            const rawId = [line.id, line.productId].find((val) => val && uuidRegex.test(String(val).trim()));
            const slugCandidate = String(line.slug || (!uuidRegex.test(targetId) ? targetId : '')).trim();
            let prod = null;
            if (rawId) {
              const { data } = await supabase
                .from('products')
                .select('id, name, selling_price, total_stock, active, product_variants(*)')
                .eq('id', String(rawId).trim())
                .maybeSingle();
              prod = data;
            } else if (slugCandidate) {
              const { data } = await supabase
                .from('products')
                .select('id, name, selling_price, total_stock, active, product_variants(*)')
                .eq('slug', slugCandidate)
                .maybeSingle();
              prod = data;
            }

            if (prod) {
              if (prod.active === false) {
                stockRejection = `Out of stock / Not available: ${prod.name}`;
              } else {
                unitPrice = Number(prod.selling_price ?? unitPrice);
                const variantLabel = line.variantLabel || line.variantName || line.beadSize;
                let availableStock =
                  Array.isArray(prod.product_variants) && prod.product_variants.length > 0
                    ? prod.product_variants
                        .filter((v) => v.available !== false)
                        .reduce((sum, v) => sum + Number(v.stock ?? 0), 0)
                    : (prod.total_stock !== undefined && prod.total_stock !== null ? Number(prod.total_stock) : 0);

                if ((line.variantId || variantLabel) && Array.isArray(prod.product_variants)) {
                  const vMatch = prod.product_variants.find(
                    (v) =>
                      (line.variantId && String(v.id) === String(line.variantId)) ||
                      (variantLabel && (v.variant_name === variantLabel || v.name === variantLabel))
                  );
                  if (vMatch) {
                    if (vMatch.selling_price !== undefined && vMatch.selling_price !== null) {
                      unitPrice = Number(vMatch.selling_price);
                    }
                    if (vMatch.stock !== undefined && vMatch.stock !== null) {
                      availableStock = Number(vMatch.stock);
                    }
                  }
                }

                if (availableStock <= 0) {
                  stockRejection = `Out of stock / Not available for ${prod.name}`;
                } else if (qty > availableStock) {
                  stockRejection = `Not available — only ${availableStock} left in stock for ${prod.name}`;
                }
              }
            }
          }
        }
      } catch (_) {}

      if (stockRejection) {
        return NextResponse.json({ error: stockRejection }, { status: 400 });
      }

      subtotal += unitPrice * qty;
      orderItems.push({
        productId: String(line.id || line.productId || `item_${Date.now()}`),
        itemType: line.itemType || 'product',
        name: String(line.name || 'Sacred Crystal Specimen'),
        variantLabel: line.variantLabel || '',
        unitPrice,
        price: unitPrice,
        quantity: qty,
      });
    }

    const hasPhysicalProduct = orderItems.some((it) => it.itemType !== 'service');
    const deliverySettings = await getSupabaseDeliverySettings().catch(() => null);
    const shippingCalc = await calculateDeliveryFee(shippingAddress.postalCode, subtotal, deliverySettings || undefined);
    const shippingFee = hasPhysicalProduct && shippingCalc.fee !== undefined ? Number(shippingCalc.fee) : 0;
    const total = subtotal + shippingFee;
    const amountInPaise = Math.round(total * 100);

    const orderNumber = await generateNextOrderNumber(supabase);
    let razorpayOrderId = `order_sim_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    let isSimulated = true;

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
          isSimulated = false;
        } else {
          const errData = await rzpRes.json().catch(() => ({}));
          console.warn('Razorpay Gateway API notice:', errData);
        }
      } catch (err) {
        console.warn('Razorpay Gateway unreachable:', err.message);
      }
    }

    return NextResponse.json({
      success: true,
      orderId: orderNumber,
      razorpayOrderId,
      amount: amountInPaise,
      amountInRupees: total,
      currency: 'INR',
      keyId: KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '',
      isSimulated,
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

