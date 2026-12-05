import { createClient } from '@supabase/supabase-js';
import { generateNextOrderNumber } from './orderNumber.js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://cmsiounkoqpwjccczebk.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_ylcqcDVWnCBJ9EhGPeEMKQ_P7-nnoVP';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
  global: {
    fetch: (url, options = {}) => fetch(url, { ...options, cache: 'no-store' }),
  },
});

// Offline & DNS failure circuit breaker to prevent console spam and slow rendering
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
 * =========================================================================
 * PRODUCT ID GENERATION & SEQUENCE SYSTEM (SUMUK CRYSTALZ 5)
 * =========================================================================
 */
export const CANONICAL_PRODUCT_CATEGORIES = [
  { category: 'Bracelet', prefix: 'BR', description: 'Sacred wrist adornments & energy bands' },
  { category: 'Mala', prefix: 'MA', description: '108 bead prayer & meditation malas' },
  { category: 'Home Decor', prefix: 'HO', description: 'Geodes, clusters, spheres & altar decor' },
  { category: 'Other', prefix: 'OT', description: 'Curated specimens, wands & miscellaneous masterworks' },
];

export function deriveCategoryPrefix(categoryName) {
  if (!categoryName || typeof categoryName !== 'string') return 'OT';
  const clean = categoryName.trim().toUpperCase().replace(/[^A-Z0-9\s]/g, '');
  if (clean === 'BRACELET' || clean.startsWith('BRACELET') || clean === 'ENERGY BANDS') return 'BR';
  if (clean === 'MALA' || clean.startsWith('MALA') || clean === 'SACRED MALAS') return 'MA';
  if (clean === 'HOME DECOR' || clean.startsWith('HOME DECOR') || clean === 'RAW GEODES' || clean === 'TUMBLE STONES') return 'HO';
  if (clean === 'OTHER') return 'OT';
  if (clean === 'CRYSTAL TREES') return 'CT';
  if (clean === 'RAW CRYSTALS') return 'RA';
  if (clean === 'GIFT SETS') return 'GI';

  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase().slice(0, 2);
  }
  return (words[0] || 'OT').toUpperCase().slice(0, 2).padEnd(2, 'X');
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

  const activeVariants = variantsList.filter((v) => v.available !== false);
  const resolvedTotalStock = activeVariants.length > 0
    ? activeVariants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)
    : (raw.total_stock !== undefined && raw.total_stock !== null
        ? Number(raw.total_stock)
        : (raw.stock_quantity !== undefined && raw.stock_quantity !== null
            ? Number(raw.stock_quantity)
            : (raw.stockCount !== undefined && raw.stockCount !== null ? Number(raw.stockCount) : 0)));

  const rawCat = raw.category || '';
  const explicitProductId = (raw.product_id || raw.productId || '').trim();
  const resolvedProductId = explicitProductId || `${deriveCategoryPrefix(rawCat)}001`;

  return {
    ...raw,
    id: raw.id,
    product_id: resolvedProductId,
    productId: resolvedProductId,
    slug: raw.slug || (raw.name ? raw.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') : `specimen-${raw.id}`),
    name: raw.name || raw.title || '',
    title: raw.name || raw.title || '',
    subtitle: raw.subtitle || '',
    shortDescription: raw.short_description || '',
    short_description: raw.short_description || '',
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
    assigned_filters: (() => {
      let list = [];
      if (Array.isArray(raw.assigned_filters)) list = raw.assigned_filters;
      else if (typeof raw.assigned_filters === 'string') {
        try { list = JSON.parse(raw.assigned_filters); } catch (_) { list = [raw.assigned_filters]; }
      } else if (Array.isArray(raw.assignedFilters)) list = raw.assignedFilters;
      else if (Array.isArray(raw.tags)) list = raw.tags;

      const inferred = [...list];
      const catLower = (raw.category || '').toLowerCase();
      const nameLower = (raw.name || raw.title || '').toLowerCase();
      const shortDescLower = (raw.short_description || raw.subtitle || '').toLowerCase();
      const descLower = (raw.description || '').toLowerCase();
      const chakraLower = (raw.chakra || '').toLowerCase();
      const zodiacLower = (raw.zodiac || '').toLowerCase();

      // 1. Jewellery
      if ((catLower.includes('bracelet') || catLower.includes('bands') || nameLower.includes('bracelet') || nameLower.includes('bracelete')) && !nameLower.includes('mala')) {
        if (!inferred.includes('jewellery:bracelets')) inferred.push('jewellery:bracelets');
      }
      if (catLower.includes('mala') || nameLower.includes('mala')) {
        if (!inferred.includes('jewellery:malas')) inferred.push('jewellery:malas');
      }
      if (catLower.includes('necklace') || nameLower.includes('necklace')) {
        if (!inferred.includes('jewellery:necklaces')) inferred.push('jewellery:necklaces');
      }
      if (catLower.includes('pendant') || nameLower.includes('pendant')) {
        if (!inferred.includes('jewellery:pendants')) inferred.push('jewellery:pendants');
      }

      // 2. Crystal Specimen
      if (catLower.includes('tree') || nameLower.includes('tree')) {
        if (!inferred.includes('home:crystal-trees')) inferred.push('home:crystal-trees');
        if (!inferred.includes('specimen:crystal-trees')) inferred.push('specimen:crystal-trees');
      }
      if (catLower.includes('raw') || catLower.includes('geode') || nameLower.includes('raw') || nameLower.includes('geode') || nameLower.includes('pyrite')) {
        if (!inferred.includes('specimen:raw-stones')) inferred.push('specimen:raw-stones');
        if (!inferred.includes('specimen:clusters-geodes')) inferred.push('specimen:clusters-geodes');
      }
      if (catLower.includes('tower') || nameLower.includes('tower') || nameLower.includes('point')) {
        if (!inferred.includes('specimen:towers-points')) inferred.push('specimen:towers-points');
      }
      if (catLower.includes('pyramid') || nameLower.includes('pyramid')) {
        if (!inferred.includes('specimen:pyramids')) inferred.push('specimen:pyramids');
      }

      // Crystal identities
      if (raw.crystal_type) {
        const cKey = `crystal:${raw.crystal_type.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
        if (!inferred.includes(cKey)) inferred.push(cKey);
      }
      if (nameLower.includes('amethyst') || nameLower.includes('amethyts') || descLower.includes('amethyst')) {
        if (!inferred.includes('crystal:amethyst')) inferred.push('crystal:amethyst');
      }
      if (nameLower.includes('rose quartz') || descLower.includes('rose quartz')) {
        if (!inferred.includes('crystal:rose-quartz')) inferred.push('crystal:rose-quartz');
      }
      if (nameLower.includes('fluorite') || descLower.includes('fluorite')) {
        if (!inferred.includes('crystal:fluorite')) inferred.push('crystal:fluorite');
      }
      if (nameLower.includes('pyrite') || descLower.includes('pyrite')) {
        if (!inferred.includes('crystal:pyrite')) inferred.push('crystal:pyrite');
      }

      // 3. Purpose
      if (descLower.includes('money') || descLower.includes('wealth') || descLower.includes('abundance') || shortDescLower.includes('wealth') || nameLower.includes('pyrite')) {
        if (!inferred.includes('purpose:money-abundance')) inferred.push('purpose:money-abundance');
      }
      if (descLower.includes('love') || shortDescLower.includes('love') || shortDescLower.includes('relationship') || nameLower.includes('rose quartz')) {
        if (!inferred.includes('purpose:love-relationships')) inferred.push('purpose:love-relationships');
      }
      if (descLower.includes('protect') || descLower.includes('shield') || descLower.includes('negativity')) {
        if (!inferred.includes('purpose:protection')) inferred.push('purpose:protection');
      }
      if (descLower.includes('calm') || shortDescLower.includes('calm') || nameLower.includes('amethyst') || nameLower.includes('amethyts')) {
        if (!inferred.includes('purpose:peace-relaxation')) inferred.push('purpose:peace-relaxation');
      }
      if (descLower.includes('confidence') || descLower.includes('power')) {
        if (!inferred.includes('purpose:confidence')) inferred.push('purpose:confidence');
      }
      if (descLower.includes('heal') || descLower.includes('wellness') || nameLower.includes('fluorite')) {
        if (!inferred.includes('purpose:healing-wellness')) inferred.push('purpose:healing-wellness');
      }
      if (descLower.includes('business') || descLower.includes('career')) {
        if (!inferred.includes('purpose:career-business')) inferred.push('purpose:career-business');
      }

      // 4. Energy System
      if (chakraLower.includes('heart') || descLower.includes('heart chakra')) {
        if (!inferred.includes('energy:heart-chakra')) inferred.push('energy:heart-chakra');
      }
      if (chakraLower.includes('third eye') || descLower.includes('third eye')) {
        if (!inferred.includes('energy:third-eye-chakra')) inferred.push('energy:third-eye-chakra');
      }
      if (chakraLower.includes('crown') || descLower.includes('crown chakra')) {
        if (!inferred.includes('energy:crown-chakra')) inferred.push('energy:crown-chakra');
      }
      if (chakraLower.includes('root') || descLower.includes('root chakra')) {
        if (!inferred.includes('energy:root-chakra')) inferred.push('energy:root-chakra');
      }
      if (chakraLower.includes('solar plexus') || descLower.includes('solar plexus')) {
        if (!inferred.includes('energy:solar-plexus-chakra')) inferred.push('energy:solar-plexus-chakra');
      }

      // 5. Bead sizes from variants or name
      if (nameLower.includes('10mm') || nameLower.includes('10 mm')) {
        if (!inferred.includes('bead:10mm')) inferred.push('bead:10mm');
      }
      if (nameLower.includes('8mm') || nameLower.includes('8 mm') || (nameLower.includes('fluorite') && nameLower.includes('bracelet'))) {
        if (!inferred.includes('bead:8mm')) inferred.push('bead:8mm');
      }
      if (nameLower.includes('6mm') || nameLower.includes('6 mm')) {
        if (!inferred.includes('bead:6mm')) inferred.push('bead:6mm');
      }
      if (nameLower.includes('4mm') || nameLower.includes('4 mm')) {
        if (!inferred.includes('bead:4mm')) inferred.push('bead:4mm');
      }

      variantsList.forEach((v) => {
        const bs = (v.bead_size || v.beadSize || v.variant_name || v.name || '').toLowerCase();
        if (bs.includes('4mm') && !inferred.includes('bead:4mm')) inferred.push('bead:4mm');
        if (bs.includes('6mm') && !inferred.includes('bead:6mm')) inferred.push('bead:6mm');
        if (bs.includes('8mm') && !inferred.includes('bead:8mm')) inferred.push('bead:8mm');
        if (bs.includes('10mm') && !inferred.includes('bead:10mm')) inferred.push('bead:10mm');
        if ((bs.includes('12mm') || bs.includes('14mm')) && !inferred.includes('bead:12mm-plus')) inferred.push('bead:12mm-plus');
      });
      return inferred;
    })(),
    assignedFilters: (() => {
      let list = [];
      if (Array.isArray(raw.assigned_filters)) list = raw.assigned_filters;
      else if (typeof raw.assigned_filters === 'string') {
        try { list = JSON.parse(raw.assigned_filters); } catch (_) { list = [raw.assigned_filters]; }
      } else if (Array.isArray(raw.assignedFilters)) list = raw.assignedFilters;
      else if (Array.isArray(raw.tags)) list = raw.tags;

      const inferred = [...list];
      const catLower = (raw.category || '').toLowerCase();
      const nameLower = (raw.name || raw.title || '').toLowerCase();
      const shortDescLower = (raw.short_description || raw.subtitle || '').toLowerCase();
      const descLower = (raw.description || '').toLowerCase();
      const chakraLower = (raw.chakra || '').toLowerCase();

      if ((catLower.includes('bracelet') || catLower.includes('bands') || nameLower.includes('bracelet') || nameLower.includes('bracelete')) && !nameLower.includes('mala')) {
        if (!inferred.includes('jewellery:bracelets')) inferred.push('jewellery:bracelets');
      }
      if (catLower.includes('mala') || nameLower.includes('mala')) {
        if (!inferred.includes('jewellery:malas')) inferred.push('jewellery:malas');
      }
      if (catLower.includes('raw') || catLower.includes('geode') || nameLower.includes('raw') || nameLower.includes('geode') || nameLower.includes('pyrite')) {
        if (!inferred.includes('specimen:raw-stones')) inferred.push('specimen:raw-stones');
      }
      if (nameLower.includes('amethyst') || nameLower.includes('amethyts')) {
        if (!inferred.includes('crystal:amethyst')) inferred.push('crystal:amethyst');
      }
      if (nameLower.includes('rose quartz')) {
        if (!inferred.includes('crystal:rose-quartz')) inferred.push('crystal:rose-quartz');
      }
      if (nameLower.includes('fluorite')) {
        if (!inferred.includes('crystal:fluorite')) inferred.push('crystal:fluorite');
      }
      if (nameLower.includes('pyrite')) {
        if (!inferred.includes('crystal:pyrite')) inferred.push('crystal:pyrite');
      }
      if (descLower.includes('money') || descLower.includes('wealth') || shortDescLower.includes('wealth') || nameLower.includes('pyrite')) {
        if (!inferred.includes('purpose:money-abundance')) inferred.push('purpose:money-abundance');
      }
      if (nameLower.includes('10mm') || nameLower.includes('10 mm')) {
        if (!inferred.includes('bead:10mm')) inferred.push('bead:10mm');
      }
      if (nameLower.includes('8mm') || nameLower.includes('8 mm') || (nameLower.includes('fluorite') && nameLower.includes('bracelet'))) {
        if (!inferred.includes('bead:8mm')) inferred.push('bead:8mm');
      }
      return inferred;
    })(),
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
      healing_benefits: productPayload.healingBenefits || productPayload.healing_benefits || (Array.isArray(productPayload.vedicBenefits) ? productPayload.vedicBenefits.join('\n') : ''),
      care_instructions: productPayload.careInstructions || productPayload.care_instructions || '',
      authenticity_info: productPayload.authenticityInfo || productPayload.authenticity_info || 'Authentic Natural Crystal & Sacredly Consecrated',
      selling_price: sellingPrice,
      original_price: originalPrice,
      discount_percentage: discountPercent,
      featured: Boolean(productPayload.featured),
      bestseller: Boolean(productPayload.bestseller),
      new_arrival: Boolean(productPayload.newArrival || productPayload.new_arrival),
      premium_collection: Boolean(productPayload.premiumCollection || productPayload.premium_collection),
      limited_edition: Boolean(productPayload.limitedEdition || productPayload.limited_edition),
      active: productPayload.active !== undefined ? Boolean(productPayload.active) : (productPayload.isActive !== undefined ? Boolean(productPayload.isActive) : true),
      hero_image: heroImage,
      updated_at: new Date().toISOString(),
    };

    let savedProduct = null;
    let isCloudSaved = false;

    // 1. Try to upsert into Supabase if not flagged offline
    if (!isSupabaseOfflineState()) {
      try {
        const isExistingUuid = typeof productPayload.id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productPayload.id);
        if (isExistingUuid) {
          productRecord.id = productPayload.id;
        }

        const { data, error: prodErr } = await supabase
          .from('products')
          .upsert(productRecord, { onConflict: isExistingUuid ? 'id' : 'slug' })
          .select()
          .single();

        if (!prodErr && data) {
          savedProduct = data;
          isCloudSaved = true;
          const productId = savedProduct.id;

          // Sync Variants
          if (productPayload.variants && Array.isArray(productPayload.variants) && productPayload.variants.length > 0) {
            await supabase.from('product_variants').delete().eq('product_id', productId).catch(() => {});

            const variantsToInsert = productPayload.variants.map((v, i) => ({
              product_id: productId,
              variant_name: v.name || v.variant_name || 'Standard',
              bead_size: v.beadSize || v.bead_size || '',
              bracelet_size: v.braceletSize || v.bracelet_size || '',
              weight: v.weight || '',
              color_finish: v.colorFinish || v.color_finish || '',
              selling_price: Number(v.price || v.selling_price || sellingPrice),
              original_price: Number(v.originalPrice || v.original_price || originalPrice),
              stock: Number(v.stock || v.stockCount || 20),
              sku: v.sku || `${slug.toUpperCase()}-${i + 1}`,
              available: v.available !== false,
            }));

            await supabase.from('product_variants').insert(variantsToInsert).catch(() => {});
          }

          // Sync Images
          if (images.length > 0) {
            await supabase.from('product_images').delete().eq('product_id', productId).catch(() => {});

            const imagesToInsert = images.map((url, idx) => ({
              product_id: productId,
              image_url: url,
              display_order: idx + 1,
              is_hero: idx === 0,
            }));

            await supabase.from('product_images').insert(imagesToInsert).catch(() => {});
          }
        } else if (prodErr) {
          console.warn('Supabase product save warning:', prodErr.message);
          markSupabaseOffline();
        }
      } catch (cloudErr) {
        console.warn('Supabase network error, saving to local vault:', cloudErr.message);
        markSupabaseOffline();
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
        stock: Number(v.stock || v.stockCount || 20),
        sku: v.sku || `${slug.toUpperCase()}-${idx + 1}`,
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
 * Normalizes an Energy Stone catalog record to full product format
 */
export function getFallbackEnergyStones() {
  // Strictly return empty array. No mock products allowed on customer frontend!
  return [];
}

/**
 * Fetch all products from Supabase with joined variants and images
 */
export async function getSupabaseProducts(onlyActive = false) {
  try {
    if (!isSupabaseOfflineState()) {
      let query = supabase
        .from('products')
        .select('*, product_variants(*), product_images(*)')
        .order('created_at', { ascending: false });

      if (onlyActive) {
        query = query.eq('active', true);
      }

      const { data, error } = await query;
      if (!error && data) {
        return data.map(normalizeProduct);
      }
    }
  } catch (err) {
    markSupabaseOffline();
  }

  // Strictly return empty array if no products found in Supabase or on offline.
  // Never show hardcoded fallback products!
  return [];
}

/**
 * Fetch single product by slug or UUID
 */
export async function getSupabaseProductBySlug(slugOrId) {
  if (!slugOrId) return null;

  try {
    if (!isSupabaseOfflineState()) {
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
      if (!error && data) {
        return normalizeProduct(data);
      }
    }
  } catch (err) {
    markSupabaseOffline();
  }

  return null;
}

/**
 * Delete product from Supabase
 */
export async function deleteProductFromSupabase(productId) {
  try {
    if (!productId) throw new Error('Product ID is required.');
    const { error } = await supabase.from('products').delete().eq('id', productId);
    if (error) throw error;
    return { success: true, error: null };
  } catch (err) {
    console.error('Delete product error:', err);
    return { success: false, error: err.message || err };
  }
}

/**
 * Toggle product active status in Supabase
 */
export async function toggleProductStatusInSupabase(productId, active) {
  try {
    const { data, error } = await supabase
      .from('products')
      .update({ active, updated_at: new Date().toISOString() })
      .eq('id', productId)
      .select()
      .single();

    if (error) throw error;
    return { success: true, product: normalizeProduct(data), error: null };
  } catch (err) {
    return { success: false, product: null, error: err.message };
  }
}

export const updateProductAvailabilityInSupabase = toggleProductStatusInSupabase;

/**
 * Persist customer profile directly to Supabase
 */
export async function saveCustomerToSupabase(customer) {
  try {
    const payload = {
      full_name: customer.fullName || customer.name || 'Valued Collector',
      email: customer.email?.toLowerCase().trim(),
      phone: customer.phone || '',
      shipping_address: customer.shippingAddress || customer.address || {},
      total_orders: customer.totalOrders || 1,
      total_spent: customer.totalSpent || 0,
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('customers')
      .upsert(payload, { onConflict: 'email' })
      .select();

    if (error) {
      console.warn('Supabase customer save notice:', error.message);
      return null;
    }
    return data;
  } catch (err) {
    console.warn('Supabase customer error:', err.message);
    return null;
  }
}

/**
 * Persist order details and line items directly to Supabase & localStorage
 */
export async function saveOrderToSupabase(order) {
  try {
    let orderNumber = order.orderId || order._id || order.orderNumber;
    if (!orderNumber || !orderNumber.startsWith('SC5-')) {
      orderNumber = await generateNextOrderNumber(supabase);
    }
    const buyerEmail = order.buyerEmail?.toLowerCase().trim() || '';
    const buyerName = order.buyerName || order.shippingAddress?.fullName || 'Collector';
    const totalAmount = Number(order.total || order.total_amount || 0);
    const nowIso = new Date().toISOString();

    const payload = {
      order_number: orderNumber,
      user_id: order.userId || order.user_id || null,
      buyer_name: buyerName,
      buyer_email: buyerEmail,
      buyer_phone: order.buyerPhone || order.shippingAddress?.phone || '',
      shipping_address: {
        ...(typeof order.shippingAddress === 'object' ? order.shippingAddress : { address_text: order.shippingAddress || '' }),
        _tracking: {
          current_stage: 'order_confirmed',
          order_status: 'confirmed',
          payment_status: 'verified',
          last_updated: nowIso,
        },
      },
      items: order.items || [],
      subtotal: Number(order.subtotal || 0),
      shipping_fee: Number(order.shippingFee || 0),
      shipping_charge: Number(order.shippingFee || 0),
      total: totalAmount,
      total_amount: totalAmount,
      currency: order.currency || 'INR',
      razorpay_order_id: order.razorpayOrderId || '',
      razorpay_payment_id: order.razorpayPaymentId || '',
      payment_method: order.payment_method || 'razorpay',
      payment_status: order.payment_status || 'verified',
      status: order.status || 'confirmed',
      order_status: order.order_status || 'confirmed',
      current_stage: 'order_confirmed',
      confirmed_at: nowIso,
      created_at: nowIso,
      updated_at: nowIso,
    };

    // 1. Insert into Supabase 'orders' table (with fallback for schema versions)
    let orderResult = null;
    try {
      const { data, error } = await supabase
        .from('orders')
        .insert([payload])
        .select()
        .single();

      if (error) {
        // Core columns fallback
        const safePayload = {
          order_number: payload.order_number,
          buyer_name: payload.buyer_name,
          buyer_email: payload.buyer_email,
          buyer_phone: payload.buyer_phone,
          shipping_address: payload.shipping_address,
          items: payload.items,
          subtotal: payload.subtotal,
          shipping_fee: payload.shipping_fee,
          total: payload.total,
          total_amount: payload.total_amount,
          currency: payload.currency,
          razorpay_order_id: payload.razorpay_order_id,
          razorpay_payment_id: payload.razorpay_payment_id,
          status: payload.status,
          created_at: payload.created_at,
          updated_at: payload.updated_at,
        };
        const fallbackRes = await supabase.from('orders').insert([safePayload]).select().single();
        orderResult = fallbackRes.data;
      } else {
        orderResult = data;
      }
    } catch (_) {}

    const createdOrderId = orderResult?.id || payload.order_number;

    // 1b. Initialize 6-Stage Tracking Events in order_tracking_events
    try {
      const initialMilestones = [
        {
          order_id: createdOrderId,
          milestone_key: 'order_confirmed',
          stage_number: 1,
          title: 'Order Confirmed & Payment Verified',
          description: 'Your order has been placed securely on Sumuk Crystalz5 Sanctum. Your order is confirmed, and our sanctuary team will prepare your crystal selection.',
          location: 'Pune Sanctuary',
          status: 'completed',
          completed_at: nowIso,
        },
        {
          order_id: createdOrderId,
          milestone_key: 'vedic_cleansing',
          stage_number: 2,
          title: 'Vedic Sound Cleansing & 432Hz Attunement',
          description: 'Your crystal selection is being personally inspected, vibrationally cleansed with traditional sound vibrations, and prepared by Soumyaa Naveen.',
          location: 'Sanctuary Studio, Sus Gaon',
          status: 'pending',
        },
        {
          order_id: createdOrderId,
          milestone_key: 'vault_packaging',
          stage_number: 3,
          title: 'Insured Secure Packaging & Dispatch',
          description: 'Your specimen is carefully padded with protective packaging and sealed with its authentication label before dispatch.',
          status: 'pending',
        },
        {
          order_id: createdOrderId,
          milestone_key: 'in_transit',
          stage_number: 4,
          title: 'In Transit — En Route to Patron Sanctuary Hub',
          description: "Your package is on its way through the assigned delivery partner's courier network.",
          status: 'pending',
        },
        {
          order_id: createdOrderId,
          milestone_key: 'out_for_delivery',
          stage_number: 5,
          title: 'Out for Delivery',
          description: 'Your crystal selection is on its final journey to your doorstep. The delivery partner may contact you before arrival.',
          status: 'pending',
        },
        {
          order_id: createdOrderId,
          milestone_key: 'delivered',
          stage_number: 6,
          title: 'Delivered to Patron Sanctuary',
          description: 'Your Sumuk Crystalz5 selection has been delivered. We recommend recording a continuous 360-degree unboxing video when opening your package for documentation in case of transit damage.',
          status: 'pending',
        },
      ];

      await supabase.from('order_tracking_events').upsert(initialMilestones, {
        onConflict: 'order_id,milestone_key',
      });
    } catch (milestoneErr) {
      console.warn('Notice saving order_tracking_events:', milestoneErr.message);
    }

    // 2. Insert line items into 'order_items' table if items array exists
    if (order.items && Array.isArray(order.items) && order.items.length > 0 && orderResult?.id) {
      const lineItemsPayload = order.items.map((it) => ({
        order_id: orderResult.id,
        product_id: it.productId || it.product_id || it.id || null,
        product_name: it.name || it.product_name || 'Sacred Crystal Specimen',
        product_image: it.image || it.images?.[0] || it.product_image || '',
        price: Number(it.price || it.unitPrice || 0),
        quantity: Number(it.quantity || 1),
        is_reviewed: false,
      }));

      await supabase.from('order_items').insert(lineItemsPayload).select();
    }

    // 3. Always save in localStorage for instant seamless client-side reflection
    if (typeof window !== 'undefined') {
      try {
        const localRecord = {
          ...payload,
          id: createdOrderId,
          _id: createdOrderId,
          items: order.items,
        };
        const existingRaw = localStorage.getItem('sumuk_recent_orders');
        const existingList = existingRaw ? JSON.parse(existingRaw) : [];
        const updatedList = [localRecord, ...existingList.filter(o => (o.id !== createdOrderId && o._id !== createdOrderId && o.order_number !== orderNumber))];
        localStorage.setItem('sumuk_recent_orders', JSON.stringify(updatedList));
      } catch (storageErr) {
        console.warn('LocalStorage save notice:', storageErr);
      }
    }

    return orderResult || payload;
  } catch (err) {
    console.warn('Supabase order error:', err.message);
    return null;
  }
}

/**
 * Normalizes an order from Supabase or fallback tracking payload
 */
export function normalizeOrder(raw) {
  if (!raw) return raw;
  const tracking = raw.shipping_address?._tracking || {};
  return {
    ...raw,
    current_stage: raw.current_stage || tracking.current_stage || raw.status || 'order_placed',
    order_status: raw.order_status || tracking.order_status || raw.status || 'Confirmed',
    payment_status: raw.payment_status || tracking.payment_status || 'Paid',
    delivery_partner_id: raw.delivery_partner_id || tracking.delivery_partner_id || null,
    delivery_partner_name: raw.delivery_partner_name || tracking.delivery_partner_name || raw.carrier || null,
    tracking_url: raw.tracking_url || tracking.tracking_url || null,
    estimated_delivery_at: raw.estimated_delivery_at || tracking.estimated_delivery_at || null,
    estimated_delivery_text: raw.estimated_delivery_text || tracking.estimated_delivery_text || null,
    carrier: raw.carrier || tracking.delivery_partner_name || null,
    tracking_number: raw.tracking_number || tracking.tracking_number || null,
    items: raw.items || raw.order_items || [],
  };
}

/**
 * Query orders from Supabase with joined order items
 */
export async function getSupabaseOrders() {
  try {
    let orders = [];
    const { data, error } = await supabase
      .from('orders')
      .select(`
        *,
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
      .order('created_at', { ascending: false });

    if (error) {
      // Fallback query without join
      const { data: rawOrders } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });
      orders = rawOrders || [];
    } else {
      orders = data || [];
    }
    return orders.map(normalizeOrder);
  } catch (err) {
    console.warn('Supabase fetch orders notice:', err.message);
    return [];
  }
}

/**
 * Query orders for a specific user (by user ID or email)
 */
export async function getSupabaseOrdersByUser(userId, email) {
  try {
    let query = supabase
      .from('orders')
      .select(`
        *,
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
      .order('created_at', { ascending: false });

    if (userId) {
      query = query.eq('user_id', userId);
    } else if (email) {
      query = query.eq('buyer_email', email.toLowerCase().trim());
    } else {
      return [];
    }

    let { data, error } = await query;
    if (error) {
      // Fallback query without relation join
      let fallbackQuery = supabase.from('orders').select('*').order('created_at', { ascending: false });
      if (userId) {
        fallbackQuery = fallbackQuery.eq('user_id', userId);
      } else {
        fallbackQuery = fallbackQuery.eq('buyer_email', email.toLowerCase().trim());
      }
      const fallbackRes = await fallbackQuery;
      data = fallbackRes.data || [];
    }
    return (data || []).map(normalizeOrder);
  } catch (err) {
    console.warn('Supabase fetch user orders notice:', err.message);
    return [];
  }
}

/**
 * Update order status (e.g. Cancelled, Shipped, Delivered) in Supabase
 */
export async function updateOrderStatusInSupabase(orderId, status, details = {}) {
  try {
    const updates = {
      status,
      updated_at: new Date().toISOString(),
      ...details,
    };

    const { data, error } = await supabase
      .from('orders')
      .update(updates)
      .eq('id', orderId)
      .select();

    if (error) throw error;
    return { data, error: null };
  } catch (err) {
    console.error('Update order status error:', err);
    return { data: null, error: err.message };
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
  if (!isSupabaseOfflineState()) {
    try {
      const { data, error } = await supabase
        .from('site_announcements')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!error && data) {
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('sumuk_site_announcement', JSON.stringify(data));
          } catch (_) {}
        }
        return data;
      }
    } catch (err) {
      markSupabaseOffline();
    }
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
 * OCCASION & FESTIVAL SALE BANNER MANAGEMENT
 * ==========================================
 */

export const DEFAULT_OCCASION_BANNER = {
  id: 'occasion_sale_banner',
  occasion_name: 'Diwali',
  title: 'BIG SPIRITUAL DIWALI',
  subtitle: 'SALE STARTS 28TH OCT',
  discount_badge: 'FESTIVE SALE',
  link_url: '/shop?sale=diwali',
  image_url: '/images/diwali-sale-banner.jpg',
  gradient_theme: 'diwali',
  is_active: true,
  updated_at: new Date().toISOString(),
};

/**
 * Fetch dynamic occasion sale banner
 */
export async function getSupabaseOccasionBanner() {
  if (!isSupabaseOfflineState()) {
    try {
      const { data, error } = await supabase
        .from('site_announcements')
        .select('*')
        .eq('id', 'occasion_sale_banner')
        .maybeSingle();

      if (!error && data && data.message) {
        try {
          const parsed = JSON.parse(data.message);
          if (parsed && typeof parsed === 'object') {
            if (typeof window !== 'undefined') {
              localStorage.setItem('sumuk_occasion_banner', JSON.stringify(parsed));
            }
            return parsed;
          }
        } catch (_) {}
      }
    } catch (err) {
      // ignore
    }
  }

  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem('sumuk_occasion_banner');
      if (cached) return JSON.parse(cached);
    } catch (_) {}
  }

  return DEFAULT_OCCASION_BANNER;
}

/**
 * Save/update dynamic occasion sale banner
 */
export async function updateSupabaseOccasionBanner(bannerPayload) {
  const merged = {
    ...DEFAULT_OCCASION_BANNER,
    ...bannerPayload,
    updated_at: new Date().toISOString(),
  };

  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem('sumuk_occasion_banner', JSON.stringify(merged));
      window.dispatchEvent(new CustomEvent('sumuk_occasion_banner_updated', { detail: merged }));
    }

    if (!isSupabaseOfflineState()) {
      await supabase
        .from('site_announcements')
        .upsert({
          id: 'occasion_sale_banner',
          message: JSON.stringify(merged),
          is_active: Boolean(merged.is_active),
          updated_at: merged.updated_at,
        }, { onConflict: 'id' })
        .catch(() => {});
    }

    return { success: true, banner: merged };
  } catch (err) {
    console.warn('Update banner warning:', err);
    return { success: true, banner: merged };
  }
}

/**
 * ==========================================
 * SERVICE AVAILABILITY MANAGEMENT
 * ==========================================
 */

import { CANONICAL_SERVICES_DEFAULT, normalizeService, SERVICE_CATEGORIES } from '../data/servicesData';
export { CANONICAL_SERVICES_DEFAULT, normalizeService, SERVICE_CATEGORIES };

/**
 * ==========================================
 * SERVICE AVAILABILITY & MODALITIES MANAGEMENT
 * ==========================================
 */

/**
 * Fetch all service availability statuses and full rich descriptions
 */
export async function getSupabaseServices() {
  // 1. Fetch live active services from Supabase
  try {
    const { data, error } = await supabase
      .from('services')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      const activeRows = data.filter(
        (s) => s.is_active !== false && s.status !== 'currently unavailable'
      );
      const normalizedList = activeRows.map(normalizeService);

      if (typeof window !== 'undefined') {
        try {
          const map = {};
          normalizedList.forEach((s) => { map[s.id] = s.status || 'available'; });
          localStorage.setItem('sumuk_services_status_map', JSON.stringify(map));
          localStorage.setItem('sumuk_custom_services_list', JSON.stringify(normalizedList));
        } catch (_) {}
      }
      return normalizedList;
    }
  } catch (err) {
    // Gracefully fallback
  }

  // 2. Check localStorage custom services list
  if (typeof window !== 'undefined') {
    try {
      const cachedCustom = localStorage.getItem('sumuk_custom_services_list');
      if (cachedCustom) {
        const parsed = JSON.parse(cachedCustom);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(normalizeService);
        }
      }

      // Check status map fallback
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

  // 3. Fallback to canonical 9 modalities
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

        const cachedCustom = localStorage.getItem('sumuk_custom_services_list');
        if (cachedCustom) {
          const list = JSON.parse(cachedCustom);
          const idx = list.findIndex((s) => s.id === serviceId);
          if (idx >= 0) {
            list[idx].status = validStatus;
            localStorage.setItem('sumuk_custom_services_list', JSON.stringify(list));
          }
        }
      } catch (_) {}
    }

    return { success: true, serviceId, status: validStatus, error: null };
  } catch (err) {
    if (typeof window !== 'undefined') {
      try {
        const cachedRaw = localStorage.getItem('sumuk_services_status_map');
        const cachedMap = cachedRaw ? JSON.parse(cachedRaw) : {};
        cachedMap[serviceId] = validStatus;
        localStorage.setItem('sumuk_services_status_map', JSON.stringify(cachedMap));

        const cachedCustom = localStorage.getItem('sumuk_custom_services_list');
        if (cachedCustom) {
          const list = JSON.parse(cachedCustom);
          const idx = list.findIndex((s) => s.id === serviceId);
          if (idx >= 0) {
            list[idx].status = validStatus;
            localStorage.setItem('sumuk_custom_services_list', JSON.stringify(list));
          }
        }
      } catch (_) {}
    }
    return { success: true, serviceId, status: validStatus, error: null };
  }
}

/**
 * Save complete service object (Broad description, pricing, tiers, keywords, requirements)
 */
export async function saveServiceToSupabase(serviceData) {
  const normalized = normalizeService(serviceData);
  if (!normalized || !normalized.id) {
    return { success: false, error: 'Service ID is required' };
  }

  // 1. Cache locally immediately
  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem('sumuk_custom_services_list');
      let list = cached ? JSON.parse(cached) : [...CANONICAL_SERVICES_DEFAULT];
      const idx = list.findIndex((s) => s.id === normalized.id);
      if (idx >= 0) {
        list[idx] = normalized;
      } else {
        list.push(normalized);
      }
      localStorage.setItem('sumuk_custom_services_list', JSON.stringify(list));

      const statusMapRaw = localStorage.getItem('sumuk_services_status_map');
      const statusMap = statusMapRaw ? JSON.parse(statusMapRaw) : {};
      statusMap[normalized.id] = normalized.status || 'available';
      localStorage.setItem('sumuk_services_status_map', JSON.stringify(statusMap));
    } catch (_) {}
  }

  // 2. Persist to Supabase
  try {
    const payload = {
      id: normalized.id,
      name: normalized.name || normalized.title,
      title: normalized.title || normalized.name,
      short_title: normalized.shortTitle || normalized.name,
      category: normalized.category || 'readings',
      price: Number(normalized.price || 0),
      status: normalized.status || 'available',
      duration: normalized.duration || '',
      format: normalized.format || '',
      tagline: normalized.tagline || '',
      description: normalized.description || '',
      benefits: {
        badge: normalized.badge,
        priceDisplay: normalized.priceDisplay,
        broadDescription: normalized.broadDescription,
        keywords: normalized.keywords,
        pricingTiers: normalized.pricingTiers,
        whatWeAnalyse: normalized.whatWeAnalyse,
        howItWorks: normalized.howItWorks,
        detailsRequired: normalized.detailsRequired,
        importantNote: normalized.importantNote,
      },
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('services')
      .upsert(payload, { onConflict: 'id' })
      .select();

    if (error) {
      console.warn('Supabase service upsert error:', error.message);
    }
    return { success: true, service: normalized, error: null };
  } catch (err) {
    console.warn('Supabase service upsert exception:', err.message);
    return { success: true, service: normalized, error: null };
  }
}

/**
 * Reset all services to default canonical seed data
 */
export async function resetServicesToDefault() {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem('sumuk_custom_services_list');
      localStorage.removeItem('sumuk_services_status_map');
    } catch (_) {}
  }
  return CANONICAL_SERVICES_DEFAULT;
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
  shipping_enabled: true,
  shipping_fee: 80,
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
  if (!isSupabaseOfflineState()) {
    try {
      const [{ data: storeData }, { data: deliveryData }] = await Promise.all([
        supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('delivery_settings').select('*').order('updated_at', { ascending: false }).limit(1).maybeSingle(),
      ]);

      let merged = { ...DEFAULT_DELIVERY_SETTINGS };
      if (deliveryData) merged = { ...merged, ...deliveryData };
      if (storeData) {
        merged = {
          ...merged,
          delivery_charges_enabled: Boolean(storeData.delivery_charges_enabled),
          delivery_charge_amount: Number(storeData.delivery_charge_amount ?? 80),
          free_delivery_threshold: Number(storeData.free_delivery_threshold ?? 5000),
          free_threshold_enabled: Boolean(storeData.free_threshold_enabled),
          cod_enabled: Boolean(storeData.cod_enabled),
          shipping_enabled: Boolean(storeData.delivery_charges_enabled),
          shipping_fee: Number(storeData.delivery_charge_amount ?? 80),
          free_shipping_threshold: Number(storeData.free_delivery_threshold ?? 5000),
          is_free_shipping_enabled: Boolean(storeData.free_threshold_enabled),
        };
      }

      if (storeData || deliveryData) {
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('sumuk_delivery_settings', JSON.stringify(merged));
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
      const cached = localStorage.getItem('sumuk_delivery_settings');
      if (cached) return { ...DEFAULT_DELIVERY_SETTINGS, ...JSON.parse(cached) };
    } catch (_) {}
  }

  return DEFAULT_DELIVERY_SETTINGS;
}

/**
 * Update delivery configuration in Supabase
 */
export async function updateSupabaseDeliverySettings(payload) {
  const record = {
    id: 'global',
    origin_city: payload.origin_city || 'Pune',
    origin_state: payload.origin_state || 'Maharashtra',
    origin_lat: Number(payload.origin_lat || 18.5204),
    origin_lng: Number(payload.origin_lng || 73.8567),
    tier_1_max_km: Number(payload.tier_1_max_km || 50),
    tier_1_fee: Number(payload.tier_1_fee || 50),
    tier_2_max_km: Number(payload.tier_2_max_km || 150),
    tier_2_fee: Number(payload.tier_2_fee || 100),
    interstate_fee: Number(payload.interstate_fee || 150),
    free_shipping_threshold: Number(payload.free_shipping_threshold || 5000),
    is_free_shipping_enabled: Boolean(payload.is_free_shipping_enabled),
    updated_at: new Date().toISOString(),
  };

  try {
    const { data, error } = await supabase
      .from('delivery_settings')
      .upsert(record, { onConflict: 'id' })
      .select()
      .single();

    if (error) throw error;

    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('sumuk_delivery_settings', JSON.stringify(data || record));
      } catch (_) {}
    }

    return { success: true, settings: data || record, error: null };
  } catch (err) {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('sumuk_delivery_settings', JSON.stringify(record));
      } catch (_) {}
    }
    return { success: true, settings: record, error: null };
  }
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
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('sumuk_store_filters', JSON.stringify(data));
          } catch (_) {}
        }
        return data;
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
        await supabase
          .from('store_filters')
          .upsert(item, { onConflict: 'id' })
          .catch(() => {});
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
 * SUMUK CRYSTALZ 5 — LIVE ORDER TRACKING (6 STAGES) & REALTIME SUBSCRIPTION
 * ============================================================================
 */
export const STAGE_CONFIGS = [
  {
    key: 'order_confirmed',
    stageNumber: 1,
    title: 'Order Confirmed & Payment Verified',
    description: 'Your order has been placed securely on Sumuk Crystalz5 Sanctum. Your order is confirmed, and our sanctuary team will prepare your crystal selection.',
    location: 'Pune Sanctuary',
  },
  {
    key: 'vedic_cleansing',
    stageNumber: 2,
    title: 'Vedic Sound Cleansing & 432Hz Attunement',
    description: 'Your crystal selection is being personally inspected, vibrationally cleansed with traditional sound vibrations, and prepared by Soumyaa Naveen.',
    location: 'Sanctuary Studio, Sus Gaon',
  },
  {
    key: 'vault_packaging',
    stageNumber: 3,
    title: 'Insured Secure Packaging & Dispatch',
    description: 'Your specimen is carefully padded with protective packaging and sealed with its authentication label before dispatch.',
    location: 'Pune Facility',
  },
  {
    key: 'in_transit',
    stageNumber: 4,
    title: 'In Transit — En Route to Patron Sanctuary Hub',
    description: "Your package is on its way through the assigned delivery partner's courier network.",
    location: 'National Transit Network',
  },
  {
    key: 'out_for_delivery',
    stageNumber: 5,
    title: 'Out for Delivery',
    description: 'Your crystal selection is on its final journey to your doorstep. The delivery partner may contact you before arrival.',
    location: 'Local Delivery Hub',
  },
  {
    key: 'delivered',
    stageNumber: 6,
    title: 'Delivered to Patron Sanctuary',
    description: 'Your Sumuk Crystalz5 selection has been delivered. We recommend recording a continuous 360-degree unboxing video when opening your package for documentation in case of transit damage.',
    location: 'Patron Doorstep',
  },
];

export async function getSupabaseOrderTracking(orderId) {
  if (!orderId) return [];

  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(orderId);

  if (isUuid && !isSupabaseOfflineState()) {
    try {
      const { data, error } = await supabase
        .from('order_tracking_events')
        .select('*')
        .eq('order_id', orderId)
        .order('stage_number', { ascending: true });

      if (!error && Array.isArray(data) && data.length > 0) {
        return data;
      }
    } catch (err) {
      console.warn('Notice querying order_tracking_events:', err.message);
    }
  }

  // Resilient fallback based on STAGE_CONFIGS
  return STAGE_CONFIGS.map((cfg) => ({
    order_id: orderId,
    milestone_key: cfg.key,
    stage_number: cfg.stageNumber,
    title: cfg.title,
    description: cfg.description,
    location: cfg.location,
    status: cfg.key === 'order_confirmed' ? 'completed' : 'pending',
    completed_at: cfg.key === 'order_confirmed' ? new Date().toISOString() : null,
    admin_remarks: '',
  }));
}

/**
 * Subscribes to Supabase Realtime changes for live tracking updates
 */
export function subscribeToOrderTracking(orderId, onUpdate) {
  if (!supabase || !orderId || typeof window === 'undefined') {
    return () => {};
  }

  try {
    const channel = supabase
      .channel(`order-tracking-${orderId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'order_tracking_events',
          filter: `order_id=eq.${orderId}`,
        },
        (payload) => {
          if (onUpdate) onUpdate(payload);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          if (onUpdate) onUpdate(payload);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  } catch (err) {
    console.warn('Realtime subscription notice:', err.message);
    return () => {};
  }
}

export const DEFAULT_SHIPPING_SETTINGS = {
  id: 'global',
  shipping_enabled: true,
  shipping_fee: 80,
  free_shipping_threshold: 50000,
  is_free_shipping_enabled: false,
  origin_city: 'Pune',
  origin_state: 'Maharashtra',
};

export async function getSupabaseShippingSettings() {
  try {
    const { data, error } = await supabase
      .from('shipping_settings')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!error && data) {
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem('sumuk_shipping_settings', JSON.stringify(data));
        } catch (_) {}
      }
      return { ...DEFAULT_SHIPPING_SETTINGS, ...data };
    }
  } catch (err) {
    try {
      const { data: dData } = await supabase
        .from('delivery_settings')
        .select('*')
        .limit(1)
        .maybeSingle();
      if (dData) {
        return {
          ...DEFAULT_SHIPPING_SETTINGS,
          shipping_enabled: dData.shipping_enabled !== undefined ? dData.shipping_enabled : true,
          shipping_fee: dData.shipping_fee !== undefined ? dData.shipping_fee : (dData.tier_1_fee || 80),
        };
      }
    } catch (_) {}
  }

  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem('sumuk_shipping_settings');
      if (cached) return { ...DEFAULT_SHIPPING_SETTINGS, ...JSON.parse(cached) };
    } catch (_) {}
  }

  return DEFAULT_SHIPPING_SETTINGS;
}

/**
 * =========================================================================
 * DYNAMIC STOREFRONT CONTROLS: BANNERS, TESTIMONIALS & BRAND STORY
 * =========================================================================
 */

export async function getSupabaseEventBanners() {
  try {
    const { data, error } = await supabase
      .from('event_banners')
      .select('*')
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      return data;
    }
  } catch (_) {}
  return [];
}

export async function getSupabaseTestimonials() {
  try {
    const { data, error } = await supabase
      .from('testimonials')
      .select('*')
      .eq('is_visible', true)
      .order('created_at', { ascending: false });

    if (!error && Array.isArray(data)) {
      return data;
    }
  } catch (_) {}
  return [];
}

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

export async function getSupabaseBrandStory() {
  try {
    const { data, error } = await supabase
      .from('brand_story')
      .select('*')
      .eq('id', 1)
      .maybeSingle();

    if (!error && data) {
      return { ...DEFAULT_BRAND_STORY, ...data };
    }
  } catch (_) {}
  return DEFAULT_BRAND_STORY;
}

