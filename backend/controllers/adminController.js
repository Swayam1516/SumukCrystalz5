const AppError = require('../utils/AppError');
const { LOW_STOCK_THRESHOLD } = require('../utils/constants');
const {
  supabase,
  getSupabaseOrders,
  getSupabaseCustomers,
} = require('../utils/supabase');
const orderService = require('../services/orderService');
const {
  getSupabaseAllProducts,
  getSupabaseProductBySlugOrId,
  createSupabaseProduct,
  updateSupabaseProduct,
  deleteSupabaseProduct,
} = require('../utils/supabaseProductService');

/**
 * GET /api/admin/orders
 */
async function getAllOrders(req, res, next) {
  try {
    let orders = [];
    if (supabase) {
      orders = await getSupabaseOrders();
    }

    res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/admin/orders/:id/status
 */
async function updateOrderStatus(req, res, next) {
  try {
    const { status, trackingNumber, carrier } = req.body;
    const order = await orderService.updateOrderStatus(req.params.id, {
      status,
      trackingNumber,
      carrier,
    });

    res.json({
      success: true,
      message: `Order status updated to "${order.status}".`,
      order,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/inventory/low-stock
 */
async function getLowStockAlerts(req, res, next) {
  try {
    const threshold = parseInt(req.query.threshold, 10) || LOW_STOCK_THRESHOLD;
    const allProducts = await getSupabaseAllProducts({ includeInactive: true });
    const lowStock = allProducts.filter((p) => (p.stockCount || p.totalStock || 0) <= threshold);

    res.json({
      success: true,
      threshold,
      count: lowStock.length,
      products: lowStock,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/products
 * Retrieve all products for admin management table directly from Supabase
 */
async function getAllProducts(req, res, next) {
  try {
    const products = await getSupabaseAllProducts({ includeInactive: true });

    res.json({
      success: true,
      count: products.length,
      products,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/products
 * Permanently create product, variants, and images directly in Supabase Cloud Database
 */
async function createProduct(req, res, next) {
  try {
    const payload = req.body;

    if (!payload.name && !payload.title) {
      return next(new AppError('Product name is required.', 400));
    }

    const created = await createSupabaseProduct(payload);

    res.status(201).json({
      success: true,
      message: 'Product permanently created in Supabase database.',
      product: created,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/admin/products/:id
 * Permanently update product, variants, and images directly in Supabase Cloud Database
 */
async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    const payload = req.body;

    const updated = await updateSupabaseProduct(id, payload);

    res.json({
      success: true,
      message: 'Product updated successfully in Supabase database.',
      product: updated,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/admin/products/:id
 * Permanently delete product from Supabase Cloud Database
 */
async function deleteProduct(req, res, next) {
  try {
    const { id } = req.params;
    const deleted = await deleteSupabaseProduct(id);

    res.json({
      success: true,
      deleted,
      message: 'Product permanently removed from Supabase database.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/customers
 */
async function getCustomers(req, res, next) {
  try {
    let customers = [];
    if (supabase) {
      customers = await getSupabaseCustomers();
    }
    res.json({
      success: true,
      count: customers.length,
      customers,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/services
 */
async function getServices(req, res, next) {
  try {
    if (supabase) {
      const { data, error } = await supabase.from('services').select('*').order('sort_order', { ascending: true });
      if (!error && data?.length) return res.json({ success: true, services: data });
    }
    res.json({ success: true, services: [] });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/admin/services/:id
 */
async function updateServiceStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (supabase) {
      await supabase.from('services').update({ status, updated_at: new Date().toISOString() }).eq('id', id);
    }
    res.json({ success: true, id, status });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/announcements
 */
async function getAnnouncement(req, res, next) {
  try {
    if (supabase) {
      const { data, error } = await supabase.from('site_announcements').select('*').limit(1).maybeSingle();
      if (!error && data) return res.json({ success: true, announcement: data });
    }
    res.json({ success: true, announcement: null });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/announcements
 */
async function saveAnnouncement(req, res, next) {
  try {
    const { message, is_active } = req.body;
    if (supabase) {
      await supabase.from('site_announcements').upsert({ id: 'current', message, is_active, updated_at: new Date().toISOString() });
    }
    res.json({ success: true, message, is_active });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/delivery-settings
 */
async function getDeliverySettings(req, res, next) {
  try {
    if (supabase) {
      const [{ data: storeData }, { data: deliveryData }] = await Promise.all([
        supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('delivery_settings').select('*').limit(1).maybeSingle(),
      ]);
      const merged = { ...(deliveryData || {}), ...(storeData || {}) };
      if (Object.keys(merged).length > 0) {
        return res.json({ success: true, settings: merged });
      }
    }
    res.json({ success: true, settings: null });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/delivery-settings
 */
async function saveDeliverySettings(req, res, next) {
  try {
    const payload = req.body || {};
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
      payload.free_threshold_enabled ?? payload.is_free_shipping_enabled ?? false
    );
    const codEnabled = Boolean(payload.cod_enabled);

    if (supabase) {
      const now = new Date().toISOString();
      await Promise.allSettled([
        supabase.from('store_settings').upsert({
          id: 1,
          delivery_charges_enabled: enabled,
          delivery_charge_amount: amount,
          free_delivery_threshold: threshold,
          free_threshold_enabled: thresholdEnabled,
          cod_enabled: codEnabled,
          updated_at: now,
        }, { onConflict: 'id' }),
        supabase.from('delivery_settings').upsert({
          id: 'global',
          ...payload,
          shipping_enabled: enabled,
          shipping_fee: amount,
          delivery_charges_enabled: enabled,
          delivery_charge_amount: amount,
          free_shipping_threshold: threshold,
          is_free_shipping_enabled: thresholdEnabled,
          cod_enabled: codEnabled,
          updated_at: now,
        }, { onConflict: 'id' }),
      ]);
    }
    res.json({
      success: true,
      settings: {
        ...payload,
        delivery_charges_enabled: enabled,
        delivery_charge_amount: amount,
        free_delivery_threshold: threshold,
        free_threshold_enabled: thresholdEnabled,
        cod_enabled: codEnabled,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/media/upload
 * Uploads JPG/PNG/WEBP media to Supabase Storage using service_role (auto-creating bucket if missing).
 */
async function uploadAdminMedia(req, res, next) {
  try {
    if (!supabase) {
      return res.status(503).json({ success: false, message: 'Supabase client unavailable on backend.' });
    }

    const { bucket, fileName, dataUrl, contentType } = req.body || {};
    const allowedBuckets = ['store-banners', 'service-images', 'testimonials', 'brand-assets', 'product-images'];
    const targetBucket = allowedBuckets.includes(bucket) ? bucket : 'store-banners';

    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
      return res.status(400).json({ success: false, message: 'Valid image dataUrl is required.' });
    }

    const matches = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/i);
    if (!matches) {
      return res.status(400).json({ success: false, message: 'Only JPG, PNG, and WEBP images are supported.' });
    }

    const mime = contentType || matches[1];
    const buffer = Buffer.from(matches[2], 'base64');
    const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
    const cleanName = (fileName || `media_${Date.now()}`).replace(/[^a-zA-Z0-9._-]/g, '_');
    const filePath = `uploads/${Date.now()}_${cleanName.replace(/\.[^/.]+$/, '')}.${ext}`;

    // Ensure bucket exists (service_role)
    try {
      const { data: buckets } = await supabase.storage.listBuckets();
      if (Array.isArray(buckets) && !buckets.some((b) => b.name === targetBucket)) {
        await supabase.storage.createBucket(targetBucket, { public: true });
      }
    } catch (_) {}

    const { error: uploadError } = await supabase.storage
      .from(targetBucket)
      .upload(filePath, buffer, { contentType: mime, upsert: true });

    if (uploadError) {
      return res.status(400).json({ success: false, message: uploadError.message });
    }

    const { data: urlData } = supabase.storage.from(targetBucket).getPublicUrl(filePath);
    return res.json({ success: true, url: urlData?.publicUrl || '' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAllOrders,
  updateOrderStatus,
  getLowStockAlerts,
  getAllProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getCustomers,
  getServices,
  updateServiceStatus,
  getAnnouncement,
  saveAnnouncement,
  getDeliverySettings,
  saveDeliverySettings,
  uploadAdminMedia,
};
