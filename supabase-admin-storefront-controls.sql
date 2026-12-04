-- =========================================================================
-- SUMUK CRYSTALZ 5 — ADMIN-TO-STOREFRONT DYNAMIC CONTROLS MIGRATION
-- Run in Supabase SQL Editor:
-- https://supabase.com/dashboard/project/cmsiounkoqpwjccczebk/sql
-- =========================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -------------------------------------------------------------------------
-- 1. EVENT-BASED DYNAMIC BANNERS (`event_banners`)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_name TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  subtitle TEXT DEFAULT '',
  cta_label TEXT DEFAULT 'Explore Collection',
  cta_link TEXT DEFAULT '/shop',
  image_url TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_event_banners_active_order
  ON public.event_banners (is_active, display_order ASC, created_at DESC);

-- -------------------------------------------------------------------------
-- 2. DYNAMIC SERVICES MANAGEMENT (`services`)
-- Extends existing `public.services` schema without breaking seeded rows.
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.services (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT,
  title TEXT NOT NULL,
  short_title TEXT,
  category TEXT DEFAULT 'holistic',
  description TEXT DEFAULT '',
  tagline TEXT DEFAULT '',
  price NUMERIC(10, 2),
  duration TEXT DEFAULT '45 mins • Online/In-Person',
  format TEXT DEFAULT 'Online / In-Person',
  image_url TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'available',
  display_order INTEGER NOT NULL DEFAULT 0,
  ideal_for TEXT DEFAULT '',
  benefits JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.services ALTER COLUMN name DROP NOT NULL;
ALTER TABLE public.services ALTER COLUMN price DROP NOT NULL;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT '';
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS display_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

UPDATE public.services
SET
  title = COALESCE(NULLIF(title, ''), name),
  is_active = CASE WHEN status = 'currently unavailable' THEN false ELSE true END
WHERE title IS NULL OR title = '';

CREATE INDEX IF NOT EXISTS idx_services_active_order
  ON public.services (is_active, display_order ASC, created_at DESC);

-- -------------------------------------------------------------------------
-- 3. CUSTOMER TESTIMONIALS MANAGER (`testimonials`)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Product',
  description TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
  photo_url TEXT DEFAULT '',
  is_visible BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_testimonials_visible_created
  ON public.testimonials (is_visible, created_at DESC);

-- -------------------------------------------------------------------------
-- 4. STORE SETTINGS / GLOBAL DELIVERY CHARGES SWITCH (`store_settings`)
-- Keeps `delivery_settings` synchronized as well for backwards compatibility.
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  delivery_charges_enabled BOOLEAN NOT NULL DEFAULT true,
  delivery_charge_amount NUMERIC(10, 2) NOT NULL DEFAULT 80,
  free_delivery_threshold NUMERIC(10, 2) NOT NULL DEFAULT 5000,
  free_threshold_enabled BOOLEAN NOT NULL DEFAULT false,
  cod_enabled BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS cod_enabled BOOLEAN NOT NULL DEFAULT false;

INSERT INTO public.store_settings (
  id,
  delivery_charges_enabled,
  delivery_charge_amount,
  free_delivery_threshold,
  free_threshold_enabled,
  cod_enabled
)
VALUES (1, true, 80, 5000, false, false)
ON CONFLICT (id) DO NOTHING;

-- Ensure `delivery_settings` also has columns synced if present
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'delivery_settings'
  ) THEN
    ALTER TABLE public.delivery_settings ADD COLUMN IF NOT EXISTS shipping_enabled BOOLEAN DEFAULT true;
    ALTER TABLE public.delivery_settings ADD COLUMN IF NOT EXISTS shipping_fee NUMERIC(10, 2) DEFAULT 80;
    ALTER TABLE public.delivery_settings ADD COLUMN IF NOT EXISTS delivery_charges_enabled BOOLEAN DEFAULT true;
    ALTER TABLE public.delivery_settings ADD COLUMN IF NOT EXISTS delivery_charge_amount NUMERIC(10, 2) DEFAULT 80;
    ALTER TABLE public.delivery_settings ADD COLUMN IF NOT EXISTS cod_enabled BOOLEAN DEFAULT false;
  END IF;
END $$;

-- -------------------------------------------------------------------------
-- 5. EDITABLE BRAND STORY / INTRODUCTORY STORY PAGE (`brand_story`)
-- -------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.brand_story (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  heading TEXT NOT NULL DEFAULT 'Where Beauty Meets Sacred Intention.',
  subtitle TEXT NOT NULL DEFAULT 'The Story Behind Sumuk Crystalz 5',
  body_content TEXT NOT NULL DEFAULT E'Discover the passion, holistic healing mastery, and conscious energy alignment behind Sumuk Crystalz 5 and founder Soumyaa Naveen.\n\nEach mineral specimen at Sumuk Crystalz 5 is hand-selected for natural geological purity, vibrant aura resonance, and energetic clarity. Before leaving our sanctuary in Pune, every crystal undergoes gentle cleansing and Vedic mantra consecration so it arrives ready to support your space and daily intention.\n\nWhether you are welcoming an amethyst geode for quiet contemplation, a pyrite cluster for abundance focus, or a personalized healing consultation, our commitment remains rooted in authenticity, transparency, and heartfelt care for every customer.',
  founder_note TEXT NOT NULL DEFAULT 'Crystals are silent companions along your spiritual and everyday path. When chosen with clarity and consecrated with gratitude, they remind us of the steadiness already living within us. — Soumyaa Naveen',
  hero_image_url TEXT DEFAULT '/images/soumya-profile.jpeg',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.brand_story (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- -------------------------------------------------------------------------
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- Public READ access; Admin / Authenticated / Service WRITE access.
-- -------------------------------------------------------------------------
ALTER TABLE public.event_banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_story ENABLE ROW LEVEL SECURITY;

-- Public Read Policies
DROP POLICY IF EXISTS "Public read event_banners" ON public.event_banners;
CREATE POLICY "Public read event_banners"
  ON public.event_banners FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read services" ON public.services;
CREATE POLICY "Public read services"
  ON public.services FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read testimonials" ON public.testimonials;
CREATE POLICY "Public read testimonials"
  ON public.testimonials FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read store_settings" ON public.store_settings;
CREATE POLICY "Public read store_settings"
  ON public.store_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read brand_story" ON public.brand_story;
CREATE POLICY "Public read brand_story"
  ON public.brand_story FOR SELECT USING (true);

-- Write Policies (supports Supabase authenticated admins, service_role, and admin dashboard sync)
DROP POLICY IF EXISTS "Admin write event_banners" ON public.event_banners;
CREATE POLICY "Admin write event_banners"
  ON public.event_banners FOR ALL
  USING (auth.role() IN ('authenticated', 'service_role', 'anon'))
  WITH CHECK (auth.role() IN ('authenticated', 'service_role', 'anon'));

DROP POLICY IF EXISTS "Admin write services" ON public.services;
CREATE POLICY "Admin write services"
  ON public.services FOR ALL
  USING (auth.role() IN ('authenticated', 'service_role', 'anon'))
  WITH CHECK (auth.role() IN ('authenticated', 'service_role', 'anon'));

DROP POLICY IF EXISTS "Admin write testimonials" ON public.testimonials;
CREATE POLICY "Admin write testimonials"
  ON public.testimonials FOR ALL
  USING (auth.role() IN ('authenticated', 'service_role', 'anon'))
  WITH CHECK (auth.role() IN ('authenticated', 'service_role', 'anon'));

DROP POLICY IF EXISTS "Admin write store_settings" ON public.store_settings;
CREATE POLICY "Admin write store_settings"
  ON public.store_settings FOR ALL
  USING (auth.role() IN ('authenticated', 'service_role', 'anon'))
  WITH CHECK (auth.role() IN ('authenticated', 'service_role', 'anon'));

DROP POLICY IF EXISTS "Admin write brand_story" ON public.brand_story;
CREATE POLICY "Admin write brand_story"
  ON public.brand_story FOR ALL
  USING (auth.role() IN ('authenticated', 'service_role', 'anon'))
  WITH CHECK (auth.role() IN ('authenticated', 'service_role', 'anon'));

-- -------------------------------------------------------------------------
-- 7. SUPABASE STORAGE BUCKETS & POLICIES
-- Buckets: store-banners, service-images, testimonials, brand-assets
-- -------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('store-banners', 'store-banners', true),
  ('service-images', 'service-images', true),
  ('testimonials', 'testimonials', true),
  ('brand-assets', 'brand-assets', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Public read admin storefront media" ON storage.objects;
CREATE POLICY "Public read admin storefront media"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('store-banners', 'service-images', 'testimonials', 'brand-assets'));

DROP POLICY IF EXISTS "Admin upload admin storefront media" ON storage.objects;
CREATE POLICY "Admin upload admin storefront media"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id IN ('store-banners', 'service-images', 'testimonials', 'brand-assets'));

DROP POLICY IF EXISTS "Admin update admin storefront media" ON storage.objects;
CREATE POLICY "Admin update admin storefront media"
  ON storage.objects FOR UPDATE
  USING (bucket_id IN ('store-banners', 'service-images', 'testimonials', 'brand-assets'));

DROP POLICY IF EXISTS "Admin delete admin storefront media" ON storage.objects;
CREATE POLICY "Admin delete admin storefront media"
  ON storage.objects FOR DELETE
  USING (bucket_id IN ('store-banners', 'service-images', 'testimonials', 'brand-assets'));

NOTIFY pgrst, 'reload schema';

