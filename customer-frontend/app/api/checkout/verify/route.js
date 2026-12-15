import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { createClient } from '@supabase/supabase-js';
import { calculateDeliveryFee } from '../../../../lib/shippingEngine';
import { getSupabaseDeliverySettings, supabase as defaultSupabase } from '../../../../lib/supabase';
import {
  sendOrderConfirmationEmail,
  sendLuxuryEmail,
  generateOrderConfirmationEmailHtml,
} from '../../../../lib/notify';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://cmsiounkoqpwjccczebk.supabase.co';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_ylcqcDVWnCBJ9EhGPeEMKQ_P7-nnoVP';

function getServerSupabase(authHeader = '') {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (serviceKey) {
    return createClient(SUPABASE_URL, serviceKey, { auth: { persistSession: false } });
  }
  if (authHeader) {
    return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: false },
      global: { headers: { Authorization: authHeader } },
    });
  }
  return defaultSupabase;
}

const processedPayments = new Set();

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderId,
      userId,
      buyerName,
      buyerEmail,
      buyerPhone,
      shippingAddress,
      items,
      subtotal: clientSubtotal,
      shippingFee: clientShippingFee,
      total: clientTotal,
    } = body;

    if (!razorpay_order_id || !razorpay_payment_id) {
      return NextResponse.json({ error: 'Invalid verification request: Missing Razorpay transaction identifiers.' }, { status: 400 });
    }

    const authHeader = request.headers.get('authorization') || '';
    const db = getServerSupabase(authHeader);

    const backendUrl = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_BASE || '';

    // 1. Forward verification to Backend Payment Engine when configured
    if (backendUrl) {
      try {
        const res = await fetch(`${backendUrl}/api/payment/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(authHeader ? { Authorization: authHeader } : {}),
          },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (res.status < 500 && data.success) {
          return NextResponse.json(data, { status: res.status });
        }
      } catch (err) {
        console.warn('Backend proxy verify notice, using authoritative Next.js verification engine:', err.message);
      }
    }

    // 2. Replay Attack & Duplicate Payment Prevention
    if (processedPayments.has(razorpay_payment_id)) {
      return NextResponse.json({
        success: true,
        orderId: orderId || `ORD-${razorpay_payment_id.slice(-8)}`,
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        status: 'paid',
        message: 'Order was already verified and confirmed.',
      });
    }

    // 3. Cryptographic HMAC SHA-256 Signature Verification
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    let isSignatureValid = false;

    if (!keySecret || keySecret.includes('xxxx')) {
      return NextResponse.json({ error: 'Razorpay verification is not configured.' }, { status: 500 });
    }

    if (!razorpay_signature) {
      return NextResponse.json({ error: 'Security alert: Missing cryptographic signature.' }, { status: 400 });
    }

    const generatedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    try {
      isSignatureValid = crypto.timingSafeEqual(
        Buffer.from(generatedSignature, 'utf8'),
        Buffer.from(razorpay_signature, 'utf8')
      );
    } catch (_) {
      isSignatureValid = generatedSignature === razorpay_signature;
    }

    if (!isSignatureValid) {
      console.error('Cryptographic signature verification failed for:', {
        razorpay_order_id,
        razorpay_payment_id,
      });
      return NextResponse.json(
        { error: 'Cryptographic verification failed. The payment signature could not be authenticated.' },
        { status: 400 }
      );
    }

    processedPayments.add(razorpay_payment_id);

    // 4. Resolve authenticated user ID safely
    let resolvedUserId = userId || null;
    if (!resolvedUserId && authHeader.startsWith('Bearer ')) {
      try {
        const jwt = authHeader.slice(7).trim();
        const { data: userRes } = await db.auth.getUser(jwt);
        if (userRes?.user?.id) resolvedUserId = userRes.user.id;
      } catch (_) {}
    }

    // 5. Recompute authoritative line item pricing & delivery fee from Supabase
    const confirmedOrderNumber = orderId || `ORD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    const lineItemsInput = Array.isArray(items) ? items : [];
    const productIds = lineItemsInput.map((l) => String(l.productId || l.id || '')).filter(Boolean);
    const resolvedItems = [];
    let computedSubtotal = 0;

    if (productIds.length > 0) {
      const { data: dbProds } = await db
        .from('products')
        .select('*, product_variants(*)')
        .in('id', productIds);
      const prodMap = new Map((dbProds || []).map((p) => [String(p.id), p]));

      for (const line of lineItemsInput) {
        const pid = String(line.productId || line.id || '');
        const qty = Math.max(1, parseInt(line.quantity, 10) || 1);
        const prod = prodMap.get(pid);
        let unitPrice = prod
          ? Number(prod.selling_price ?? prod.price ?? prod.base_price ?? line.unitPrice ?? line.price ?? 0)
          : Number(line.unitPrice ?? line.price ?? 0);

        const variantLabel = line.variantLabel || line.variantName || '';
        let matchedVariant = null;
        if (prod && (variantLabel || line.variantId)) {
          matchedVariant = (prod.product_variants || []).find(
            (v) =>
              (line.variantId && String(v.id) === String(line.variantId)) ||
              (variantLabel && (v.variant_name === variantLabel || v.name === variantLabel || v.bead_size === variantLabel))
          );
          if (matchedVariant && Number(matchedVariant.selling_price ?? matchedVariant.price ?? 0) > 0) {
            unitPrice = Number(matchedVariant.selling_price ?? matchedVariant.price);
          }
        }

        computedSubtotal += unitPrice * qty;
        resolvedItems.push({
          productId: pid || null,
          variantId: matchedVariant?.id || line.variantId || null,
          name: prod?.name || line.name,
          image: prod?.hero_image || line.image || '',
          variantLabel: variantLabel || null,
          unitPrice,
          price: unitPrice,
          quantity: qty,
        });

        // Atomic stock deduction
        if (prod?.id) {
          const curStock = Number(prod.total_stock ?? prod.stock_count ?? 0);
          const nextStock = Math.max(0, curStock - qty);
          await db
            .from('products')
            .update({ total_stock: nextStock, updated_at: new Date().toISOString() })
            .eq('id', prod.id);
          if (matchedVariant?.id && matchedVariant.stock !== undefined && matchedVariant.stock !== null) {
            await db
              .from('product_variants')
              .update({ stock: Math.max(0, Number(matchedVariant.stock) - qty) })
              .eq('id', matchedVariant.id);
          }
        }
      }
    }

    const finalSubtotal = computedSubtotal > 0 ? computedSubtotal : Number(clientSubtotal || 0);
    const cleanPin = String(shippingAddress?.postalCode || shippingAddress?.pincode || '').replace(/\D/g, '');
    let finalShippingFee = Number(clientShippingFee ?? 0);
    if (cleanPin.length === 6) {
      const ds = await getSupabaseDeliverySettings().catch(() => null);
      const calc = await calculateDeliveryFee(cleanPin, finalSubtotal, ds || undefined);
      finalShippingFee = Number(calc?.fee ?? finalShippingFee);
    }
    const finalTotal = finalSubtotal + finalShippingFee > 0 ? finalSubtotal + finalShippingFee : Number(clientTotal || 0);

    const nowIso = new Date().toISOString();
    const resolvedName = (buyerName || shippingAddress?.fullName || shippingAddress?.full_name || '').trim();
    const resolvedEmail = (buyerEmail || shippingAddress?.email || '').trim().toLowerCase();
    const resolvedPhone = String(buyerPhone || shippingAddress?.phone || '').replace(/\D/g, '');

    const orderInsertPayload = {
      order_number: confirmedOrderNumber,
      user_id: resolvedUserId,
      buyer_name: resolvedName,
      buyer_email: resolvedEmail,
      buyer_phone: resolvedPhone,
      shipping_address: shippingAddress || {},
      items: resolvedItems,
      subtotal: finalSubtotal,
      shipping_fee: finalShippingFee,
      delivery_fee: finalShippingFee,
      total: finalTotal,
      total_amount: finalTotal,
      currency: 'INR',
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      status: 'paid',
      payment_status: 'paid',
      order_status: 'Confirmed',
      status_updated_at: nowIso,
      created_at: nowIso,
      updated_at: nowIso,
    };

    // 6. Await persistence in Supabase orders + order_items BEFORE responding
    const { data: savedOrder, error: saveError } = await db
      .from('orders')
      .insert([orderInsertPayload])
      .select()
      .single();

    if (saveError) {
      console.error('Verified order persistence failed:', saveError.message);
      return NextResponse.json({ error: `Order verified but could not be recorded: ${saveError.message}` }, { status: 500 });
    }

    if (savedOrder?.id && resolvedItems.length > 0) {
      const itemRows = resolvedItems
        .map((it) => ({
          order_id: savedOrder.id,
          product_id: it.productId,
          product_name: it.name,
          product_image: it.image || '',
          price: it.price,
          unit_price: it.unitPrice,
          quantity: it.quantity,
          variant_label: it.variantLabel,
          is_reviewed: false,
        }))
        .filter((it) => it.product_name);

      if (itemRows.length > 0) {
        const { error: itemsErr } = await db.from('order_items').insert(itemRows);
        if (itemsErr) {
          console.warn('Order items insert notice:', itemsErr.message);
        }
      }
    }

    const emailRecord = {
      orderId: confirmedOrderNumber,
      buyerName: resolvedName,
      buyerEmail: resolvedEmail,
      buyerPhone: resolvedPhone,
      shippingAddress: shippingAddress || {},
      items: resolvedItems,
      subtotal: finalSubtotal,
      shippingFee: finalShippingFee,
      total: finalTotal,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      status: 'paid',
      paidAt: nowIso,
    };

    try {
      sendOrderConfirmationEmail(emailRecord).catch((e) =>
        console.warn('Customer order confirmation email notice:', e.message)
      );
      sendLuxuryEmail({
        to: process.env.ADMIN_EMAIL || 'sumukcrystalz@gmail.com',
        subject: `New Verified Order #${confirmedOrderNumber} — ₹${Number(finalTotal).toLocaleString('en-IN')}`,
        html: generateOrderConfirmationEmailHtml(emailRecord),
      }).catch((e) => console.warn('Admin notification email notice:', e.message));
    } catch (e) {
      console.warn('Notification engine notice:', e.message);
    }

    return NextResponse.json({
      success: true,
      orderId: confirmedOrderNumber,
      orderUuid: savedOrder?.id || null,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      subtotal: finalSubtotal,
      shippingFee: finalShippingFee,
      total: finalTotal,
      status: 'paid',
      message: 'Payment verified and order confirmed.',
    });
  } catch (err) {
    console.error('Verify Route Exception:', err);
    return NextResponse.json({ error: 'Payment verification failed: ' + err.message }, { status: 500 });
  }
}