-- =========================================================================
-- SUMUK CRYSTALZ 5 — PERFORMANCE INDEXES, PRODUCT SYNC & SCHEMA OPTIMIZATION
-- Safe to run multiple times (Idempotent)
-- =========================================================================

-- 1. Product Synchronization Columns & Constraints
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS assigned_filters TEXT[] DEFAULT '{}'::text[];
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}'::text[];
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS total_stock INTEGER DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS subtitle TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS element TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS custom_attributes JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_on_sale BOOLEAN DEFAULT false;

-- 2. Performance Indexes for Orders (Date Filtering, Customer Lookup, Status)
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_email ON public.orders(buyer_email);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_phone ON public.orders(buyer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_created_at_desc ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_order_status ON public.orders(order_status);
CREATE INDEX IF NOT EXISTS idx_orders_payment_status ON public.orders(payment_status);

-- 3. Performance Indexes for Products, Variants & Images
CREATE INDEX IF NOT EXISTS idx_products_active ON public.products(active);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category);
CREATE INDEX IF NOT EXISTS idx_products_created_at_desc ON public.products(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_product_variants_product_id ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_product_images_product_id ON public.product_images(product_id);

-- 4. Performance Indexes for Customers Directory
CREATE INDEX IF NOT EXISTS idx_customers_email ON public.customers(email);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON public.customers(phone);
CREATE INDEX IF NOT EXISTS idx_customers_created_at_desc ON public.customers(created_at DESC);

-- 5. Create public storage bucket for crystal product images (optional - client also uses optimized WebP fallback)
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read product-images" ON storage.objects;
CREATE POLICY "Public read product-images"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Public insert product-images" ON storage.objects;
CREATE POLICY "Public insert product-images"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'product-images');

-- 6. Reload PostgREST Schema Cache immediately
NOTIFY pgrst, 'reload schema';

