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
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS healing_cleansing_instructions TEXT DEFAULT '';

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

-- 6. Product Reviews Approval Workflow Schema & `product-reviews` Storage Bucket
CREATE TABLE IF NOT EXISTS public.reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID,
    product_name TEXT,
    order_id UUID,
    order_number TEXT,
    user_id UUID,
    customer_name TEXT,
    user_name TEXT,
    customer_email TEXT,
    rating INTEGER NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
    feedback TEXT,
    comment TEXT,
    image_urls JSONB DEFAULT '[]'::jsonb,
    photo_url TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    is_verified_buyer BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS product_name TEXT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS order_id UUID;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS order_number TEXT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS customer_name TEXT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS user_name TEXT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS customer_email TEXT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS feedback TEXT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS comment TEXT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS image_urls JSONB DEFAULT '[]'::jsonb;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS photo_url TEXT;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS is_verified_buyer BOOLEAN DEFAULT true;
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now());

-- Relax legacy NOT NULL / FK constraints if table pre-existed with old schema
ALTER TABLE public.reviews ALTER COLUMN user_name DROP NOT NULL;
ALTER TABLE public.reviews ALTER COLUMN comment DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_reviews_status ON public.reviews(status);
CREATE INDEX IF NOT EXISTS idx_reviews_product_status ON public.reviews(product_id, status);
CREATE INDEX IF NOT EXISTS idx_reviews_customer_email ON public.reviews(customer_email);

ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public can view reviews" ON public.reviews;
DROP POLICY IF EXISTS "Anyone can read reviews" ON public.reviews;
DROP POLICY IF EXISTS "Allow insert verified reviews" ON public.reviews;
DROP POLICY IF EXISTS "Authenticated users can insert own reviews" ON public.reviews;
DROP POLICY IF EXISTS "Users can update own reviews" ON public.reviews;
DROP POLICY IF EXISTS "Users can delete own reviews" ON public.reviews;
DROP POLICY IF EXISTS "Public read product reviews" ON public.reviews;
DROP POLICY IF EXISTS "Public insert product reviews" ON public.reviews;
DROP POLICY IF EXISTS "Public update product reviews" ON public.reviews;
DROP POLICY IF EXISTS "Public delete product reviews" ON public.reviews;

CREATE POLICY "Public read product reviews" ON public.reviews FOR SELECT USING (true);
CREATE POLICY "Public insert product reviews" ON public.reviews FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update product reviews" ON public.reviews FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Public delete product reviews" ON public.reviews FOR DELETE USING (true);

INSERT INTO storage.buckets (id, name, public)
VALUES ('product-reviews', 'product-reviews', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read product-reviews" ON storage.objects;
CREATE POLICY "Public read product-reviews"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-reviews');

DROP POLICY IF EXISTS "Public insert product-reviews" ON storage.objects;
CREATE POLICY "Public insert product-reviews"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'product-reviews');

-- 7. Reload PostgREST Schema Cache immediately
NOTIFY pgrst, 'reload schema';

