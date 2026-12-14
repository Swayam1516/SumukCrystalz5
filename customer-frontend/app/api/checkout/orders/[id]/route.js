import { NextResponse } from 'next/server';
import { supabase } from '../../../../../lib/supabase';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request, { params }) {
    try {
        const { id } = params;
        if (!id) return NextResponse.json({ error: 'Order ID is required' }, { status: 400 });

        let query = supabase
            .from('orders')
            .select(`*, order_items (*)`);

        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
            query = query.or(`id.eq.${id},order_number.eq.${id}`);
        } else {
            query = query.or(`order_number.eq.${id},razorpay_order_id.eq.${id},razorpay_payment_id.eq.${id}`);
        }

        const { data, error } = await query
            .or('payment_status.eq.paid,status.eq.paid,payment_status.eq.verified,status.eq.verified')
            .maybeSingle();

        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
        if (!data) return NextResponse.json({ error: 'Verified order not found' }, { status: 404 });

        return NextResponse.json(data);
    } catch (err) {
        console.error('Fetch verified order error:', err);
        return NextResponse.json({ error: 'Failed to retrieve order' }, { status: 500 });
    }
}