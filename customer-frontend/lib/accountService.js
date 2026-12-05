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
    const payload = { ...updates, id: userId };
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
      .select(`
        id,
        user_id,
        status,
        total_amount,
        created_at,
        order_items (
          id,
          order_id,
          product_id,
          product_name,
          product_image,
          price,
          quantity,
          is_reviewed
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    const formattedOrders = (data || []).map((order) => ({
      ...order,
      order_items: order.order_items || [],
    }));
    return { orders: formattedOrders, error: null };
  } catch (err) {
    return { orders: [], error: err };
  }
}

export async function getUserAccountMetrics(userId) {
  try {
    if (!userId) throw new Error('User ID is required');
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('id, total_amount, status')
      .eq('user_id', userId);

    if (ordersError) throw ordersError;

    const { count: reviewCount, error: reviewError } = await supabase
      .from('reviews')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId);

    if (reviewError) throw reviewError;

    const totalOrders = orders?.length || 0;
    const totalSpent = orders?.reduce((sum, ord) => sum + Number(ord.total_amount || 0), 0) || 0;
    const activeOrders = orders?.filter(o => ['pending', 'processing', 'shipped'].includes(o.status))?.length || 0;

    return {
      metrics: {
        totalOrders,
        totalSpent,
        totalReviews: reviewCount || 0,
        activeOrders,
      },
      error: null,
    };
  } catch (err) {
    return {
      metrics: { totalOrders: 0, totalSpent: 0, totalReviews: 0, activeOrders: 0 },
      error: err,
    };
  }
}

async function compressReviewPhotoFallback(file) {
  if (typeof window === 'undefined') return null;
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new window.Image();
      img.onload = () => {
        const maxSide = 960;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/webp', 0.8));
      };
      img.onerror = () => resolve(null);
      img.src = ev.target?.result;
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export async function uploadReviewImage(userId, file) {
  try {
    if (!file) throw new Error('Image file is required');
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!validTypes.includes(file.type)) throw new Error('Please select a valid JPEG, PNG, or WEBP image.');

    const MAX_SIZE_BYTES = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE_BYTES) throw new Error('Image size must be under 5MB.');

    const folderKey = String(userId || 'verified-buyer').replace(/[^a-zA-Z0-9_-]/g, '_');
    const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const filePath = `${folderKey}/${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${cleanFileName}`;

    const { error: uploadError } = await supabase.storage
      .from('product-reviews')
      .upload(filePath, file, { cacheControl: '3600', upsert: false });

    if (!uploadError) {
      const { data: { publicUrl } } = supabase.storage
        .from('product-reviews')
        .getPublicUrl(filePath);
      return { publicUrl, filePath, error: null };
    }

    // Fallback: compressed WebP data URL if Storage bucket hasn't been created yet
    const compressedUrl = await compressReviewPhotoFallback(file);
    if (compressedUrl) {
      return { publicUrl: compressedUrl, filePath: null, error: null };
    }
    throw uploadError;
  } catch (err) {
    return { publicUrl: null, filePath: null, error: err };
  }
}

export async function uploadProductReviewPhotos(userId, files = []) {
  const limited = Array.from(files || []).slice(0, 3);
  const uploadedUrls = [];
  for (const f of limited) {
    const { publicUrl, error } = await uploadReviewImage(userId, f);
    if (error && !publicUrl) {
      throw new Error(error.message || 'Failed to upload review photo.');
    }
    if (publicUrl) uploadedUrls.push(publicUrl);
  }
  return uploadedUrls;
}

export async function submitProductReview({
  userId,
  customerEmail,
  customerName,
  productId,
  productName,
  orderId,
  orderNumber,
  orderItemId,
  rating,
  comment,
  photoFile = null,
  photoFiles = [],
}) {
  try {
    const isUuid = (val) => Boolean(val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(val)));
    const effectiveUserId = userId || 'verified-customer';

    if (!rating || rating < 1 || rating > 5) throw new Error('Please select a star rating from 1 to 5.');
    if (!comment || comment.trim().length < 1) throw new Error('Please enter your feedback.');

    const filesToUpload = Array.isArray(photoFiles) && photoFiles.length > 0 ? photoFiles.slice(0, 3) : (photoFile ? [photoFile] : []);
    const uploadedUrls = await uploadProductReviewPhotos(effectiveUserId, filesToUpload);
    const photoUrl = uploadedUrls[0] || null;

    let savedReview = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `rev-${Date.now()}`,
      user_id: effectiveUserId,
      product_id: productId || null,
      product_name: productName || '',
      order_id: orderId || null,
      order_number: orderNumber || '',
      customer_name: customerName || 'Verified Customer',
      rating: Math.round(rating),
      feedback: comment.trim(),
      comment: comment.trim(),
      image_urls: uploadedUrls,
      photo_url: photoUrl,
      status: 'pending',
      is_verified_buyer: true,
      created_at: new Date().toISOString(),
    };

    try {
      const dbPayload = {
        product_name: productName || '',
        order_number: orderNumber || '',
        customer_name: customerName || 'Verified Customer',
        user_name: customerName || 'Verified Customer',
        customer_email: customerEmail || '',
        rating: Math.round(rating),
        feedback: comment.trim(),
        comment: comment.trim(),
        image_urls: uploadedUrls,
        photo_url: photoUrl,
        status: 'pending',
        is_verified_buyer: true,
        created_at: new Date().toISOString(),
      };
      if (isUuid(effectiveUserId)) dbPayload.user_id = effectiveUserId;
      if (isUuid(productId)) dbPayload.product_id = productId;
      if (isUuid(orderId)) dbPayload.order_id = orderId;

      let res = await supabase.from('reviews').insert([dbPayload]).select().single();
      for (let retry = 0; retry < 8; retry++) {
        if (!res?.error || typeof res.error.message !== 'string') break;
        const colMatch = res.error.message.match(/Could not find the '([^']+)' column/i);
        if (!colMatch || !colMatch[1]) break;
        delete dbPayload[colMatch[1]];
        res = await supabase.from('reviews').insert([dbPayload]).select().single();
      }

      if (!res?.error && res?.data) {
        savedReview = res.data;
      }

      if (orderItemId && isUuid(orderItemId)) {
        await supabase
          .from('order_items')
          .update({ is_reviewed: true })
          .eq('id', orderItemId);
      }
    } catch (dbErr) {
      console.warn('Supabase review insert fallback notice:', dbErr.message);
    }

    return { success: true, review: savedReview, error: null };
  } catch (err) {
    return { success: false, review: null, error: err.message };
  }
}

export function formatMemberSinceDate(dateInput) {
  if (!dateInput) return 'Member Since: September, 2026';
  try {
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return 'Member Since: September, 2026';
    const day = date.getDate().toString().padStart(2, '0');
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return `Member Since: ${day} ${monthNames[date.getMonth()]}, ${date.getFullYear()}`;
  } catch {
    return 'Member Since: September, 2026';
  }
}
