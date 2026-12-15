import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://cmsiounkoqpwjccczebk.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_ylcqcDVWnCBJ9EhGPeEMKQ_P7-nnoVP';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        persistSession: true,
        autoRefreshToken: true,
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
 * Normalizes a raw Supabase product record into a unified object
 */
export function normalizeProduct(raw) {
    if (!raw) return null;

    // Extract images from joined table or hero_image
    const joinedImages = (raw.product_images || [])
        .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
        .map((img) => img.image_url)
        .filter(Boolean);

    const imagesList = joinedImages.length > 0 ?
        joinedImages :
        (raw.hero_image ? [raw.hero_image] : ['https://images.unsplash.com/photo-1567696911980-2eed69a46042?auto=format&fit=crop&w=1000&q=80']);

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
        stock: Number(v.stock || 0),
        sku: v.sku || '',
        available: v.available !== false,
    }));

    const sellingPrice = Number(raw.selling_price || raw.price || raw.base_price || 0);
    const originalPrice = Number(raw.original_price || raw.originalPrice || (sellingPrice * 1.5));
    const discountPercent = originalPrice > sellingPrice ?
        Math.round(((originalPrice - sellingPrice) / originalPrice) * 100) :
        Number(raw.discount_percentage || 0);

    return {
        ...raw,
        id: raw.id,
        slug: raw.slug || (raw.name ? raw.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') : `specimen-${raw.id}`),
        name: raw.name || raw.title || 'Sacred Crystal Specimen',
        title: raw.name || raw.title || 'Sacred Crystal Specimen',
        subtitle: raw.short_description || raw.subtitle || '',
        shortDescription: raw.short_description || raw.subtitle || '',
        short_description: raw.short_description || raw.subtitle || '',
        description: raw.description || '',
        category: raw.category || 'Energy Bands',
        collection: raw.collection || 'Masterworks Collection',
        crystalType: raw.crystal_type || 'Pyrite',
        crystal_type: raw.crystal_type || 'Pyrite',
        zodiac: raw.zodiac || '',
        chakra: raw.chakra || 'Crown & Third Eye',
        healingBenefits: raw.healing_benefits || '',
        healing_benefits: raw.healing_benefits || '',
        careInstructions: raw.care_instructions || '',
        care_instructions: raw.care_instructions || '',
        authenticityInfo: raw.authenticity_info || '100% Certified Authentic Natural Crystal & Sacredly Consecrated',
        authenticity_info: raw.authenticity_info || '100% Certified Authentic Natural Crystal & Sacredly Consecrated',
        price: sellingPrice,
        sellingPrice,
        selling_price: sellingPrice,
        originalPrice,
        original_price: originalPrice,
        discountPercent,
        discount_percentage: discountPercent,
        badge: raw.bestseller ? 'BESTSELLER' : (raw.new_arrival ? 'NEW' : (raw.limited_edition ? 'LIMITED' : 'MASTERWORK')),
        badgeColor: raw.bestseller ? 'bg-[#B8860B] text-white' : 'bg-purple-900 text-white',
        rating: 5.0,
        reviewsCount: 108,
        active: raw.active !== false,
        isActive: raw.active !== false,
        inStock: raw.active !== false,
        heroImage: imagesList[0],
        hero_image: imagesList[0],
        image: imagesList[0],
        images: imagesList,
        variants: variantsList,
        product_variants: variantsList,
        product_images: imagesList.map((url, idx) => ({ image_url: url, display_order: idx + 1 })),
        stockCount: variantsList.length > 0 ? variantsList.reduce((sum, v) => sum + (v.stock || 0), 0) : 50,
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
        const discountPercent = originalPrice > sellingPrice ?
            Math.round(((originalPrice - sellingPrice) / originalPrice) * 100) :
            Number(productPayload.discountPercent || productPayload.discount_percentage || 0);

        const images = Array.isArray(productPayload.images) && productPayload.images.length > 0 ?
            productPayload.images :
            (productPayload.hero_image || productPayload.heroImage || productPayload.image ? [productPayload.hero_image || productPayload.heroImage || productPayload.image] : []);

        const heroImage = images[0] || productPayload.hero_image || productPayload.heroImage || productPayload.image || '';

        const productRecord = {
            name,
            slug,
            category: productPayload.category || 'Energy Bands',
            collection: productPayload.collection || 'Masterworks Collection',
            crystal_type: productPayload.crystalType || productPayload.crystal_type || 'Pyrite',
            zodiac: productPayload.zodiac || '',
            chakra: productPayload.chakra || 'Crown & Third Eye',
            short_description: productPayload.shortDescription || productPayload.short_description || productPayload.subtitle || '',
            description: productPayload.description || '',
            healing_benefits: productPayload.healingBenefits || productPayload.healing_benefits || (Array.isArray(productPayload.vedicBenefits) ? productPayload.vedicBenefits.join('\n') : ''),
            care_instructions: productPayload.careInstructions || productPayload.care_instructions || '',
            authenticity_info: productPayload.authenticityInfo || productPayload.authenticity_info || '100% Certified Authentic Natural Crystal & Sacredly Consecrated',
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

        // 1. Try to persist into Supabase with intelligent schema adaptation
        if (!isSupabaseOfflineState()) {
            try {
                const isExistingUuid = typeof productPayload.id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productPayload.id);
                if (isExistingUuid) {
                    productRecord.id = productPayload.id;
                }

                // Check if specimen already exists by UUID or Slug (never call .catch() directly on Supabase builder)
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
                let saveRes = null;
                const attemptSave = async() => {
                    if (existingId) {
                        return await supabase.from('products').update(productRecord).eq('id', existingId).select().maybeSingle();
                    }
                    return await supabase.from('products').insert([productRecord]).select().maybeSingle();
                };

                saveRes = await attemptSave();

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

                    // Sync Variants
                    if (productPayload.variants && Array.isArray(productPayload.variants) && productPayload.variants.length > 0) {
                        await supabase.from('product_variants').delete().eq('product_id', productId);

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

                        await supabase.from('product_variants').insert(variantsToInsert);
                    }

                    // Sync Images
                    if (images.length > 0) {
                        await supabase.from('product_images').delete().eq('product_id', productId);

                        const imagesToInsert = images.map((url, idx) => ({
                            product_id: productId,
                            image_url: url,
                            display_order: idx + 1,
                            is_hero: idx === 0,
                        }));

                        await supabase.from('product_images').insert(imagesToInsert);
                    }
                } else if (prodErr) {
                    console.warn('Supabase product sync notice (saved to local sanctuary):', prodErr.message);
                }
            } catch (cloudErr) {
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

import { ENERGY_STONES_CATALOG } from '../data/energyStones';

/**
 * Normalizes an Energy Stone catalog record to full product format
 */
export function getFallbackEnergyStones() {
    return ENERGY_STONES_CATALOG.map((raw) => {
        const filters = [];
        if (raw.purpose === 'wealth') {
            filters.push('purpose:money-abundance', 'purpose:career-business', 'energy:chakra-solar-plexus');
        } else if (raw.purpose === 'love') {
            filters.push('purpose:love-relationships', 'purpose:healing-wellness', 'energy:chakra-heart');
        } else if (raw.purpose === 'protection') {
            filters.push('purpose:protection', 'energy:aura-energy', 'energy:chakra-root');
        } else if (raw.purpose === 'peace') {
            filters.push('purpose:peace-relaxation', 'purpose:spiritual-growth', 'energy:chakra-crown');
        } else if (raw.purpose === 'career') {
            filters.push('purpose:focus-studies', 'purpose:career-business', 'energy:chakra-third-eye');
        }

        if (raw.id.includes('mala') || raw.beadType === 'Rudraksha') {
            filters.push('jewellery:malas');
        } else if (raw.id.includes('plate') || raw.id.includes('cluster') || raw.id.includes('geode')) {
            filters.push('specimen:clusters-geodes', 'home_space:altar-pooja');
        } else {
            filters.push('jewellery:bracelets');
        }

        if (raw.beadSize) {
            if (raw.beadSize.includes('8mm')) filters.push('bead_size:8mm');
            if (raw.beadSize.includes('6mm')) filters.push('bead_size:6mm');
            if (raw.beadSize.includes('10mm')) filters.push('bead_size:10mm');
        }

        const imagesList = Array.isArray(raw.images) && raw.images.length > 0 ?
            raw.images : ['/images/products/pyrite.jpg'];

        const sellingPrice = Number(raw.price || 699);
        const originalPrice = Number(raw.originalPrice || Math.round(sellingPrice * 1.5));
        const discountPercent = Number(raw.discountPercent || Math.round(((originalPrice - sellingPrice) / originalPrice) * 100));

        return {
            ...raw,
            id: raw.id,
            slug: raw.slug || raw.id,
            name: raw.name,
            title: raw.name,
            subtitle: raw.subtitle || raw.shortDescription,
            shortDescription: raw.shortDescription || raw.subtitle,
            short_description: raw.shortDescription || raw.subtitle,
            description: raw.description,
            category: raw.category || (raw.id.includes('plate') || raw.id.includes('cluster') ? 'Collector Geodes' : 'Energy Bands'),
            collection: raw.collection || 'Masterworks Collection',
            crystalType: raw.beadType || 'Pyrite',
            crystal_type: raw.beadType || 'Pyrite',
            chakra: Array.isArray(raw.chakra) ? raw.chakra.join(', ') : (raw.chakra || 'Crown & Solar Plexus'),
            price: sellingPrice,
            sellingPrice,
            selling_price: sellingPrice,
            originalPrice,
            original_price: originalPrice,
            discountPercent,
            discount_percentage: discountPercent,
            badge: raw.badge || 'BESTSELLER',
            badgeColor: raw.badgeColor || 'bg-amber-600 text-white',
            rating: raw.rating || 5.0,
            reviewsCount: raw.reviewsCount || 120,
            active: true,
            isActive: true,
            inStock: true,
            heroImage: imagesList[0],
            hero_image: imagesList[0],
            image: imagesList[0],
            images: imagesList,
            variants: [{
                    id: `${raw.id}-var-8mm`,
                    name: raw.beadSize ? `${raw.beadSize} Regular` : '8mm Regular Standard',
                    variant_name: raw.beadSize ? `${raw.beadSize} Regular` : '8mm Regular Standard',
                    beadSize: raw.beadSize || '8mm',
                    braceletSize: 'Standard (6.5" - 7.5")',
                    price: sellingPrice,
                    selling_price: sellingPrice,
                    originalPrice: originalPrice,
                    original_price: originalPrice,
                    stock: raw.stockCount || 25,
                    available: true,
                },
                {
                    id: `${raw.id}-var-10mm`,
                    name: '10mm Bold Masterwork',
                    variant_name: '10mm Bold Masterwork',
                    beadSize: '10mm',
                    braceletSize: 'Medium-Large (7.5" - 8.5")',
                    price: sellingPrice + 200,
                    selling_price: sellingPrice + 200,
                    originalPrice: originalPrice + 300,
                    original_price: originalPrice + 300,
                    stock: 15,
                    available: true,
                },
            ],
            assigned_filters: filters,
            assignedFilters: filters,
            tags: filters,
        };
    });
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
                query = query.neq('active', false);
            }

            const { data, error } = await query;
            if (!error && data) {
                return data.map(normalizeProduct).filter(Boolean);
            }
        }
    } catch (err) {
        markSupabaseOffline();
        console.warn('Supabase fetch products notice:', err.message);
    }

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
 * Persist order details and line items directly to Supabase
 */
export async function saveOrderToSupabase(order) {
    try {
        if (!order?.buyerName?.trim() || !order?.buyerEmail?.trim()) {
            throw new Error('Verified order requires buyer name and email');
        }
        const orderNumber = order.orderId || order._id || order.orderNumber;
        if (!orderNumber) throw new Error('Verified order requires an order number');

        const buyerEmail = order.buyerEmail.toLowerCase().trim();
        const buyerName = order.buyerName.trim();
        const subtotal = Number(order.subtotal || 0);
        const shippingFee = Number(order.shippingFee ?? order.deliveryFee ?? 0);
        const totalAmount = Number(order.total ?? order.totalAmount ?? subtotal + shippingFee);

        const payload = {
            order_number: orderNumber,
            user_id: order.userId || order.user_id || null,
            buyer_name: buyerName,
            buyer_email: buyerEmail,
            buyer_phone: order.buyerPhone || order.shippingAddress?.phone || '',
            shipping_address: order.shippingAddress || {},
            items: order.items || [],
            subtotal,
            shipping_fee: shippingFee,
            delivery_fee: shippingFee,
            total: totalAmount,
            total_amount: totalAmount,
            currency: 'INR',
            razorpay_order_id: order.razorpayOrderId || '',
            razorpay_payment_id: order.razorpayPaymentId || '',
            razorpay_signature: order.razorpaySignature || '',
            status: order.status === 'paid' ? 'paid' : 'pending',
            payment_status: order.status === 'paid' ? 'paid' : 'pending',
            order_status: order.orderStatus || 'Confirmed',
            status_updated_at: new Date().toISOString(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        };

        const { data: orderResult, error: orderError } = await supabase
            .from('orders')
            .insert([payload])
            .select()
            .single();

        if (orderError) throw orderError;

        if (order.items && Array.isArray(order.items) && order.items.length > 0 && orderResult?.id) {
            const lineItemsPayload = order.items.map((it) => ({
                order_id: orderResult.id,
                product_id: it.productId || it.product_id || it.id || null,
                product_name: it.name || it.product_name,
                product_image: it.image || it.images?.[0] || it.product_image || '',
                price: Number(it.price || it.unitPrice || 0),
                unit_price: Number(it.price || it.unitPrice || 0),
                quantity: Number(it.quantity || 1),
                variant_label: it.variantLabel || it.variant_label || null,
                is_reviewed: false,
            })).filter((it) => it.product_name);

            if (lineItemsPayload.length > 0) {
                await supabase.from('order_items').insert(lineItemsPayload).select();
            }
        }

        return orderResult;
    } catch (err) {
        console.warn('Supabase paid order save error:', err.message);
        return null;
    }
}

export const updateProductAvailabilityInSupabase = async (productId, active) => {
  try {
    if (!productId) throw new Error('Product ID is required.');
    const { data, error } = await supabase
      .from('products')
      .update({ active, updated_at: new Date().toISOString() })
      .eq('id', productId)
      .select()
      .maybeSingle();
    if (error) throw error;
    return { success: true, product: data ? normalizeProduct(data) : null, error: null };
  } catch (err) {
    return { success: false, product: null, error: err.message };
  }
};

/**
 * Query orders from Supabase with joined order items
 */
export async function getSupabaseOrders() {
    try {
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

        if (error) throw error;
        return data || [];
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
        if (!userId) return [];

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
            .eq('user_id', userId)
            .or('payment_status.eq.paid,status.eq.paid,payment_status.eq.verified,status.eq.verified')
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data || [];
    } catch (err) {
        console.warn('Supabase fetch verified user orders notice:', err.message);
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
    is_free_shipping_enabled: true,
};

/**
 * Fetch delivery configuration from Supabase
 */
export async function getSupabaseDeliverySettings() {
    if (!isSupabaseOfflineState()) {
        try {
            const { data, error } = await supabase
                .from('delivery_settings')
                .select('*')
                .order('updated_at', { ascending: false })
                .limit(1)
                .maybeSingle();

            if (!error && data) {
                if (typeof window !== 'undefined') {
                    try {
                        localStorage.setItem('sumuk_delivery_settings', JSON.stringify(data));
                    } catch (_) {}
                }
                return {...DEFAULT_DELIVERY_SETTINGS, ...data };
            }
        } catch (err) {
            markSupabaseOffline();
        }
    }

    // Defensive fallback from localStorage
    if (typeof window !== 'undefined') {
        try {
            const cached = localStorage.getItem('sumuk_delivery_settings');
            if (cached) return {...DEFAULT_DELIVERY_SETTINGS, ...JSON.parse(cached) };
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
export const DEFAULT_STORE_FILTERS = [{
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
    } catch (_) {}
  }

  if (typeof window !== 'undefined') {
    try {
      const cached = localStorage.getItem('sumuk_occasion_banner');
      if (cached) return JSON.parse(cached);
    } catch (_) {}
  }

  return DEFAULT_OCCASION_BANNER;
}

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
        .upsert(
          {
            id: 'occasion_sale_banner',
            message: JSON.stringify(merged),
            is_active: Boolean(merged.is_active),
            updated_at: merged.updated_at,
          },
          { onConflict: 'id' }
        );
    }

    return { success: true, banner: merged };
  } catch (err) {
    console.warn('Update banner warning:', err);
    return { success: true, banner: merged };
  }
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