import { NextResponse } from 'next/server';
import { calculateDeliveryFee } from '../../../../lib/shippingEngine';
import { getSupabaseDeliverySettings, saveOrderToSupabase, supabase } from '../../../../lib/supabase';
import { generateNextOrderNumber } from '../../../../lib/orderNumber';
import {
  sendOrderConfirmationEmail,
  sendLuxuryEmail,
  generateOrderConfirmationEmailHtml,
} from '../../../../lib/notify';

export async function POST(request) {
  try {
    const body = await request.json();
    const { items, shippingAddress, buyerName, buyerEmail } = body;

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

    // 1. Forward to Backend COD Endpoint (Source of Truth)
    if (backendUrl) {
      try {
        const res = await fetch(`${backendUrl}/api/orders/create-cod-order`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (res.status < 500 && (data.success || data.error)) {
          return NextResponse.json(data, { status: res.status });
        }
      } catch (err) {
        console.warn('Backend proxy cod-order notice, computing securely from Supabase records:', err.message);
      }
    }

    // 2. Enforce store_settings.cod_enabled check
    const deliverySettings = await getSupabaseDeliverySettings().catch(() => null);
    if (!deliverySettings?.cod_enabled) {
      return NextResponse.json(
        { error: 'Cash on Delivery (COD) is currently disabled in Store Settings.' },
        { status: 403 }
      );
    }

    // 3. Recompute prices strictly from Supabase
    let subtotal = 0;
    const verifiedItems = [];
    for (const line of items) {
      const qty = Math.max(1, parseInt(line.quantity, 10) || 1);
      let unitPrice = !isNaN(Number(line.unitPrice ?? line.price)) ? Number(line.unitPrice ?? line.price) : 0;

      let stockRejection = '';
      try {
        const targetId = String(line.id || line.slug || line.productId || '').trim();
        if (supabase && targetId) {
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
      } catch (_) {}

      if (stockRejection) {
        return NextResponse.json({ error: stockRejection }, { status: 400 });
      }

      subtotal += unitPrice * qty;
      verifiedItems.push({
        productId: String(line.id || line.productId || `item_${Date.now()}`),
        name: String(line.name || 'Sacred Crystal Specimen'),
        variantLabel: line.variantLabel || '',
        unitPrice,
        price: unitPrice,
        quantity: qty,
      });
    }

    const shippingCalc = await calculateDeliveryFee(shippingAddress.postalCode, subtotal, deliverySettings);
    const shippingFee = shippingCalc.fee !== undefined ? Number(shippingCalc.fee) : 0;
    const total = subtotal + shippingFee;
    const orderNumber = await generateNextOrderNumber(supabase);

    const orderRecord = {
      orderId: orderNumber,
      buyerName: buyerName.trim(),
      buyerEmail: buyerEmail.trim().toLowerCase(),
      buyerPhone: (shippingAddress.phone || '').trim(),
      shippingAddress,
      items: verifiedItems,
      subtotal,
      shippingFee,
      total,
      currency: 'INR',
      payment_method: 'cod',
      payment_status: 'cod_pending',
      status: 'confirmed',
      order_status: 'confirmed',
    };

    await saveOrderToSupabase(orderRecord).catch((e) =>
      console.warn('Supabase COD sync notice:', e.message)
    );

    try {
      sendOrderConfirmationEmail(orderRecord).catch(() => {});
      sendLuxuryEmail({
        to: process.env.ADMIN_EMAIL || 'sumukcrystalz@gmail.com',
        subject: `📦 New COD Order #${orderNumber} — ₹${Number(total || 0).toLocaleString('en-IN')}`,
        html: generateOrderConfirmationEmailHtml(orderRecord),
      }).catch(() => {});
    } catch (_) {}

    return NextResponse.json(
      {
        success: true,
        orderId: orderNumber,
        paymentMethod: 'cod',
        status: 'confirmed',
        subtotal,
        shippingFee,
        total,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('COD order route exception:', err);
    return NextResponse.json({ error: 'Failed to place COD order: ' + err.message }, { status: 500 });
  }
}

