import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { supabase as anonSupabase } from '../../../../lib/supabase';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getDbClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://cmsiounkoqpwjccczebk.supabase.co';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (serviceKey) {
    return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return anonSupabase;
}

export function isOrderCompletedOrDelivered(order) {
  if (!order) return false;
  const s1 = String(order.status || '').toLowerCase().trim();
  const s2 = String(order.order_status || '').toLowerCase().trim();
  const s3 = String(order.current_stage || '').toLowerCase().trim();
  const completedStates = ['delivered', 'completed', 'fulfilled'];
  return (
    completedStates.includes(s1) ||
    completedStates.includes(s2) ||
    completedStates.includes(s3) ||
    Boolean(order.delivered_at)
  );
}

export function orderContainsProduct(order, { productId, slug, name }) {
  const lineLists = [
    ...(Array.isArray(order?.items) ? order.items : []),
    ...(Array.isArray(order?.order_items) ? order.order_items : []),
  ];
  const targetId = String(productId || '').trim().toLowerCase();
  const targetSlug = String(slug || '').trim().toLowerCase();
  const targetName = String(name || '').trim().toLowerCase();

  return lineLists.some((it) => {
    const itId = String(it?.id || it?.product_id || it?.productId || '').trim().toLowerCase();
    const itSlug = String(it?.slug || '').trim().toLowerCase();
    const itName = String(it?.name || it?.product_name || '').trim().toLowerCase();

    if (targetId && itId && itId === targetId) return true;
    if (targetSlug && (itSlug === targetSlug || itId === targetSlug)) return true;
    if (targetName && itName && (itName === targetName || itName.startsWith(`${targetName} -`))) return true;
    return false;
  });
}

export async function verifyBuyerEligibility(db, { productId, slug, name, userId, email }) {
  const cleanUserId = String(userId || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();

  if (!cleanUserId && !cleanEmail) {
    return { loggedIn: false, eligible: false, alreadyReviewed: false };
  }

  let orders = [];
  if (UUID_REGEX.test(cleanUserId)) {
    const { data } = await db
      .from('orders')
      .select('id, order_number, status, order_status, current_stage, delivered_at, buyer_name, buyer_email, items, order_items(*)')
      .eq('user_id', cleanUserId)
      .order('created_at', { ascending: false });
    if (Array.isArray(data)) orders = data;
  }

  if (cleanEmail) {
    const { data } = await db
      .from('orders')
      .select('id, order_number, status, order_status, current_stage, delivered_at, buyer_name, buyer_email, items, order_items(*)')
      .ilike('buyer_email', cleanEmail)
      .order('created_at', { ascending: false });
    if (Array.isArray(data)) {
      const seen = new Set(orders.map((o) => o.id));
      data.forEach((o) => {
        if (!seen.has(o.id)) orders.push(o);
      });
    }
  }

  // Fallback without order_items join if join failed
  if (orders.length === 0 && cleanEmail) {
    const { data } = await db
      .from('orders')
      .select('*')
      .ilike('buyer_email', cleanEmail)
      .order('created_at', { ascending: false });
    if (Array.isArray(data)) orders = data;
  }

  const deliveredOrder = orders.find(
    (ord) => isOrderCompletedOrDelivered(ord) && orderContainsProduct(ord, { productId, slug, name })
  );

  // Check if customer already reviewed this product
  if (UUID_REGEX.test(String(productId || ''))) {
    let existingReviews = [];
    const { data: revList } = await db
      .from('reviews')
      .select('id, user_id, customer_email, status')
      .eq('product_id', String(productId).trim());
    if (Array.isArray(revList)) existingReviews = revList;

    const already = existingReviews.find(
      (r) =>
        (UUID_REGEX.test(cleanUserId) && String(r.user_id || '') === cleanUserId) ||
        (cleanEmail && String(r.customer_email || '').toLowerCase() === cleanEmail)
    );

    if (already && String(already.status || '').toLowerCase() !== 'rejected') {
      return {
        loggedIn: true,
        eligible: false,
        alreadyReviewed: true,
        existingStatus: already.status || 'pending',
      };
    }
  }

  if (!deliveredOrder) {
    return { loggedIn: true, eligible: false, alreadyReviewed: false };
  }

  return {
    loggedIn: true,
    eligible: true,
    alreadyReviewed: false,
    orderId: UUID_REGEX.test(String(deliveredOrder.id || '')) ? deliveredOrder.id : null,
    orderNumber: deliveredOrder.order_number || String(deliveredOrder.id || ''),
    customerName: deliveredOrder.buyer_name || '',
  };
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId') || '';
    const slug = searchParams.get('slug') || '';
    const name = searchParams.get('name') || '';
    const userId = searchParams.get('userId') || '';
    const email = searchParams.get('email') || '';

    const db = getDbClient();
    const result = await verifyBuyerEligibility(db, { productId, slug, name, userId, email });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { loggedIn: false, eligible: false, alreadyReviewed: false, error: err.message },
      { status: 200 }
    );
  }
}

