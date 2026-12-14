'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, ShieldCheck, Star } from 'lucide-react';
import { DEFAULT_SERVICES_SLIDESHOW } from '../data/servicesSlideshowData';
import { getSupabaseServices } from '../lib/supabase';
import CoverFlow3DStage from './coverflow/CoverFlow3DStage';
import CoverFlowMediaImage from './coverflow/CoverFlowMediaImage';
import ServiceBookingDrawer from './coverflow/ServiceBookingDrawer';

export default function Services3DCoverFlow({ className = '', onSelectService = null }) {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [activeDrawerService, setActiveDrawerService] = useState(null);

  const loadServicesData = useCallback(async () => {
    setLoading(true);
    try {
      const liveServices = await getSupabaseServices();
      if (Array.isArray(liveServices) && liveServices.length > 0) {
        const merged = liveServices
          .filter((s) => s.is_active !== false && s.status !== 'currently unavailable')
          .map((s) => {
            const slideMatch = DEFAULT_SERVICES_SLIDESHOW.find((d) => d.id === s.id);
            return {
              ...(slideMatch || {}),
              ...s,
              image: s.image_url || s.image || slideMatch?.image || '/assets/services/crystal-therapy.png',
              image_url: s.image_url || s.image || slideMatch?.image || '/assets/services/crystal-therapy.png',
              shortDescription: s.shortDescription || s.tagline || s.description,
              priceDisplay:
                s.price === null || s.price === undefined
                  ? 'Contact for Pricing'
                  : s.priceDisplay || `₹${Number(s.price).toLocaleString('en-IN')}`,
            };
          });
        if (merged.length > 0) {
          setServices(merged);
          setLoading(false);
          return;
        }
      }
    } catch (_) {}

    setServices(DEFAULT_SERVICES_SLIDESHOW);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadServicesData();
    const onUpdated = () => loadServicesData();
    window.addEventListener('sumuk-services-slideshow-updated', onUpdated);
    return () => window.removeEventListener('sumuk-services-slideshow-updated', onUpdated);
  }, [loadServicesData]);

  const handleExploreService = (service, e) => {
    e?.stopPropagation();
    if (onSelectService) {
      onSelectService(service);
      return;
    }
    setActiveDrawerService(service);
  };

  return (
    <section
      className={`w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative select-none ${className}`}
      aria-label="Sumuk Crystalz 3D Cover Flow Services Slideshow"
    >
      {/* Section Header */}
      <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-10 space-y-3">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-900 shadow-xs">
          <Sparkles className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
          <span className="text-[11px] font-mono tracking-widest uppercase font-bold">
            Interactive 3D Sanctuary Cover Flow
          </span>
        </div>
        <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#1F1A15] tracking-tight leading-tight">
          Sacred Metaphysical &amp; <br />
          <span className="text-[#B45309]">Holistic Healing Services.</span>
        </h2>
        <p className="text-xs sm:text-sm text-[#5C5245] leading-relaxed max-w-2xl mx-auto font-sans-ui">
          Browse through our sacred consultations and sound-attuned therapies in genuine 3D perspective.
          Click any card to center it or explore complete session details.
        </p>
      </div>

      {/* 3D Animistic Cover Flow Stage */}
      <CoverFlow3DStage
        items={services}
        currentIndex={currentIndex}
        onIndexChange={setCurrentIndex}
        loading={loading}
        stageHeightClass="h-[560px] sm:h-[600px]"
        cardWidthClass="w-[295px] sm:w-[350px] md:w-[375px]"
        autoPlayMs={4500}
        pauseAutoPlay={activeDrawerService !== null}
        getKey={(s, idx) => s.id || `svc-${idx}`}
        ariaLabel="Sacred Metaphysical and Holistic Healing Services Cover Flow"
        renderCard={(service, { isCenter, idx }) => {
          const servId = service.id || `svc-${idx}`;
          const servImg = service.image_url || service.image || '/assets/services/crystal-therapy.png';
          const servTitle = service.title || service.name;
          const servDesc = service.shortDescription || service.description;
          const servBadge = service.badge || 'HOLISTIC HEALING';
          const servPrice =
            service.price === null || service.price === undefined
              ? 'Contact for Pricing'
              : service.priceDisplay || `₹${Number(service.price).toLocaleString('en-IN')}`;

          return (
            <div className="bg-white/95 backdrop-blur-xl rounded-3xl overflow-hidden border border-[#EAE3D5] flex flex-col justify-between h-[520px] sm:h-[550px]">
              {/* Top Image Box with Shimmer + onError Fallback */}
              <div className="relative h-[230px] sm:h-[250px] w-full overflow-hidden flex-shrink-0">
                <CoverFlowMediaImage
                  src={servImg}
                  fallbackSrc="/assets/services/crystal-therapy.png"
                  alt={servTitle}
                  className={isCenter ? 'hover:scale-105 transition-transform duration-700' : ''}
                />

                <div className="absolute top-3.5 left-3.5 z-10">
                  <span className="px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-stone-950 text-[10px] font-mono font-extrabold uppercase tracking-wider shadow-md">
                    {servBadge}
                  </span>
                </div>

                <div className="absolute top-3.5 right-3.5 px-2.5 py-1 rounded-full bg-stone-900/85 backdrop-blur-md text-emerald-300 text-[10px] font-mono font-bold border border-emerald-400/40 shadow-sm flex items-center gap-1.5 z-10">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>ONLINE &amp; IN-PERSON</span>
                </div>

                <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-full bg-stone-900/85 backdrop-blur-md border border-amber-400/40 text-amber-300 text-[10px] font-mono font-semibold flex items-center gap-1 shadow-md z-10">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  <span>USUI REIKI MASTER</span>
                </div>
              </div>

              {/* Card Details */}
              <div className="p-4 sm:p-5 flex flex-col justify-between flex-1 bg-white">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1 text-amber-500">
                      <div className="flex items-center">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star key={s} className="w-3 h-3 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      <span className="text-[11px] font-bold text-stone-800">5.0</span>
                    </div>

                    <span className="text-[10px] font-mono font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 truncate max-w-[165px]">
                      {service.duration || '45 mins'}
                    </span>
                  </div>

                  {/* Clean 2-Line Title Wrap */}
                  <h3
                    onClick={(e) => isCenter && handleExploreService(service, e)}
                    className={`font-editorial text-base sm:text-lg font-bold text-[#1F1A15] leading-snug line-clamp-2 min-h-[2.75rem] ${
                      isCenter ? 'hover:text-[#B45309] transition-colors cursor-pointer' : ''
                    }`}
                    title={servTitle}
                  >
                    {servTitle}
                  </h3>

                  <p className="text-xs text-[#5C5245] leading-relaxed line-clamp-2 font-sans-ui">
                    {servDesc}
                  </p>
                </div>

                {/* Standardized Footer Height (`min-h-[64px]`) + Living Aura CTA */}
                <div className="pt-3 mt-2 border-t border-[#EAE3D5] min-h-[64px] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono text-stone-400 block uppercase tracking-wider">
                      Consultation
                    </span>
                    <span className="font-serif text-sm font-bold text-amber-800 block truncate max-w-[140px]">
                      {servPrice}
                    </span>
                  </div>

                  <motion.button
                    type="button"
                    layoutId={`service-drawer-${servId}`}
                    animate={
                      isCenter
                        ? {
                            scale: [1, 1.03, 1],
                            boxShadow: [
                              '0 4px 12px rgba(212,175,55,0.25)',
                              '0 6px 20px rgba(212,175,55,0.55)',
                              '0 4px 12px rgba(212,175,55,0.25)',
                            ],
                          }
                        : undefined
                    }
                    transition={{ duration: 4, repeat: isCenter ? Infinity : 0, ease: 'easeInOut' }}
                    onClick={(e) => handleExploreService(service, e)}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:from-amber-500 hover:to-amber-600 active:scale-95 text-stone-950 font-bold font-mono text-[11px] uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer flex-shrink-0"
                    title="Explore full service details and book session"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>EXPLORE SERVICE</span>
                  </motion.button>
                </div>
              </div>
            </div>
          );
        }}
      />

      {/* Interactive Framer Motion Shared-Layout Service Booking Drawer */}
      <ServiceBookingDrawer
        service={activeDrawerService}
        onClose={() => setActiveDrawerService(null)}
      />
    </section>
  );
}
