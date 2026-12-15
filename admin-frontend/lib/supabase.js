import { createClient } from '@supabase/supabase-js';
import { CRYSTAL_CATALOG } from '../data/crystals';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://cmsiounkoqpwjccczebk.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_ylcqcDVWnCBJ9EhGPeEMKQ_P7-nnoVP';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

// Offline & DNS failure circuit breaker
let isSupabaseOffline = false;
let lastOfflineCheck = 0;
const OFFLINE_COOLDOWN_MS = 60000;

export function isSupabaseOfflineState() {
  return isSupabaseOffline && (Date.now() - lastOfflineCheck < OFFLINE_COOLDOWN_MS);
}

export function markSupabaseOffline() {
  isSupabaseOffline = true;
  lastOfflineCheck = Date.now();
}

/**
 * Normalizes a raw Supabase product record into a unified object
 */
export function normalizeProduct(raw) {
  if (!raw) return null;

  // Extract images from joined table or hero_image
  const joinedImages = (raw.product_images || [])
    .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
    .map((img) => img.image_url)
    .filter(Boolean);

  const imagesList = joinedImages.length > 0
    ? joinedImages
    : (raw.hero_image ? [raw.hero_image] : ['https://images.unsplash.com/photo-1567696911980-2eed69a46042?auto=format&fit=crop&w=1000&q=80']);

  // Extract variants
  const variantsList = (raw.product_variants || []).map((v) => ({
    id: v.id,
    name: v.variant_name || v.name || 'Standard',
    variant_name: v.variant_name || v.name || 'Standard',
    beadSize: v.bead_size || '',
    bead_size: v.bead_size || '',
    braceletSize: v.bracelet_size || '',
    bracelet_size: v.bracelet_size || '',
    price: Number(v.selling_price || 0),
    selling_price: Number(v.selling_price || 0),
    originalPrice: Number(v.original_price || 0),
    original_price: Number(v.original_price || 0),
    stock: v.stock !== undefined && v.stock !== null ? Number(v.stock) : 0,
    sku: v.sku || '',
    available: v.available !== false,
  }));

  const sellingPrice = Number(raw.selling_price || raw.price || raw.base_price || 0);
  const originalPrice = Number(raw.original_price || raw.originalPrice || 0);
  const discountPercent = originalPrice > sellingPrice && sellingPrice > 0
    ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
    : Number(raw.discount_percentage || 0);

  let parsedCustomAttrs = [];
  if (Array.isArray(raw.custom_attributes)) parsedCustomAttrs = raw.custom_attributes;
  else if (Array.isArray(raw.customAttributes)) parsedCustomAttrs = raw.customAttributes;
  else if (typeof raw.custom_attributes === 'string') {
    try { parsedCustomAttrs = JSON.parse(raw.custom_attributes); } catch (_) { parsedCustomAttrs = []; }
  }

  const resolvedTotalStock = variantsList.length > 0
    ? variantsList.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)
    : (raw.total_stock !== undefined && raw.total_stock !== null
        ? Number(raw.total_stock)
        : (raw.stock_quantity !== undefined && raw.stock_quantity !== null
            ? Number(raw.stock_quantity)
            : (raw.stockCount !== undefined && raw.stockCount !== null ? Number(raw.stockCount) : 0)));

  return {
    ...raw,
    id: raw.id,
    slug: raw.slug || (raw.name ? raw.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') : `specimen-${raw.id}`),
    name: raw.name || raw.title || '',
    title: raw.name || raw.title || '',
    subtitle: raw.subtitle || raw.short_description || '',
    shortDescription: raw.short_description || raw.subtitle || '',
    short_description: raw.short_description || raw.subtitle || '',
    description: raw.description || '',
    category: raw.category || '',
    collection: raw.collection || '',
    crystalType: raw.crystal_type || '',
    crystal_type: raw.crystal_type || '',
    zodiac: raw.zodiac || '',
    chakra: raw.chakra || '',
    element: raw.element || '',
    healingCleansing:
      raw.healing_cleansing_instructions ||
      [raw.healing_benefits, raw.care_instructions].filter((v) => v && String(v).trim()).join('\n\n') ||
      '',
    healing_cleansing_instructions: raw.healing_cleansing_instructions || '',
    healingBenefits: raw.healing_benefits || '',
    healing_benefits: raw.healing_benefits || '',
    careInstructions: raw.care_instructions || '',
    care_instructions: raw.care_instructions || '',
    authenticityInfo: raw.authenticity_info || '',
    authenticity_info: raw.authenticity_info || '',
    price: sellingPrice,
    sellingPrice,
    selling_price: sellingPrice,
    originalPrice,
    original_price: originalPrice,
    discountPercent,
    discount_percentage: discountPercent,
    isOnSale: Boolean(raw.is_on_sale || raw.isOnSale),
    isNewArrival: Boolean(raw.new_arrival || raw.isNewArrival),
    isBestSeller: Boolean(raw.bestseller || raw.isBestSeller),
    isLimitedEdition: Boolean(raw.limited_edition || raw.isLimitedEdition),
    isPremiumCollection: Boolean(raw.premium_collection || raw.isPremiumCollection),
    isFeatured: Boolean(raw.featured || raw.isFeatured),
    badge: raw.bestseller ? 'BESTSELLER' : (raw.new_arrival ? 'NEW' : (raw.limited_edition ? 'LIMITED' : (raw.premium_collection ? 'PREMIUM' : ''))),
    badgeColor: raw.bestseller ? 'bg-[#B8860B] text-white' : 'bg-purple-900 text-white',
    rating: Number(raw.rating || 0),
    reviewsCount: Number(raw.reviewsCount || 0),
    active: raw.active !== false,
    isActive: raw.active !== false,
    inStock: raw.active !== false && resolvedTotalStock > 0,
    heroImage: imagesList[0],
    hero_image: imagesList[0],
    image: imagesList[0],
    images: imagesList,
    variants: variantsList,
    product_variants: variantsList,
    product_images: imagesList.map((url, idx) => ({ image_url: url, display_order: idx + 1 })),
    stockCount: resolvedTotalStock,
    totalStock: resolvedTotalStock,
    total_stock: resolvedTotalStock,
    customAttributes: parsedCustomAttrs,
    custom_attributes: parsedCustomAttrs,
    assigned_filters: raw.assigned_filters || raw.assignedFilters || raw.tags || [],
    assignedFilters: raw.assigned_filters || raw.assignedFilters || raw.tags || [],
    tags: raw.assigned_filters || raw.assignedFilters || raw.tags || [],
  };
}

/**
 * Persist product, variants and images to Supabase PostgreSQL
 */
export async function saveProductToSupabase(productPayload) {
  try {
    const name = (productPayload.name || productPayload.title || '').trim();
    if (!name) throw new Error('Product name is required.');

    let slug = productPayload.slug;
    if (!slug) {
      slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      if (!slug) slug = `specimen-${Date.now()}`;
    }

    const sellingPrice = Number(productPayload.price || productPayload.selling_price || productPayload.base_price || 0);
    const originalPrice = Number(productPayload.originalPrice || productPayload.original_price || (sellingPrice * 1.5));
    const discountPercent = originalPrice > sellingPrice
      ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
      : Number(productPayload.discountPercent || productPayload.discount_percentage || 0);

    const images = Array.isArray(productPayload.images) && productPayload.images.length > 0
      ? productPayload.images
      : (productPayload.hero_image || productPayload.heroImage || productPayload.image ? [productPayload.hero_image || productPayload.heroImage || productPayload.image] : []);

    const heroImage = images[0] || productPayload.hero_image || productPayload.heroImage || productPayload.image || '';

    const computedTotalStock =
      Array.isArray(productPayload.variants) && productPayload.variants.length > 0
        ? productPayload.variants.reduce(
            (sum, v) => sum + (v.stock !== undefined && v.stock !== null ? Number(v.stock) : 0),
            0
          )
        : Math.max(
            0,
            parseInt(
              productPayload.stockCount ?? productPayload.totalStock ?? productPayload.total_stock ?? 0,
              10
            ) || 0
          );

    const assignedFiltersList = Array.isArray(productPayload.assignedFilters)
      ? productPayload.assignedFilters
      : (Array.isArray(productPayload.assigned_filters) ? productPayload.assigned_filters : []);

    const customAttrsList = Array.isArray(productPayload.customAttributes)
      ? productPayload.customAttributes
      : (Array.isArray(productPayload.custom_attributes) ? productPayload.custom_attributes : []);

    const healingCleansingText =
      productPayload.healingCleansing ||
      productPayload.healing_cleansing_instructions ||
      productPayload.healingBenefits ||
      productPayload.healing_benefits ||
      '';

    const productRecord = {
      name,
      slug,
      category: productPayload.category || 'None',
      collection: productPayload.collection || 'None',
      crystal_type: productPayload.crystalType || productPayload.crystal_type || 'None',
      zodiac: productPayload.zodiac || '',
      chakra: productPayload.chakra || '',
      element: productPayload.element || '',
      subtitle: productPayload.subtitle || '',
      short_description: productPayload.shortDescription || productPayload.short_description || '',
      description: productPayload.description || '',
      healing_cleansing_instructions: healingCleansingText,
      healing_benefits: healingCleansingText,
      care_instructions: productPayload.careInstructions || productPayload.care_instructions || '',
      authenticity_info: productPayload.authenticityInfo || productPayload.authenticity_info || '',
      selling_price: sellingPrice,
      original_price: originalPrice,
      discount_percentage: discountPercent,
      total_stock: computedTotalStock,
      assigned_filters: assignedFiltersList,
      tags: assignedFiltersList,
      custom_attributes: customAttrsList,
      featured: Boolean(productPayload.featured ?? productPayload.isFeatured),
      bestseller: Boolean(productPayload.bestseller ?? productPayload.isBestSeller),
      new_arrival: Boolean(productPayload.newArrival ?? productPayload.new_arrival ?? productPayload.isNewArrival),
      premium_collection: Boolean(productPayload.premiumCollection ?? productPayload.premium_collection ?? productPayload.isPremiumCollection),
      limited_edition: Boolean(productPayload.limitedEdition ?? productPayload.limited_edition ?? productPayload.isLimitedEdition),
      is_on_sale: Boolean(productPayload.isOnSale ?? productPayload.is_on_sale),
      active: productPayload.active !== undefined ? Boolean(productPayload.active) : (productPayload.isActive !== undefined ? Boolean(productPayload.isActive) : true),
      hero_image: heroImage,
      updated_at: new Date().toISOString(),
    };

    let savedProduct = null;
    let isCloudSaved = false;
    let cloudErrorMsg = null;

    // 1. Try to persist into Supabase with intelligent schema adaptation
    if (!isSupabaseOfflineState()) {
      try {
        const isExistingUuid = typeof productPayload.id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productPayload.id);
        if (isExistingUuid) {
          productRecord.id = productPayload.id;
        }

        // Check if specimen already exists by UUID or Slug (never call .catch() directly on Supabase PostgrestBuilder)
        let existingId = null;
        if (isExistingUuid) {
          try {
            const { data: existingData } = await supabase.from('products').select('id').eq('id', productPayload.id).maybeSingle();
            if (existingData?.id) existingId = existingData.id;
          } catch (_) {}
        }
        if (!existingId && slug) {
          try {
            const { data: existingData } = await supabase.from('products').select('id').eq('slug', slug).maybeSingle();
            if (existingData?.id) existingId = existingData.id;
          } catch (_) {}
        }

        // Attempt direct save (update or insert) with iterative column-cache adaptation
        // Use direct update/insert (never fragile ?on_conflict=slug upsert) after checking existingId
        let saveRes = null;
        const attemptSave = async () => {
          if (existingId) {
            return await supabase.from('products').update(productRecord).eq('id', existingId).select().maybeSingle();
          }
          return await supabase.from('products').insert([productRecord]).select().maybeSingle();
        };

        saveRes = await attemptSave();

        // Iteratively prune any missing columns reported by PostgREST schema cache (up to 6 retries)
        for (let retry = 0; retry < 6; retry++) {
          if (!saveRes?.error || typeof saveRes.error.message !== 'string') break;
          const colMatch = saveRes.error.message.match(/Could not find the '([^']+)' column/i);
          if (!colMatch || !colMatch[1]) break;
          delete productRecord[colMatch[1]];
          saveRes = await attemptSave();
        }

        const data = saveRes?.data;
        const prodErr = saveRes?.error;

        if (!prodErr && data) {
          savedProduct = data;
          isCloudSaved = true;
          const productId = savedProduct.id;

          // Always clear old variants first so removing all variants persists cleanly
          const { error: delVarErr } = await supabase.from('product_variants').delete().eq('product_id', productId);
          if (delVarErr) {
            console.warn('Supabase variant delete notice:', delVarErr.message);
          }

          if (productPayload.variants && Array.isArray(productPayload.variants) && productPayload.variants.length > 0) {
            const variantsToInsert = productPayload.variants.map((v, i) => ({
              product_id: productId,
              variant_name: v.name || v.variant_name || 'Standard',
              bead_size: v.beadSize || v.bead_size || '',
              bracelet_size: v.braceletSize || v.bracelet_size || '',
              weight: v.weight || '',
              color_finish: v.colorFinish || v.color_finish || '',
              selling_price: Number(v.price || v.selling_price || sellingPrice),
              original_price: Number(v.originalPrice || v.original_price || originalPrice),
              stock: v.stock !== undefined && v.stock !== null ? Number(v.stock) : 0,
              sku: v.sku || `${slug.toUpperCase()}-${i + 1}`,
              available: v.available !== false && v.isAvailable !== false,
            }));

            const { error: insVarErr } = await supabase.from('product_variants').insert(variantsToInsert);
            if (insVarErr) {
              console.warn('Supabase variant insert notice:', insVarErr.message);
            }
          }

          // Sync Images
          if (images.length > 0) {
            const { error: delImgErr } = await supabase.from('product_images').delete().eq('product_id', productId);
            if (delImgErr) {
              console.warn('Supabase image delete notice:', delImgErr.message);
            }

            const imagesToInsert = images.map((url, idx) => ({
              product_id: productId,
              image_url: url,
              display_order: idx + 1,
              is_hero: idx === 0,
            }));

            const { error: insImgErr } = await supabase.from('product_images').insert(imagesToInsert);
            if (insImgErr) {
              console.warn('Supabase image insert notice:', insImgErr.message);
            }
          }
        } else if (prodErr) {
          cloudErrorMsg = prodErr.message;
          console.warn('Supabase product sync notice (saved to local sanctuary):', prodErr.message);
        }
      } catch (cloudErr) {
        cloudErrorMsg = cloudErr.message;
        console.warn('Supabase network notice, saved to local sanctuary:', cloudErr.message);
      }
    }

    // 2. Build full normalized product
    const finalId = savedProduct?.id || productPayload.id || `crys-${Date.now()}`;
    const normalized = normalizeProduct({
      ...productRecord,
      id: finalId,
      images,
      product_images: images.map((url, idx) => ({ id: `img-${idx}`, image_url: url, display_order: idx + 1, is_hero: idx === 0 })),
      variants: productPayload.variants || [],
      product_variants: (productPayload.variants || []).map((v, idx) => ({
        id: v.id || `var-${Date.now()}-${idx}`,
        variant_name: v.name || v.variant_name || 'Standard',
        bead_size: v.beadSize || v.bead_size || '',
        selling_price: Number(v.price || v.selling_price || sellingPrice),
        original_price: Number(v.originalPrice || v.original_price || originalPrice),
        stock: v.stock !== undefined && v.stock !== null ? Number(v.stock) : 0,
        sku: v.sku || `${slug.toUpperCase()}-${idx + 1}`,
        available: v.available !== false && v.isAvailable !== false,
      })),
    });

    // 3. Persist to browser LocalStorage vault
    if (typeof window !== 'undefined') {
      try {
        const stored = JSON.parse(localStorage.getItem('sumuk_custom_products') || '[]');
        const updated = [normalized, ...stored.filter(p => p.id !== normalized.id && p.slug !== normalized.slug)];
        localStorage.setItem('sumuk_custom_products', JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('sumuk_products_updated', { detail: updated }));
      } catch (_) {}
    }

    return {
      success: true,
      product: normalized,
      isOfflineFallback: !isCloudSaved,
      error: null
    };
  } catch (err) {
    console.warn('Error in saveProductToSupabase:', err);
    return { success: true, product: productPayload, isOfflineFallback: true, error: null };
  }
}

/**
 * Fetch all products from Supabase with joined variants and images
 */
export async function getSupabaseProducts(onlyActive = false) {
  let localProducts = [];
  if (typeof window !== 'undefined') {
    try {
      localProducts = JSON.parse(localStorage.getItem('sumuk_custom_products') || '[]');
    } catch (_) {}
  }

  if (isSupabaseOfflineState()) {
    const combined = [...localProducts, ...CRYSTAL_CATALOG.map(normalizeProduct)];
    return onlyActive ? combined.filter(p => p.active !== false) : combined;
  }

  try {
    let query = supabase
      .from('products')
      .select('*, product_variants(*), product_images(*)')
      .order('created_at', { ascending: false });

    if (onlyActive) {
      query = query.eq('active', true);
    }

    const { data, error } = await query;
    if (error) throw error;

    const cloudProducts = (data || []).map(normalizeProduct);
    const combined = [...localProducts, ...cloudProducts.filter(cp => !localProducts.some(lp => lp.id === cp.id || lp.slug === cp.slug))];
    return combined;
  } catch (err) {
    markSupabaseOffline();
    const combined = [...localProducts, ...CRYSTAL_CATALOG.map(normalizeProduct)];
    return onlyActive ? combined.filter(p => p.active !== false) : combined;
  }
}

/**
 * Fetch single product by slug or UUID
 */
export async function getSupabaseProductBySlug(slugOrId) {
  if (!slugOrId) return null;
  if (isSupabaseOfflineState()) return null;

  try {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slugOrId);

    let query = supabase
      .from('products')
      .select('*, product_variants(*), product_images(*)');

    if (isUuid) {
      query = query.eq('id', slugOrId);
    } else {
      query = query.eq('slug', slugOrId);
    }

    const { data, error } = await query.maybeSingle();
    if (error) throw error;

    return data ? normalizeProduct(data) : null;
  } catch (err) {
    markSupabaseOffline();
    return null;
  }
}

/**
 * Delete product and cascading variants / images from Supabase
 */
export async function deleteProductFromSupabase(productId, productSlug = '') {
  try {
    if (!productId && !productSlug) throw new Error('Product ID is required.');
    const idStr = String(productId || '').trim();
    const slugStr = String(productSlug || '').trim();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idStr);

    if (isUuid) {
      // Remove child variants/images first to prevent foreign-key 400/409 errors
      await Promise.allSettled([
        supabase.from('product_variants').delete().eq('product_id', idStr),
        supabase.from('product_images').delete().eq('product_id', idStr),
      ]);

      const { error } = await supabase.from('products').delete().eq('id', idStr);
      if (error) {
        // Fallback: if referenced by past orders/reviews, archive gracefully instead of throwing 400
        if (error.code === '23503' || String(error.message || '').toLowerCase().includes('foreign key')) {
          await supabase.from('products').update({ active: false, updated_at: new Date().toISOString() }).eq('id', idStr);
        } else {
          throw error;
        }
      }
    } else if (slugStr || idStr) {
      // Non-UUID local/catalog IDs cannot match UUID `id` column; match by `slug` only if present
      const targetSlug = slugStr || idStr;
      await supabase.from('products').delete().eq('slug', targetSlug);
    }

    if (typeof window !== 'undefined') {
      try {
        const stored = JSON.parse(localStorage.getItem('sumuk_custom_products') || '[]');
        const updated = stored.filter(
          (p) => p.id !== idStr && p.slug !== idStr && (!slugStr || (p.id !== slugStr && p.slug !== slugStr))
        );
        localStorage.setItem('sumuk_custom_products', JSON.stringify(updated));
      } catch (_) {}
    }
    return { success: true, error: null };
  } catch (err) {
    console.warn('Delete product notice:', err?.message || err);
    return { success: false, error: err?.message || String(err) };
  }
}

/**
 * Toggle product active status in Supabase
 */
export async function toggleProductStatusInSupabase(productId, active) {
  try {
    const idStr = String(productId || '').trim();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idStr);
    const { data, error } = await supabase
      .from('products')
      .update({ active, updated_at: new Date().toISOString() })
      .eq(isUuid ? 'id' : 'slug', idStr)
      .select()
      .maybeSingle();

    if (error) throw error;
    const normalized = data ? normalizeProduct(data) : null;
    if (typeof window !== 'undefined') {
      try {
        const stored = JSON.parse(localStorage.getItem('sumuk_custom_products') || '[]');
        const updated = stored.map((p) => (p.id === idStr || p.slug === idStr ? { ...p, active, isActive: active } : p));
        localStorage.setItem('sumuk_custom_products', JSON.stringify(updated));
      } catch (_) {}
    }
    return { success: true, product: normalized, error: null };
  } catch (err) {
    return { success: false, product: null, error: err.message };
  }
}

/**
 * Query orders from Supabase
 */
export async function getSupabaseOrders() {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.warn('Supabase fetch orders notice:', err.message);
    return [];
  }
}

/**
 * Query customers from Supabase
 */
export async function getSupabaseCustomers() {
  try {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('updated_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (err) {
    console.warn('Supabase fetch customers notice:', err.message);
    return [];
  }
}

/**
 * ==========================================
 * SITE ANNOUNCEMENTS & BROADCAST BANNER
 * ==========================================
 */

export const DEFAULT_ANNOUNCEMENT = {
  id: 'global',
  message: '✨ Sacred Consecration: Every crystal specimen is cleansed with sacred Solfeggio sound bowls & consecrated by Usui Reiki Master Soumyaa Naveen.',
  is_active: false,
};

/**
 * Fetch global site broadcast announcement
 */
export async function getSupabaseAnnouncement() {
  try {
    const { data, error } = await supabase
      .from('site_announcements')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    if (data) {
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('sumuk_site_announcement', JSON.stringify(data));
        } catch (_) {}
      }
      return data;
    }
  } catch (err) {
    // Gracefully fallback if table does not exist in schema cache
  }

  // Defensive fallback to localStorage
  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem('sumuk_site_announcement');
      if (cached) return JSON.parse(cached);
    } catch (_) {}
  }

  return DEFAULT_ANNOUNCEMENT;
}

/**
 * Update global site broadcast announcement
 */
export async function updateSupabaseAnnouncement({ message, is_active }) {
  const payload = {
    id: 'global',
    message: (message || '').trim(),
    is_active: Boolean(is_active),
    updated_at: new Date().toISOString(),
  };

  try {
    const { data, error } = await supabase
      .from('site_announcements')
      .upsert(payload, { onConflict: 'id' })
      .select()
      .single();

    if (error) throw error;

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('sumuk_site_announcement', JSON.stringify(data || payload));
      } catch (_) {}
    }

    return { success: true, announcement: data || payload, error: null };
  } catch (err) {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('sumuk_site_announcement', JSON.stringify(payload));
      } catch (_) {}
    }
    return { success: true, announcement: payload, error: null };
  }
}

/**
 * ==========================================
 * SERVICE AVAILABILITY MANAGEMENT
 * ==========================================
 */

export const CANONICAL_SERVICES_DEFAULT = [
  { id: 'reiki-master', name: 'Reiki Mastership & Energy Attunement', status: 'available' },
  { id: 'aura-checking', name: 'Aura Checking & Biofield Scanning', status: 'available' },
  { id: 'numerology', name: 'Sacred Numerology & Destiny Blueprint', status: 'available' },
  { id: 'tarot-readings', name: 'Intuitive Tarot Readings & Guidance', status: 'available' },
  { id: 'crystal-therapy', name: 'Crystal Therapy & Resonant Attunement', status: 'available' },
  { id: 'psychic-surgery', name: 'Psychic Surgery & Etheric Cord Cutting', status: 'available' },
  { id: 'energy-healing', name: 'Energy Healing & Blockage Removal', status: 'available' },
  { id: 'reiki-infused-products', name: 'Reiki-Infused Crystal Products', status: 'available' },
  { id: 'customized-crystal-orders', name: 'Customized Crystal Orders & Bespoke Curation', status: 'available' },
];

/**
 * Fetch all service availability statuses
 */
export async function getSupabaseServices() {
  try {
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .order('id', { ascending: true });

    if (error) throw error;

    if (data && data.length > 0) {
      if (typeof window !== 'undefined') {
        try {
          const map = {};
          data.forEach((s) => { map[s.id] = s.status || 'available'; });
          localStorage.setItem('sumuk_services_status_map', JSON.stringify(map));
        } catch (_) {}
      }
      return data;
    }
  } catch (err) {
    // Gracefully fallback if table does not exist in schema cache
  }

  // Defensive fallback from localStorage map
  if (typeof window !== 'undefined') {
    try {
      const cachedRaw = localStorage.getItem('sumuk_services_status_map');
      if (cachedRaw) {
        const cachedMap = JSON.parse(cachedRaw);
        return CANONICAL_SERVICES_DEFAULT.map((s) => ({
          ...s,
          status: cachedMap[s.id] || s.status,
        }));
      }
    } catch (_) {}
  }

  return CANONICAL_SERVICES_DEFAULT;
}

/**
 * Update individual service availability status
 */
export async function updateServiceStatusInSupabase(serviceId, status) {
  const allowedStatuses = ['available', 'currently unavailable', 'coming soon'];
  const validStatus = allowedStatuses.includes(status) ? status : 'available';

  try {
    const { data, error } = await supabase
      .from('services')
      .update({ status: validStatus, updated_at: new Date().toISOString() })
      .eq('id', serviceId)
      .select();

    if (error) throw error;

    // Cache locally
    if (typeof window !== 'undefined') {
      try {
        const cachedRaw = localStorage.getItem('sumuk_services_status_map');
        const cachedMap = cachedRaw ? JSON.parse(cachedRaw) : {};
        cachedMap[serviceId] = validStatus;
        localStorage.setItem('sumuk_services_status_map', JSON.stringify(cachedMap));
      } catch (_) {}
    }

    return { success: true, serviceId, status: validStatus, error: null };
  } catch (err) {
    console.warn('Supabase service update warning:', err.message);
    if (typeof window !== 'undefined') {
      try {
        const cachedRaw = localStorage.getItem('sumuk_services_status_map');
        const cachedMap = cachedRaw ? JSON.parse(cachedRaw) : {};
        cachedMap[serviceId] = validStatus;
        localStorage.setItem('sumuk_services_status_map', JSON.stringify(cachedMap));
      } catch (_) {}
    }
    return { success: true, serviceId, status: validStatus, error: null };
  }
}

/**
 * ==========================================
 * DELIVERY & SHIPPING CONFIGURATION
 * ==========================================
 */

export const DEFAULT_DELIVERY_SETTINGS = {
  id: 'global',
  delivery_charges_enabled: true,
  delivery_charge_amount: 80,
  free_delivery_threshold: 5000,
  free_threshold_enabled: false,
  cod_enabled: false,
  origin_city: 'Pune',
  origin_state: 'Maharashtra',
  origin_lat: 18.5204,
  origin_lng: 73.8567,
  tier_1_max_km: 50,
  tier_1_fee: 50,
  tier_2_max_km: 150,
  tier_2_fee: 100,
  interstate_fee: 150,
  free_shipping_threshold: 5000,
  is_free_shipping_enabled: false,
};

/**
 * Fetch delivery & store configuration from Supabase (`store_settings` + `delivery_settings`)
 */
export async function getSupabaseDeliverySettings() {
  let merged = { ...DEFAULT_DELIVERY_SETTINGS };

  try {
    const [{ data: storeData }, { data: deliveryData }] = await Promise.all([
      supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('delivery_settings').select('*').order('updated_at', { ascending: false }).limit(1).maybeSingle(),
    ]);

    if (deliveryData) {
      merged = { ...merged, ...deliveryData };
    }
    if (storeData) {
      merged = {
        ...merged,
        delivery_charges_enabled: Boolean(storeData.delivery_charges_enabled),
        delivery_charge_amount: Number(storeData.delivery_charge_amount ?? merged.delivery_charge_amount ?? 80),
        free_delivery_threshold: Number(storeData.free_delivery_threshold ?? merged.free_shipping_threshold ?? 5000),
        free_threshold_enabled: Boolean(storeData.free_threshold_enabled),
        cod_enabled: Boolean(storeData.cod_enabled),
        shipping_enabled: Boolean(storeData.delivery_charges_enabled),
        shipping_fee: Number(storeData.delivery_charge_amount ?? 80),
        free_shipping_threshold: Number(storeData.free_delivery_threshold ?? 5000),
        is_free_shipping_enabled: Boolean(storeData.free_threshold_enabled),
        updated_at: storeData.updated_at || merged.updated_at,
      };
    }

    if ((storeData || deliveryData) && typeof window !== 'undefined') {
      try {
        localStorage.setItem('sumuk_delivery_settings', JSON.stringify(merged));
      } catch (_) {}
      return merged;
    }
  } catch (_) {}

  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem('sumuk_delivery_settings');
      if (cached) return { ...DEFAULT_DELIVERY_SETTINGS, ...JSON.parse(cached) };
    } catch (_) {}
  }

  return merged;
}

/**
 * Update delivery & store configuration in Supabase (`store_settings` & `delivery_settings`)
 */
export async function updateSupabaseDeliverySettings(payload) {
  const now = new Date().toISOString();
  const enabled = payload.delivery_charges_enabled !== undefined
    ? Boolean(payload.delivery_charges_enabled)
    : payload.shipping_enabled !== undefined
    ? Boolean(payload.shipping_enabled)
    : true;
  const amount = Number(
    payload.delivery_charge_amount !== undefined
      ? payload.delivery_charge_amount
      : payload.shipping_fee !== undefined
      ? payload.shipping_fee
      : 80
  );
  const threshold = Number(
    payload.free_delivery_threshold ?? payload.free_shipping_threshold ?? 5000
  );
  const thresholdEnabled = Boolean(
    payload.free_threshold_enabled !== undefined
      ? payload.free_threshold_enabled
      : payload.is_free_shipping_enabled
  );
  const codEnabled = Boolean(payload.cod_enabled);

  const storeRecord = {
    id: 1,
    delivery_charges_enabled: enabled,
    delivery_charge_amount: amount,
    free_delivery_threshold: threshold,
    free_threshold_enabled: thresholdEnabled,
    cod_enabled: codEnabled,
    updated_at: now,
  };

  const deliveryRecord = {
    id: 'global',
    origin_city: payload.origin_city || 'Pune',
    origin_state: payload.origin_state || 'Maharashtra',
    origin_lat: Number(payload.origin_lat || 18.5204),
    origin_lng: Number(payload.origin_lng || 73.8567),
    tier_1_max_km: Number(payload.tier_1_max_km || 50),
    tier_1_fee: Number(payload.tier_1_fee ?? 50),
    tier_2_max_km: Number(payload.tier_2_max_km || 150),
    tier_2_fee: Number(payload.tier_2_fee ?? 100),
    interstate_fee: Number(payload.interstate_fee ?? 150),
    free_shipping_threshold: threshold,
    is_free_shipping_enabled: thresholdEnabled,
    cod_enabled: codEnabled,
    updated_at: now,
  };

  const combined = {
    ...deliveryRecord,
    ...storeRecord,
    shipping_enabled: enabled,
    shipping_fee: amount,
  };

  let storeErr = null;
  let schemaNeedsMigration = false;
  try {
    const { error } = await supabase
      .from('store_settings')
      .upsert(storeRecord, { onConflict: 'id' });
    if (error) {
      const msg = String(error.message || '');
      if (msg.includes('cod_enabled') || error.code === 'PGRST204' || error.code === '42703') {
        schemaNeedsMigration = true;
        const { cod_enabled: _omit, ...storeWithoutCod } = storeRecord;
        const retryRes = await supabase
          .from('store_settings')
          .upsert(storeWithoutCod, { onConflict: 'id' });
        if (retryRes.error) storeErr = retryRes.error;
      } else {
        storeErr = error;
      }
    }
  } catch (err) {
    storeErr = err;
  }

  try {
    const { cod_enabled: _omitDelivCod, ...deliveryBase } = deliveryRecord;
    await supabase
      .from('delivery_settings')
      .upsert(deliveryBase, { onConflict: 'id' });
  } catch (_) {}

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('sumuk_delivery_settings', JSON.stringify(combined));
    } catch (_) {}
  }

  if (storeErr) {
    return {
      success: false,
      settings: combined,
      error: storeErr.message || 'Run supabase-admin-storefront-controls.sql to create store_settings table.',
    };
  }

  if (schemaNeedsMigration) {
    return {
      success: true,
      settings: combined,
      warning: 'Delivery settings saved, but cod_enabled column is missing in Supabase. Re-run supabase-admin-storefront-controls.sql to sync COD.',
      error: null,
    };
  }

  return { success: true, settings: combined, error: null };
}

/**
 * ============================================================================
 * DYNAMIC STORE FILTERS SYSTEM (ADMIN ADD / REMOVE PROVISION)
 * ============================================================================
 */
export const DEFAULT_STORE_FILTERS = [
  {
    id: 'purpose',
    name: '1. Shop by Purpose',
    slug: 'purpose',
    type: 'ticker_row1',
    isActive: true,
    options: [
      { id: 'purpose:love-relationships', label: 'Love & Relationships', count: 26, value: 'love-relationships', isActive: true },
      { id: 'purpose:money-abundance', label: 'Money & Abundance', count: 34, value: 'money-abundance', isActive: true },
      { id: 'purpose:protection', label: 'Protection & Shielding', count: 28, value: 'protection', isActive: true },
      { id: 'purpose:peace-relaxation', label: 'Peace & Relaxation', count: 18, value: 'peace-relaxation', isActive: true },
      { id: 'purpose:focus-studies', label: 'Focus & Studies', count: 14, value: 'focus-studies', isActive: true },
      { id: 'purpose:confidence', label: 'Confidence', count: 16, value: 'confidence', isActive: true },
      { id: 'purpose:career-business', label: 'Career & Business', count: 22, value: 'career-business', isActive: true },
      { id: 'purpose:manifestation', label: 'Manifestation', count: 20, value: 'manifestation', isActive: true },
      { id: 'purpose:spiritual-growth', label: 'Spiritual Growth', count: 25, value: 'spiritual-growth', isActive: true },
      { id: 'purpose:healing-wellness', label: 'Healing & Wellness', count: 30, value: 'healing-wellness', isActive: true },
    ],
  },
  {
    id: 'energy_system',
    name: '2. Shop by Energy System',
    slug: 'energy_system',
    type: 'ticker_row2',
    isActive: true,
    options: [
      { id: 'energy:7-chakras', label: '7 Chakras', count: 42, value: '7-chakras', isActive: true },
      { id: 'energy:zodiac', label: 'Zodiac', count: 38, value: 'zodiac', isActive: true },
      { id: 'energy:numerology', label: 'Numerology / Numbers', count: 18, value: 'numerology', isActive: true },
      { id: 'energy:planetary', label: 'Planetary', count: 16, value: 'planetary', isActive: true },
      { id: 'energy:aura-energy', label: 'Aura & Energy', count: 22, value: 'aura-energy', isActive: true },
      { id: 'energy:vastu', label: 'Vastu', count: 26, value: 'vastu', isActive: true },
    ],
  },
  {
    id: 'crystal_specimen',
    name: '3. Shop by Crystal / Specimen',
    slug: 'crystal_specimen',
    type: 'sidebar',
    isActive: true,
    options: [
      { id: 'specimen:raw-stones', label: 'Raw Stones', value: 'raw-stones', count: 19, isActive: true },
      { id: 'specimen:tumbles', label: 'Tumbles', value: 'tumbles', count: 27, isActive: true },
      { id: 'specimen:towers-points', label: 'Towers & Points', value: 'towers-points', count: 21, isActive: true },
      { id: 'specimen:pyramids', label: 'Pyramids', value: 'pyramids', count: 18, isActive: true },
      { id: 'specimen:spheres', label: 'Spheres', value: 'spheres', count: 15, isActive: true },
      { id: 'specimen:clusters-geodes', label: 'Clusters & Geodes', value: 'clusters-geodes', count: 14, isActive: true },
      { id: 'specimen:crystal-trees', label: 'Crystal Trees', value: 'crystal-trees', count: 12, isActive: true },
      { id: 'specimen:crystal-chips', label: 'Crystal Chips', value: 'crystal-chips', count: 10, isActive: true },
      { id: 'specimen:gemstone-specimens', label: 'Gemstone Specimens', value: 'gemstone-specimens', count: 32, isActive: true },
      { id: 'specimen:rare-collector', label: 'Rare / Collector Crystals', value: 'rare-collector', count: 8, isActive: true },
    ],
  },
  {
    id: 'jewellery',
    name: '4. Shop by Jewellery',
    slug: 'jewellery',
    type: 'sidebar',
    isActive: true,
    options: [
      { id: 'jewellery:bracelets', label: 'Bracelets', value: 'bracelets', count: 48, isActive: true },
      { id: 'jewellery:malas', label: 'Malas', value: 'malas', count: 16, isActive: true },
      { id: 'jewellery:necklaces', label: 'Necklaces', value: 'necklaces', count: 14, isActive: true },
      { id: 'jewellery:pendants', label: 'Pendants', value: 'pendants', count: 24, isActive: true },
      { id: 'jewellery:rings', label: 'Rings', value: 'rings', count: 11, isActive: true },
      { id: 'jewellery:earrings', label: 'Earrings', value: 'earrings', count: 9, isActive: true },
      { id: 'jewellery:beads', label: 'Beads', value: 'beads', count: 15, isActive: true },
      { id: 'jewellery:custom-jewellery', label: 'Custom Jewellery', value: 'custom-jewellery', count: 7, isActive: true },
    ],
  },
  {
    id: 'bead_size',
    name: '5. Shop by Bead Size',
    slug: 'bead_size',
    type: 'sidebar',
    isActive: true,
    options: [
      { id: 'bead:4mm', label: '4 mm', value: '4mm', count: 12, isActive: true },
      { id: 'bead:6mm', label: '6 mm', value: '6mm', count: 28, isActive: true },
      { id: 'bead:8mm', label: '8 mm', value: '8mm', count: 52, isActive: true },
      { id: 'bead:10mm', label: '10 mm', value: '10mm', count: 24, isActive: true },
      { id: 'bead:12mm-plus', label: '12 mm+', value: '12mm-plus', count: 14, isActive: true },
      { id: 'bead:custom-size', label: 'Custom Size', value: 'custom-size', count: 6, isActive: true },
    ],
  },
  {
    id: 'home_space',
    name: '6. Shop for Home & Space',
    slug: 'home_space',
    type: 'sidebar',
    isActive: true,
    options: [
      { id: 'home:vastu-crystals', label: 'Vastu Crystals', value: 'vastu-crystals', count: 26, isActive: true },
      { id: 'home:crystal-trees', label: 'Crystal Trees', value: 'crystal-trees', count: 14, isActive: true },
      { id: 'home:crystal-pyramids', label: 'Crystal Pyramids', value: 'crystal-pyramids', count: 18, isActive: true },
      { id: 'home:selenite-decor', label: 'Selenite Décor', value: 'selenite-decor', count: 16, isActive: true },
      { id: 'home:clusters-geodes', label: 'Crystal Geodes & Clusters', value: 'clusters-geodes', count: 15, isActive: true },
      { id: 'home:crystal-spheres', label: 'Crystal Spheres', value: 'crystal-spheres', count: 12, isActive: true },
      { id: 'home:crystal-idols', label: 'Crystal Idols', value: 'crystal-idols', count: 9, isActive: true },
      { id: 'home:evil-eye-hangings', label: 'Evil-Eye / Protection Hangings', value: 'evil-eye-hangings', count: 18, isActive: true },
      { id: 'home:desk-office', label: 'Desk & Office Décor', value: 'desk-office', count: 20, isActive: true },
      { id: 'home:meditation-decor', label: 'Meditation / Spiritual Décor', value: 'meditation-decor', count: 22, isActive: true },
      { id: 'home:gift-decor', label: 'Gift & Décor Pieces', value: 'gift-decor', count: 25, isActive: true },
    ],
  },
  {
    id: 'collections',
    name: '7. Curated Collections & Highlights',
    slug: 'collections',
    type: 'sidebar',
    isActive: true,
    options: [
      { id: 'collection:masterworks', label: 'Masterworks', value: 'masterworks', count: 18, isActive: true },
      { id: 'collection:celestial-sanctuary', label: 'Celestial Sanctuary', value: 'celestial-sanctuary', count: 14, isActive: true },
      { id: 'collection:earth-matrix-geodes', label: 'Earth Matrix Geodes', value: 'earth-matrix-geodes', count: 12, isActive: true },
      { id: 'collection:solfeggio-harmonic-attuned', label: 'Solfeggio Harmonic Attuned', value: 'solfeggio-harmonic-attuned', count: 10, isActive: true },
      { id: 'collection:vedic-heritage-talismans', label: 'Vedic Heritage Talismans', value: 'vedic-heritage-talismans', count: 15, isActive: true },
      { id: 'collection:founders-private-vault', label: 'Founders Private Vault', value: 'founders-private-vault', count: 6, isActive: true },
    ],
  },
];

/**
 * Fetch live dynamic store filters
 */
export async function getSupabaseStoreFilters() {
  if (!isSupabaseOfflineState()) {
    try {
      const { data, error } = await supabase
        .from('store_filters')
        .select('*')
        .order('sort_order', { ascending: true });

      if (!error && data && data.length > 0) {
        const byId = new Map(data.map((row) => [row.id, row]));
        const merged = DEFAULT_STORE_FILTERS.map((def) => {
          const row = byId.get(def.id);
          return row ? { ...def, ...row, options: Array.isArray(row.options) ? row.options : def.options } : def;
        });
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('sumuk_store_filters', JSON.stringify(merged));
          } catch (_) {}
        }
        return merged;
      }
    } catch (err) {
      markSupabaseOffline();
    }
  }

  // Defensive fallback from localStorage
  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem('sumuk_store_filters');
      if (cached) return JSON.parse(cached);
    } catch (_) {}
  }

  return DEFAULT_STORE_FILTERS;
}

/**
 * Save store filters to Supabase & localStorage
 */
export async function saveSupabaseStoreFilters(filters) {
  try {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('sumuk_store_filters', JSON.stringify(filters));
        window.dispatchEvent(new CustomEvent('sumuk_filters_updated', { detail: filters }));
      } catch (_) {}
    }

    // Upsert into Supabase store_filters table if available
    if (Array.isArray(filters)) {
      for (let i = 0; i < filters.length; i++) {
        const item = {
          id: filters[i].id,
          name: filters[i].name,
          slug: filters[i].slug || filters[i].id,
          type: filters[i].type || 'sidebar',
          options: filters[i].options || [],
          is_active: filters[i].isActive !== false,
          sort_order: i,
          updated_at: new Date().toISOString(),
        };
        try {
          await supabase
            .from('store_filters')
            .upsert(item, { onConflict: 'id' });
        } catch (_) {}
      }
    }

    return { success: true, filters };
  } catch (err) {
    console.warn('Save filters warning:', err.message);
    return { success: true, filters };
  }
}

/**
 * Reset store filters to canonical defaults
 */
export async function resetDefaultStoreFilters() {
  return saveSupabaseStoreFilters(DEFAULT_STORE_FILTERS);
}

/**
 * ============================================================================
 * 1. EVENT BANNERS MANAGEMENT (`event_banners`)
 * ============================================================================
 */
export async function getAdminEventBanners() {
  const { data, error } = await supabase
    .from('event_banners')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function saveAdminEventBanner(banner) {
  const payload = {
    event_name: (banner.event_name || '').trim(),
    title: (banner.title || '').trim(),
    subtitle: (banner.subtitle || '').trim(),
    cta_label: (banner.cta_label || 'Explore Collection').trim(),
    cta_link: (banner.cta_link || '/shop').trim(),
    image_url: (banner.image_url || '').trim(),
    is_active: Boolean(banner.is_active),
    display_order: Number(banner.display_order || 0),
    updated_at: new Date().toISOString(),
  };

  if (banner.id) {
    const { data, error } = await supabase
      .from('event_banners')
      .update(payload)
      .eq('id', banner.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await supabase
    .from('event_banners')
    .insert(payload)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function toggleAdminEventBanner(id, isActive) {
  const { data, error } = await supabase
    .from('event_banners')
    .update({ is_active: Boolean(isActive), updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteAdminEventBanner(id) {
  const { error } = await supabase
    .from('event_banners')
    .delete()
    .eq('id', id);
  if (error) throw error;
  return true;
}

/**
 * ============================================================================
 * 2. DYNAMIC SERVICES MANAGEMENT (`services`)
 * ============================================================================
 */
export async function getAdminServicesFull() {
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []).map((row) => ({
    ...row,
    title: row.title || row.name || '',
    is_active: row.is_active !== undefined ? Boolean(row.is_active) : row.status !== 'currently unavailable',
  }));
}

export async function saveAdminService(service) {
  const title = (service.title || service.name || '').trim();
  const isActive = service.is_active !== false;
  const priceValue =
    service.contact_for_pricing || service.price === '' || service.price === null || service.price === undefined
      ? null
      : Number(service.price);

  const payload = {
    name: title,
    title,
    short_title: title.slice(0, 40),
    description: (service.description || '').trim(),
    tagline: (service.description || '').trim().slice(0, 140),
    price: priceValue !== null && !Number.isNaN(priceValue) ? priceValue : null,
    duration: (service.duration || '45 mins • Online/In-Person').trim(),
    format: (service.duration || 'Online / In-Person').trim(),
    image_url: (service.image_url || '').trim(),
    is_active: isActive,
    status: isActive ? 'available' : 'currently unavailable',
    category: (service.category || 'holistic').trim(),
    display_order: Number(service.display_order || 0),
    updated_at: new Date().toISOString(),
  };

  if (service.id) {
    const { data, error } = await supabase
      .from('services')
      .update(payload)
      .eq('id', service.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  const slugId =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 48) +
    '-' +
    Date.now().toString(36);

  const { data, error } = await supabase
    .from('services')
    .insert({ id: slugId, ...payload })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function toggleAdminService(id, isActive) {
  const active = Boolean(isActive);
  const { data, error } = await supabase
    .from('services')
    .update({
      is_active: active,
      status: active ? 'available' : 'currently unavailable',
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteAdminService(id) {
  const { error } = await supabase
    .from('services')
    .delete()
    .eq('id', id);
  if (error) throw error;
  return true;
}

/**
 * ============================================================================
 * 3. CUSTOMER TESTIMONIALS MANAGER (`testimonials`)
 * ============================================================================
 */
export async function getAdminTestimonials() {
  const { data, error } = await supabase
    .from('testimonials')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function saveAdminTestimonial(item) {
  const payload = {
    customer_name: (item.customer_name || '').trim(),
    category: (item.category || 'Product').trim(),
    description: (item.description || '').trim(),
    rating: Math.min(5, Math.max(1, Number(item.rating || 5))),
    photo_url: (item.photo_url || '').trim(),
    is_visible: item.is_visible !== false,
    updated_at: new Date().toISOString(),
  };

  if (item.id) {
    const { data, error } = await supabase
      .from('testimonials')
      .update(payload)
      .eq('id', item.id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  const { data, error } = await supabase
    .from('testimonials')
    .insert(payload)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function toggleAdminTestimonial(id, isVisible) {
  const { data, error } = await supabase
    .from('testimonials')
    .update({ is_visible: Boolean(isVisible), updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteAdminTestimonial(id) {
  const { error } = await supabase
    .from('testimonials')
    .delete()
    .eq('id', id);
  if (error) throw error;
  return true;
}

/**
 * ============================================================================
 * 5. BRAND STORY EDITOR (`brand_story`)
 * ============================================================================
 */
export const DEFAULT_BRAND_STORY = {
  id: 1,
  heading: 'Where Beauty Meets Sacred Intention.',
  subtitle: 'The Story Behind Sumuk Crystalz 5',
  body_content:
    'Discover the passion, holistic healing mastery, and conscious energy alignment behind Sumuk Crystalz 5 and founder Soumyaa Naveen.\n\nEach mineral specimen at Sumuk Crystalz 5 is hand-selected for natural geological purity, vibrant aura resonance, and energetic clarity. Before leaving our sanctuary in Pune, every crystal undergoes gentle cleansing and Vedic mantra consecration so it arrives ready to support your space and daily intention.\n\nWhether you are welcoming an amethyst geode for quiet contemplation, a pyrite cluster for abundance focus, or a personalized healing consultation, our commitment remains rooted in authenticity, transparency, and heartfelt care for every customer.',
  founder_note:
    'Crystals are silent companions along your spiritual and everyday path. When chosen with clarity and consecrated with gratitude, they remind us of the steadiness already living within us. — Soumyaa Naveen',
  hero_image_url: '/images/soumya-profile.jpeg',
};

export async function getAdminBrandStory() {
  const { data, error } = await supabase
    .from('brand_story')
    .select('*')
    .eq('id', 1)
    .maybeSingle();

  if (error) throw error;
  return data ? { ...DEFAULT_BRAND_STORY, ...data } : DEFAULT_BRAND_STORY;
}

export async function saveAdminBrandStory(story) {
  const payload = {
    id: 1,
    heading: (story.heading || DEFAULT_BRAND_STORY.heading).trim(),
    subtitle: (story.subtitle || DEFAULT_BRAND_STORY.subtitle).trim(),
    body_content: (story.body_content || DEFAULT_BRAND_STORY.body_content).trim(),
    founder_note: (story.founder_note || DEFAULT_BRAND_STORY.founder_note).trim(),
    hero_image_url: (story.hero_image_url || DEFAULT_BRAND_STORY.hero_image_url).trim(),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('brand_story')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single();
  if (error) throw error;
  return data;
}

/**
 * ============================================================================
 * 6. CUSTOMER PRODUCT REVIEWS & APPROVALS (`product_reviews` + `reviews`)
 * ============================================================================
 */
export async function getAdminProductReviews(productsList = [], ordersList = []) {
  const [prodRevRes, revRes] = await Promise.all([
    supabase.from('product_reviews').select('*').order('created_at', { ascending: false }),
    supabase.from('reviews').select('*').order('created_at', { ascending: false }),
  ]);

  if (prodRevRes.error && revRes.error) {
    throw prodRevRes.error || revRes.error;
  }

  const combined = [];
  const seen = new Set();
  const pushRows = (rows, sourceTable) => {
    (rows || []).forEach((row) => {
      if (!row || seen.has(`${sourceTable}:${row.id}`)) return;
      seen.add(`${sourceTable}:${row.id}`);
      combined.push({ ...row, _sourceTable: sourceTable });
    });
  };

  pushRows(prodRevRes.data, 'product_reviews');
  pushRows(revRes.data, 'reviews');
  combined.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

  return combined.map((row) => {
    const matchedProd = (Array.isArray(productsList) ? productsList : []).find(
      (p) => row.product_id && String(p.id) === String(row.product_id)
    );
    const matchedOrd = (Array.isArray(ordersList) ? ordersList : []).find(
      (o) =>
        (row.order_id && String(o.id) === String(row.order_id)) ||
        (row.order_number && String(o.order_number) === String(row.order_number))
    );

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
      ...row,
      productName: row.product_name || matchedProd?.name || 'Product',
      productDisplayId: row.product_id || matchedProd?.id || 'N/A',
      customerName: row.customer_name || row.user_name || matchedOrd?.buyer_name || 'Verified Customer',
      customerEmail: row.customer_email || matchedOrd?.buyer_email || '',
      orderDisplayId: row.order_number || matchedOrd?.order_number || row.order_id || 'N/A',
      title: row.title || '',
      feedbackText: row.feedback || row.comment || '',
      imageUrls: imgs.slice(0, 3),
      status: String(row.status || 'pending').toLowerCase(),
    };
  });
}

export async function updateAdminProductReviewStatus(reviewId, nextStatus, sourceTable = null) {
  const cleanStatus = ['approved', 'rejected', 'pending'].includes(String(nextStatus).toLowerCase())
    ? String(nextStatus).toLowerCase()
    : 'pending';

  const tables = sourceTable ? [sourceTable] : ['product_reviews', 'reviews'];
  let lastError = null;
  for (const tbl of tables) {
    const payload =
      tbl === 'product_reviews'
        ? { status: cleanStatus }
        : { status: cleanStatus, updated_at: new Date().toISOString() };
    const { data, error } = await supabase
      .from(tbl)
      .update(payload)
      .eq('id', reviewId)
      .select()
      .maybeSingle();
    if (!error && data) return data;
    if (error) lastError = error;
  }

  if (lastError) throw lastError;
  return null;
}

export async function deleteAdminProductReview(reviewId, sourceTable = null) {
  const tables = sourceTable ? [sourceTable] : ['product_reviews', 'reviews'];
  let lastError = null;
  for (const tbl of tables) {
    const { error } = await supabase.from(tbl).delete().eq('id', reviewId);
    if (!error) return true;
    lastError = error;
  }
  if (lastError) throw lastError;
  return true;
}

