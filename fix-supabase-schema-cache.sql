-- =========================================================================
-- SUMUK CRYSTALZ — SUPABASE SCHEMA CACHE & SCHEMA SYNCHRONIZATION FIX
-- Run this entire script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/cmsiounkoqpwjccczebk/sql
-- =========================================================================

-- 1. Ensure UUID and Crypto extensions are enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Ensure base products table exists
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Idempotently add all required product columns to prevent schema cache mismatch
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS slug TEXT UNIQUE;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS name TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Energy Bands';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS collection TEXT DEFAULT 'Masterworks Collection';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS crystal_type TEXT DEFAULT 'Pyrite';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS zodiac TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS chakra TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS short_description TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS healing_benefits TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS care_instructions TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS authenticity_info TEXT DEFAULT '100% Certified Authentic Natural Crystal & Sacredly Consecrated';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS base_price NUMERIC(10, 2) DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS selling_price NUMERIC(10, 2) DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS original_price NUMERIC(10, 2) DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS discount_percentage NUMERIC(5, 2) DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS featured BOOLEAN DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS bestseller BOOLEAN DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS new_arrival BOOLEAN DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS premium_collection BOOLEAN DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS limited_edition BOOLEAN DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS hero_image TEXT DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS images TEXT[] DEFAULT '{}'::text[];
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS total_stock INTEGER DEFAULT 50;

-- Ensure unique constraint on slug for UPSERT
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'products_slug_key'
    ) THEN
        ALTER TABLE public.products ADD CONSTRAINT products_slug_key UNIQUE (slug);
    END IF;
EXCEPTION WHEN OTHERS THEN
    -- Constraint might already exist
END $$;

-- 4. Ensure product_variants table exists with correct foreign key
CREATE TABLE IF NOT EXISTS public.product_variants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
    variant_name TEXT NOT NULL DEFAULT 'Standard',
    bead_size TEXT DEFAULT '',
    bracelet_size TEXT DEFAULT '',
    weight TEXT DEFAULT '',
    color_finish TEXT DEFAULT '',
    selling_price NUMERIC(10, 2) DEFAULT 0,
    original_price NUMERIC(10, 2) DEFAULT 0,
    stock INTEGER DEFAULT 0,
    sku TEXT DEFAULT '',
    available BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Ensure product_images table exists with correct foreign key
CREATE TABLE IF NOT EXISTS public.product_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    display_order INTEGER DEFAULT 0,
    is_hero BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Ensure order_items and reviews reference products(id) correctly
DO $$
BEGIN
    -- Check if order_items has a foreign key to product_id
    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'order_items' AND column_name = 'product_id'
    ) THEN
        -- Safely drop old invalid constraint if it pointed to non-existent column
        ALTER TABLE public.order_items DROP CONSTRAINT IF EXISTS fk_order_items_product;
        ALTER TABLE public.order_items DROP CONSTRAINT IF EXISTS order_items_product_id_fkey;
        -- Re-add clean foreign key referencing products(id)
        ALTER TABLE public.order_items 
            ADD CONSTRAINT order_items_product_id_fkey 
            FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE SET NULL;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_schema = 'public' AND table_name = 'reviews' AND column_name = 'product_id'
    ) THEN
        ALTER TABLE public.reviews DROP CONSTRAINT IF EXISTS fk_reviews_product;
        ALTER TABLE public.reviews DROP CONSTRAINT IF EXISTS reviews_product_id_fkey;
        ALTER TABLE public.reviews 
            ADD CONSTRAINT reviews_product_id_fkey 
            FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN
    -- Continue gracefully
END $$;

-- 7. Ensure RLS Policies allow read and write
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public select products" ON public.products;
CREATE POLICY "Public select products" ON public.products FOR SELECT USING (true);

DROP POLICY IF EXISTS "Full access products for authenticated and anon" ON public.products;
CREATE POLICY "Full access products for authenticated and anon" ON public.products FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public select product_variants" ON public.product_variants;
CREATE POLICY "Public select product_variants" ON public.product_variants FOR SELECT USING (true);

DROP POLICY IF EXISTS "Full access product_variants" ON public.product_variants;
CREATE POLICY "Full access product_variants" ON public.product_variants FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Public select product_images" ON public.product_images;
CREATE POLICY "Public select product_images" ON public.product_images FOR SELECT USING (true);

DROP POLICY IF EXISTS "Full access product_images" ON public.product_images;
CREATE POLICY "Full access product_images" ON public.product_images FOR ALL USING (true) WITH CHECK (true);

-- 8. RELOAD POSTGREST SCHEMA CACHE (Fixes PGRST204 "Could not find column in schema cache")
NOTIFY pgrst, 'reload schema';

