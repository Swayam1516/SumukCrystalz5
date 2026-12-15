import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { supabase as anonSupabase } from '../../../lib/supabase';
import { verifyBuyerEligibility } from './eligibility/route';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function getDbClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://cmsiounkoqpwjccczebk.supabase.co';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (serviceKey) {
    return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return anonSupabase;
}

function normalizePublicReview(row) {
  if (!row) return null;
  let imgs = [];
  if (Array.isArray(row.image_urls)) {
    imgs = row.image_urls.filter(Boolean);
  } else if (typeof row.image_urls === 'string') {
    try {
      const parsed = JSON.parse(row.image_urls);
      if (Array.isArray(parsed)) imgs = parsed.filter(Boolean);
    } catch (_) {}
  }
  if (imgs.length === 0 && row.image_url) {
    imgs = [row.image_url];
  }
  if (imgs.length === 0 && row.photo_url) {
    imgs = [row.photo_url];
  }

  return {
    id: row.id,
    productId: row.product_id,
    customerName: row.customer_name || row.user_name || 'Verified Buyer',
    rating: Math.min(5, Math.max(1, Number(row.rating || 5))),
    title: row.title || '',
    feedback: row.feedback || row.comment || '',
    imageUrls: imgs.slice(0, 3),
    status: row.status || 'approved',
    isVerifiedBuyer: row.is_verified_buyer !== false && row.is_verified !== false,
    createdAt: row.created_at,
  };
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = String(searchParams.get('productId') || '').trim();
    const slug = String(searchParams.get('slug') || '').trim();
    const db = getDbClient();

    let resolvedProductId = UUID_REGEX.test(productId) ? productId : '';
    if (!resolvedProductId && slug) {
      const { data: prod } = await db.from('products').select('id').eq('slug', slug).maybeSingle();
      if (prod?.id) resolvedProductId = prod.id;
    }

    if (!resolvedProductId) {
      return NextResponse.json({ reviews: [], averageRating: 0, totalCount: 0 });
    }

    const [revRes, prodRevRes] = await Promise.all([
      db
        .from('reviews')
        .select('*')
        .eq('product_id', resolvedProductId)
        .eq('status', 'approved')
        .order('created_at', { ascending: false }),
      db
        .from('product_reviews')
        .select('*')
        .eq('product_id', resolvedProductId)
        .eq('status', 'approved')
        .order('created_at', { ascending: false }),
    ]);

    const combinedRows = [];
    const seenIds = new Set();
    for (const r of [...(prodRevRes.data || []), ...(revRes.data || [])]) {
      if (r && !seenIds.has(String(r.id))) {
        seenIds.add(String(r.id));
        combinedRows.push(r);
      }
    }
    combinedRows.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

    const reviews = combinedRows.map(normalizePublicReview).filter(Boolean);
    const totalCount = reviews.length;
    const averageRating =
      totalCount > 0
        ? Number((reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / totalCount).toFixed(1))
        : 0;

    return NextResponse.json({ reviews, averageRating, totalCount });
  } catch (err) {
    return NextResponse.json({ reviews: [], averageRating: 0, totalCount: 0, error: err.message });
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      productId,
      productName,
      productSlug,
      rating,
      feedback,
      imageUrls = [],
      userId,
      customerEmail,
      customerName,
    } = body;

    const cleanRating = Math.round(Number(rating));
    const cleanFeedback = String(feedback || '').trim();

    if (!cleanRating || cleanRating < 1 || cleanRating > 5) {
      return NextResponse.json({ error: 'Please select a star rating between 1 and 5.' }, { status: 400 });
    }
    if (!cleanFeedback) {
      return NextResponse.json({ error: 'Please enter your feedback before submitting.' }, { status: 400 });
    }

    const db = getDbClient();

    // Server-side Verified Buyer eligibility re-check
    const eligibility = await verifyBuyerEligibility(db, {
      productId,
      slug: productSlug,
      name: productName,
      userId,
      email: customerEmail,
    });

    if (!eligibility.loggedIn) {
      return NextResponse.json({ error: 'Please sign in to submit a verified customer review.' }, { status: 401 });
    }
    if (eligibility.alreadyReviewed) {
      return NextResponse.json({ error: 'You have already submitted a review for this product.' }, { status: 409 });
    }
    if (!eligibility.eligible) {
      return NextResponse.json(
        { error: 'Only verified customers with a completed or delivered order for this product can submit a review.' },
        { status: 403 }
      );
    }

    const validImgs = (Array.isArray(imageUrls) ? imageUrls : []).filter(Boolean).slice(0, 3);
    const displayName = String(customerName || eligibility.customerName || 'Verified Customer').trim();

    const insertPayload = {
      product_id: UUID_REGEX.test(String(productId || '')) ? productId : null,
      product_name: String(productName || '').trim(),
      order_id: eligibility.orderId || null,
      order_number: eligibility.orderNumber || '',
      user_id: UUID_REGEX.test(String(userId || '')) ? userId : null,
      customer_name: displayName,
      user_name: displayName,
      customer_email: String(customerEmail || '').trim().toLowerCase(),
      rating: cleanRating,
      feedback: cleanFeedback,
      comment: cleanFeedback,
      image_urls: validImgs,
      photo_url: validImgs[0] || null,
      status: 'pending',
      is_verified_buyer: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    let saveRes = await db.from('reviews').insert([insertPayload]).select().single();

    // Schema adaptation retry if optional columns haven't been migrated yet
    for (let retry = 0; retry < 8; retry++) {
      if (!saveRes?.error || typeof saveRes.error.message !== 'string') break;
      const colMatch = saveRes.error.message.match(/Could not find the '([^']+)' column/i);
      if (!colMatch || !colMatch[1]) break;
      delete insertPayload[colMatch[1]];
      saveRes = await db.from('reviews').insert([insertPayload]).select().single();
    }

    if (saveRes?.error) {
      return NextResponse.json(
        { error: saveRes.error.message || 'Unable to save review right now.' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      review: saveRes.data,
      message: 'Thank you! Your review has been submitted for approval.',
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to submit review.' }, { status: 500 });
  }
}

