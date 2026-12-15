import { supabase } from './supabase';

/**
 * =========================================================================
 * SUMUK CRYSTALZ — SUPABASE ACCOUNT & REVIEW CLIENT SERVICE
 * =========================================================================
 */

export async function getAuthUser() {
    try {
        const { data: { user }, error } = await supabase.auth.getUser();
        if (error) return { user: null, error };
        return { user, error: null };
    } catch (err) {
        return { user: null, error: err };
    }
}

export async function getUserProfile(userId) {
    try {
        if (!userId) throw new Error('User ID is required');
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();

        if (error) {
            if (error.code === 'PGRST116') return { profile: null, error: null };
            throw error;
        }
        return { profile: data, error: null };
    } catch (err) {
        return { profile: null, error: err };
    }
}

export async function updateUserProfile(userId, updates) {
    try {
        if (!userId) throw new Error('User ID is required');
        const payload = {...updates, id: userId };
        const { data, error } = await supabase
            .from('profiles')
            .upsert(payload)
            .select()
            .single();

        if (error) throw error;
        return { data, error: null };
    } catch (err) {
        return { data: null, error: err };
    }
}

export async function getUserOrdersWithItems(userId) {
    try {
        if (!userId) throw new Error('User ID is required');
        const { data, error } = await supabase
            .from('orders')
            .select(`*, order_items (id, order_id, product_id, product_name, product_image, price, unit_price, quantity, variant_label, is_reviewed)`)
            .eq('user_id', userId)
            .or('payment_status.eq.paid,payment_status.eq.verified,status.eq.paid,status.eq.verified')
            .order('created_at', { ascending: false });

        if (error) throw error;
        return { orders: data || [], error: null };
    } catch (err) {
        return { orders: [], error: err };
    }
}

export async function getUserAccountMetrics(userId) {
    try {
        if (!userId) throw new Error('User ID is required');
        const { data: orders, error: ordersError } = await supabase
            .from('orders')
            .select('id, total_amount, order_status, payment_status, status')
            .eq('user_id', userId)
            .or('payment_status.eq.paid,payment_status.eq.verified,status.eq.paid,status.eq.verified');

        if (ordersError) throw ordersError;

        const { count: reviewCount, error: reviewError } = await supabase
            .from('product_reviews')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', userId);

        if (reviewError) throw reviewError;

        const activeStatuses = new Set(['Confirmed', 'Processing', 'Shipped', 'In Transit', 'Out for Delivery']);
        const totalOrders = (orders || []).length;
        const totalSpent = (orders || []).reduce((sum, order) => sum + Number(order.total_amount || 0), 0);
        const activeOrders = (orders || []).filter(order => activeStatuses.has(order.order_status)).length;

        return {
            metrics: { totalOrders, totalSpent, totalReviews: reviewCount || 0, activeOrders },
            error: null,
        };
    } catch (err) {
        return {
            metrics: { totalOrders: 0, totalSpent: 0, totalReviews: 0, activeOrders: 0 },
            error: err,
        };
    }
}

export async function uploadReviewImage(userId, file) {
    try {
        if (!userId || !file) throw new Error('User ID and image file are required');
        const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
        if (!validTypes.includes(file.type)) throw new Error('Please select a valid JPEG, PNG, or WEBP image.');

        const MAX_SIZE_BYTES = 5 * 1024 * 1024;
        if (file.size > MAX_SIZE_BYTES) throw new Error('Image size must be under 5MB.');

        const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
        const filePath = `${userId}/${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${cleanFileName}`;

        const buckets = ['review-images', 'product-reviews'];
        let lastErr = null;
        for (const bucket of buckets) {
            const { error: uploadError } = await supabase.storage
                .from(bucket)
                .upload(filePath, file, { cacheControl: '3600', upsert: false });

            if (!uploadError) {
                const { data: { publicUrl } } = supabase.storage
                    .from(bucket)
                    .getPublicUrl(filePath);
                return { publicUrl, filePath, error: null };
            }
            lastErr = uploadError;
        }

        throw lastErr || new Error('Upload failed');
    } catch (err) {
        return { publicUrl: null, filePath: null, error: err };
    }
}

export async function uploadProductReviewPhotos(userId, files = []) {
    const limited = Array.from(files || []).slice(0, 3);
    const uploadedUrls = [];
    for (const f of limited) {
        const { publicUrl, error } = await uploadReviewImage(userId || 'verified-customer', f);
        if (error && !publicUrl) {
            throw new Error(error.message || 'Failed to upload review photo.');
        }
        if (publicUrl) uploadedUrls.push(publicUrl);
    }
    return uploadedUrls;
}

export async function submitProductReview({
    userId,
    productId,
    orderId,
    orderItemId,
    rating,
    comment,
    title = '',
    photoFile = null,
}) {
    try {
        if (!userId) throw new Error('You must be signed in to submit a review.');
        if (!rating || rating < 1 || rating > 5) throw new Error('Please select a star rating from 1 to 5.');
        if (!comment || comment.trim().length < 5) throw new Error('Please enter a review comment (minimum 5 characters).');

        let imageUrl = null;
        if (photoFile) {
            const { publicUrl, error: uploadErr } = await uploadReviewImage(userId, photoFile);
            if (uploadErr) throw new Error(`Failed to upload photo: ${uploadErr.message}`);
            imageUrl = publicUrl;
        }

        const { data: order } = await supabase
            .from('orders')
            .select('id, buyer_name, order_status, payment_status, status')
            .eq('id', orderId)
            .eq('user_id', userId)
            .maybeSingle();

        if (!order || String(order.order_status || '') !== 'Delivered' ||
            !['paid', 'verified'].includes(String(order.payment_status || order.status || '').toLowerCase())) {
            throw new Error('Reviews are available only for verified, delivered orders.');
        }

        const reviewPayload = {
            user_id: userId,
            product_id: productId,
            order_id: orderId,
            customer_name: order.buyer_name || 'Customer',
            rating: Math.round(rating),
            title: title.trim() || null,
            comment: comment.trim(),
            image_url: imageUrl,
            status: 'pending',
            created_at: new Date().toISOString(),
        };

        const { data: reviewData, error: reviewError } = await supabase
            .from('product_reviews')
            .insert([reviewPayload])
            .select()
            .single();

        if (reviewError) throw new Error(`Failed to save review: ${reviewError.message}`);

        if (orderItemId) {
            await supabase.from('order_items').update({ is_reviewed: true }).eq('id', orderItemId);
        }

        return { success: true, review: reviewData, error: null };
    } catch (err) {
        return { success: false, review: null, error: err.message };
    }
}

export function formatMemberSinceDate(dateInput) {
    if (!dateInput) return '';
    try {
        const date = new Date(dateInput);
        if (isNaN(date.getTime())) return '';
        const day = date.getDate().toString().padStart(2, '0');
        const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        return `Member Since: ${day} ${monthNames[date.getMonth()]}, ${date.getFullYear()}`;
    } catch {
        return '';
    }
}