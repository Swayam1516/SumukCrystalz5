'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Sparkles,
  Crown,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { getSupabaseEventBanners } from '../lib/supabase';

export const GANESHA_HERO_DATA = {
  id: 'ganesha-sanctuary',
  badge: 'DIVINE BLESSINGS • AUTHENTIC NATURAL CRYSTALS',
  titleLine1: 'DIVINE ENERGY.',
  titleLine2: 'TIMELESS CRYSTALS.',
  subtitle: 'Blessed by the divine. Inspired by nature.',
  description:
    'Discover authentic natural crystals, thoughtfully curated to bring beauty, meaning and positive energy into your everyday spaces.',
  imageDesktop: '/images/ganesha-hero-sanctuary-desktop.jpg',
  aspectRatio: '1376 / 768',
  ctaPrimary: {
    label: 'EXPLORE COLLECTION',
    href: '/shop',
    icon: Crown,
  },
  ctaSecondary: {
    label: 'DISCOVER YOUR CRYSTAL',
    href: '/shop?filter=energy:chakras',
    icon: Sparkles,
  },
};

export default function Cinematic3DCrystalHero() {
  const hero = GANESHA_HERO_DATA;
  const prefersReducedMotion = useReducedMotion();
  const [eventBanners, setEventBanners] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [parallax, setParallax] = useState({ x: 0, y: 0 });

  useEffect(() => {
    let mounted = true;
    getSupabaseEventBanners()
      .then((list) => {
        if (mounted && Array.isArray(list) && list.length > 0) {
          setEventBanners(list);
          setActiveIndex(0);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (isPaused || eventBanners.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % eventBanners.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [isPaused, eventBanners.length]);

  const handleHeroMouseMove = (e) => {
    if (prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ x: nx * 16, y: ny * 10 });
  };

  // Dynamic 3D Parallax Event Banner Slider when >= 1 active event banner exists
  if (eventBanners.length > 0) {
    const activeBanner = eventBanners[activeIndex] || eventBanners[0];
    return (
      <section
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => {
          setIsPaused(false);
          setParallax({ x: 0, y: 0 });
        }}
        onMouseMove={handleHeroMouseMove}
        className="relative w-full max-w-full bg-[#120A1E] text-white overflow-hidden select-none"
        style={{ perspective: '1400px' }}
        aria-label="Featured Storefront Event Banners"
      >
        <div className="relative w-full min-h-[360px] sm:min-h-[460px] md:min-h-[540px] lg:min-h-[590px] flex items-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeBanner.id || activeIndex}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.04, rotateY: 3 }}
              animate={{
                opacity: 1,
                scale: 1.02,
                rotateY: 0,
                x: -parallax.x * 0.5,
                y: -parallax.y * 0.4,
              }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.98, rotateY: -3 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              <img
                src={activeBanner.image_url}
                alt={activeBanner.title}
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0F0819]/92 via-[#0F0819]/62 to-transparent" />
            </motion.div>
          </AnimatePresence>

          <motion.div
            animate={prefersReducedMotion ? undefined : { x: parallax.x * 0.6, y: parallax.y * 0.5 }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
            className="relative z-10 max-w-7xl mx-auto w-full px-6 sm:px-12 lg:px-16 py-12 sm:py-16"
          >
            <div className="max-w-2xl space-y-4 sm:space-y-5">
              {activeBanner.event_name && (
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/60 text-[#FDE68A] text-[11px] font-mono font-bold uppercase tracking-widest backdrop-blur-sm">
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>{activeBanner.event_name}</span>
                </div>
              )}

              <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1] drop-shadow-md">
                {activeBanner.title}
              </h1>

              {activeBanner.subtitle && (
                <p className="text-sm sm:text-lg text-stone-200 leading-relaxed max-w-xl font-sans">
                  {activeBanner.subtitle}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href={activeBanner.cta_link || '/shop'}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white hover:bg-[#FDFBF7] text-[#16121D] font-bold text-xs uppercase tracking-wider shadow-lg hover:scale-[1.03] active:scale-95 transition-all"
                >
                  <Crown className="w-4 h-4 text-[#16121D]" />
                  <span>{activeBanner.cta_label || 'Explore Collection'}</span>
                  <ArrowRight className="w-4 h-4 text-[#16121D]" />
                </Link>
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#0A0512]/80 hover:bg-[#140A22] border border-[#D4AF37] text-[#F3E5AB] font-bold text-xs uppercase tracking-wider transition-all"
                >
                  <span>Browse All Crystals</span>
                </Link>
              </div>
            </div>
          </motion.div>

          {eventBanners.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev === 0 ? eventBanners.length - 1 : prev - 1))
                }
                className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/50 hover:bg-black/75 border border-white/25 text-white flex items-center justify-center transition cursor-pointer"
                aria-label="Previous event banner"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => (prev + 1) % eventBanners.length)}
                className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/50 hover:bg-black/75 border border-white/25 text-white flex items-center justify-center transition cursor-pointer"
                aria-label="Next event banner"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
                {eventBanners.map((b, idx) => (
                  <button
                    key={b.id || idx}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`View banner ${idx + 1}: ${b.title}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      idx === activeIndex ? 'w-7 bg-[#D4AF37]' : 'w-2 bg-white/50 hover:bg-white/80'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    );
  }

  return (
    <div className="w-full flex flex-col bg-[#05020A]">
      {/* ══════════════════════════════════════════════════════════
          1. FIXED ULTRA-HD 4K GANESHA SANCTUARY HERO BANNER
          Clean 4K artwork with NO baked-in buttons or assistant guide
         ══════════════════════════════════════════════════════════ */}
      <section
        style={{ aspectRatio: hero.aspectRatio }}
        className="relative w-full max-w-full bg-[#05020A] text-white overflow-hidden flex items-center select-none"
        aria-label="Sumuk Crystalz 5 Divine Ganesha Sanctuary Hero"
      >
        {/* Full 4K Fixed Hero Image Display */}
        <div className="absolute inset-0 w-full h-full pointer-events-none">
          <Image
            src={hero.imageDesktop}
            alt="Divine Energy. Timeless Crystals. - Sumuk Crystalz 5"
            fill
            priority
            quality={100}
            unoptimized={true}
            sizes="100vw"
            className="object-cover object-center filter brightness-[1.02] contrast-[1.02]"
          />
        </div>

        {/* ══════════════════════════════════════════════════════════
            2. SOLID, PIXEL-PERFECT, 100% INTERACTIVE ACTION BUTTONS
               Zero duplication: Underlying artwork is completely clean!
           ══════════════════════════════════════════════════════════ */}
        <div
          className="absolute z-20 flex items-center gap-[1.2vw] pointer-events-auto"
          style={{
            left: '5.2%',
            top: '71.5%',
            maxWidth: '45%',
          }}
        >
          {/* Button 1: EXPLORE COLLECTION (Solid White Luxury Pill) */}
          <Link
            href={hero.ctaPrimary.href}
            className="rounded-full bg-white hover:bg-[#FDFBF7] text-[#16121D] shadow-[0_4px_20px_rgba(0,0,0,0.5)] hover:shadow-[0_4px_30px_rgba(212,175,55,0.7)] flex items-center justify-center gap-[0.55vw] px-[1.4vw] py-[0.75vw] transition-all duration-200 cursor-pointer group hover:scale-[1.03] active:scale-95"
            title={hero.ctaPrimary.label}
          >
            <Crown className="w-[1.1vw] h-[1.1vw] min-w-[14px] min-h-[14px] text-[#16121D] stroke-[2.2] flex-shrink-0" />
            <span className="text-[0.82vw] font-bold tracking-wider uppercase font-sans whitespace-nowrap text-[#16121D]">
              {hero.ctaPrimary.label}
            </span>
            <ArrowRight className="w-[1vw] h-[1vw] min-w-[12px] min-h-[12px] text-[#16121D] stroke-[2.4] group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
          </Link>

          {/* Button 2: DISCOVER YOUR CRYSTAL (Solid Dark Gold-Bordered Luxury Pill) */}
          <Link
            href={hero.ctaSecondary.href}
            className="rounded-full bg-[#0A0512] hover:bg-[#140A22] text-[#F3E5AB] border-[1.5px] border-[#D4AF37] shadow-[0_4px_25px_rgba(0,0,0,0.6)] hover:border-[#FFF1C5] hover:shadow-[0_0_30px_rgba(212,175,55,0.65)] flex items-center justify-center gap-[0.55vw] px-[1.4vw] py-[0.75vw] transition-all duration-200 cursor-pointer group hover:scale-[1.03] active:scale-95"
            title={hero.ctaSecondary.label}
          >
            <Sparkles className="w-[1.1vw] h-[1.1vw] min-w-[14px] min-h-[14px] text-[#D4AF37] stroke-[2.2] flex-shrink-0" />
            <span className="text-[0.82vw] font-bold tracking-wider uppercase font-sans whitespace-nowrap text-[#F3E5AB]">
              {hero.ctaSecondary.label}
            </span>
            <ArrowRight className="w-[1vw] h-[1vw] min-w-[12px] min-h-[12px] text-[#D4AF37] stroke-[2.4] group-hover:translate-x-0.5 transition-transform flex-shrink-0" />
          </Link>
        </div>

        {/* ══════════════════════════════════════════════════════════
            3. SCREEN-READER & SEO SEMANTIC CONTENT (Accessible)
           ══════════════════════════════════════════════════════════ */}
        <div className="sr-only">
          <h1>{hero.titleLine1} {hero.titleLine2}</h1>
          <p>{hero.badge}</p>
          <p>{hero.subtitle}</p>
          <p>{hero.description}</p>
          <a href={hero.ctaPrimary.href}>{hero.ctaPrimary.label}</a>
          <a href={hero.ctaSecondary.href}>{hero.ctaSecondary.label}</a>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════
          4. MOBILE TOUCH BAR (Visible on screens < 640px)
         ══════════════════════════════════════════════════════════ */}
      <div className="sm:hidden flex items-center justify-between gap-3 px-4 py-3 bg-[#0B0514] border-t border-[#D4AF37]/30">
        <Link
          href={hero.ctaPrimary.href}
          className="flex-1 py-2.5 px-3 rounded-full bg-white text-stone-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-transform"
        >
          <Crown className="w-3.5 h-3.5 text-stone-950 stroke-[2.2]" />
          <span className="truncate">Explore Collection</span>
          <ArrowRight className="w-3.5 h-3.5 text-stone-950 stroke-[2.2]" />
        </Link>
        <Link
          href={hero.ctaSecondary.href}
          className="flex-1 py-2.5 px-3 rounded-full bg-black/85 border border-[#D4AF37] text-[#E5C378] font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-transform"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#E5C378]" />
          <span className="truncate">Discover Crystal</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#E5C378]" />
        </Link>
      </div>
    </div>
  );
}
