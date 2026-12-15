import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { supabase as defaultSupabase } from '../../../../../lib/supabase';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://cmsiounkoqpwjccczebk.supabase.co';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_ylcqcDVWnCBJ9EhGPeEMKQ_P7-nnoVP';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request, { params }) {
  try {
    const { id } = params;
    if (!id) return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });

    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const authHeader = request.headers.get('authorization') || '';
    const db = serviceKey
      ? createClient(SUPABASE_URL, serviceKey, { auth: { persistSession: false } })
      : authHeader
      ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
          auth: { persistSession: false },
          global: { headers: { Authorization: authHeader } },
        })
      : defaultSupabase;

    let query = db.from('orders').select(`*, order_items (*)`);

    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      query = query.or(`id.eq.${id},order_number.eq.${id}`);
    } else {
      query = query.or(`order_number.eq.${id},razorpay_order_id.eq.${id},razorpay_payment_id.eq.${id}`);
    }

    const { data: rows, error } = await query.limit(5);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    const data = (rows || []).find((row) =>
      ['paid', 'verified'].includes(String(row.payment_status || row.status || '').toLowerCase())
    );
    if (!data) return NextResponse.json({ error: 'Verified order not found' }, { status: 404 });

    return NextResponse.json(data);
  } catch (err) {
    console.error('Fetch verified order error:', err);
    return NextResponse.json({ error: 'Failed to retrieve order' }, { status: 500 });
  }
}