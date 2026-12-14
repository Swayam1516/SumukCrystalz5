'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import AmbientGoldMotes from './AmbientGoldMotes';

/**
 * Shared 3D & Animistic Cover Flow Engine
 * Provides true 1400px 3D perspective, radial cover arc (rotateY ±28deg, translateZ -120px),
 * progressive depth blur, pointer-tracking 3D tilt + radial gold specular sheen on center card,
 * living 4s aura pulse, swipe/drag gesture scrubbing, keyboard arrows, and ambient golden motes.
 */
export default function CoverFlow3DStage({
  items = [],
  currentIndex = 0,
  onIndexChange,
  renderCard,
  getKey,
  loading = false,
  stageHeightClass = 'h-[500px] sm:h-[550px]',
  cardWidthClass = 'w-[288px] sm:w-[340px] md:w-[365px]',
  autoPlayMs = 4200,
  pauseAutoPlay = false,
  ariaLabel = '3D Cover Flow Showcase',
}) {
  const prefersReducedMotion = useReducedMotion();
  const stageRef = useRef(null);
  const [isMobile, setIsMobile] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [swipeImpulse, setSwipeImpulse] = useState(0);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 40, active: false });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const check = () => setIsMobile(window.innerWidth < 640);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  useEffect(() => {
    const onVis = () => setIsTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const total = items.length;

  const triggerNext = useCallback(() => {
    if (total <= 1) return;
    setSwipeImpulse(-12);
    onIndexChange((currentIndex + 1) % total);
  }, [currentIndex, total, onIndexChange]);

  const triggerPrev = useCallback(() => {
    if (total <= 1) return;
    setSwipeImpulse(12);
    onIndexChange((currentIndex - 1 + total) % total);
  }, [currentIndex, total, onIndexChange]);

  const goTo = useCallback(
    (idx) => {
      if (total <= 1) return;
      const diff = idx - currentIndex;
      setSwipeImpulse(diff > 0 ? -10 : 10);
      onIndexChange((idx + total) % total);
    },
    [currentIndex, total, onIndexChange]
  );

  // Auto-advance when idle
  useEffect(() => {
    if (
      !autoPlayMs ||
      pauseAutoPlay ||
      isHovered ||
      isDragging ||
      isTabHidden ||
      prefersReducedMotion ||
      total <= 1
    ) {
      return;
    }
    const timer = setInterval(() => {
      triggerNext();
    }, autoPlayMs);
    return () => clearInterval(timer);
  }, [autoPlayMs, pauseAutoPlay, isHovered, isDragging, isTabHidden, prefersReducedMotion, total, triggerNext]);

  // Keyboard navigation when focused/visible
  useEffect(() => {
    const onKeyDown = (e) => {
      if (pauseAutoPlay || total <= 1) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      const inViewport = rect.top < window.innerHeight && rect.bottom > 0;
      if (!inViewport) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        triggerNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        triggerPrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pauseAutoPlay, total, triggerNext, triggerPrev]);

  const handleCenterPointerMove = (e) => {
    if (isMobile || prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setTilt({
      rotateX: (0.5 - py) * 10,
      rotateY: (px - 0.5) * 12,
      glareX: Math.round(px * 100),
      glareY: Math.round(py * 100),
      active: true,
    });
  };

  const resetCenterTilt = () => {
    setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 40, active: false });
  };

  if (loading) {
    return (
      <div className={`relative w-full py-6 overflow-hidden ${stageHeightClass} flex items-center justify-center gap-6`}>
        {[-1, 0, 1].map((offset) => (
          <div
            key={offset}
            className={`${cardWidthClass} h-[430px] rounded-3xl bg-white/80 border border-[#EAE3D5] p-4 space-y-4 animate-pulse shadow-lg ${
              offset !== 0 ? 'hidden sm:block scale-90 opacity-60' : 'scale-100'
            }`}
          >
            <div className="w-full h-56 rounded-2xl bg-gradient-to-r from-[#EFE8DA] via-[#FAF6EE] to-[#EFE8DA]" />
            <div className="h-4 w-2/3 rounded bg-stone-200" />
            <div className="h-3 w-full rounded bg-stone-100" />
            <div className="h-10 w-full rounded-xl bg-amber-100/70 mt-4" />
          </div>
        ))}
      </div>
    );
  }

  if (!items || items.length === 0) return null;

  return (
    <div
      ref={stageRef}
      aria-label={ariaLabel}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setIsDragging(false);
        resetCenterTilt();
      }}
      className="relative w-full py-6 sm:py-8 overflow-hidden select-none"
      style={{
        perspective: '1400px',
        perspectiveOrigin: '50% 50%',
      }}
    >
      {/* Background Ambient Golden Motes reacting to swipe impulse */}
      <AmbientGoldMotes swipeImpulse={swipeImpulse} />

      {/* Magnetic Left Navigation Arrow (z-30 inside stage bounds) */}
      {total > 1 && (
        <motion.button
          type="button"
          whileHover={prefersReducedMotion ? undefined : { scale: 1.12, x: -2 }}
          whileTap={{ scale: 0.92 }}
          onClick={(e) => {
            e.stopPropagation();
            triggerPrev();
          }}
          className="absolute left-2 sm:left-5 top-1/2 -translate-y-1/2 z-30 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/95 hover:bg-amber-400 border border-[#D4AF37]/60 text-stone-900 shadow-[0_8px_25px_rgba(212,175,55,0.28)] flex items-center justify-center transition-colors backdrop-blur-md cursor-pointer"
          aria-label="Previous slide"
        >
          <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.4]" />
        </motion.button>
      )}

      {/* Magnetic Right Navigation Arrow (z-30 inside stage bounds) */}
      {total > 1 && (
        <motion.button
          type="button"
          whileHover={prefersReducedMotion ? undefined : { scale: 1.12, x: 2 }}
          whileTap={{ scale: 0.92 }}
          onClick={(e) => {
            e.stopPropagation();
            triggerNext();
          }}
          className="absolute right-2 sm:right-5 top-1/2 -translate-y-1/2 z-30 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-white/95 hover:bg-amber-400 border border-[#D4AF37]/60 text-stone-900 shadow-[0_8px_25px_rgba(212,175,55,0.28)] flex items-center justify-center transition-colors backdrop-blur-md cursor-pointer"
          aria-label="Next slide"
        >
          <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.4]" />
        </motion.button>
      )}

      {/* 3D Interactive Gesture Stage */}
      <motion.div
        drag={total > 1 ? 'x' : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.18}
        onDragStart={() => setIsDragging(true)}
        onDragEnd={(_, info) => {
          setIsDragging(false);
          if (info.offset.x < -45 || info.velocity.x < -300) {
            triggerNext();
          } else if (info.offset.x > 45 || info.velocity.x > 300) {
            triggerPrev();
          }
        }}
        className={`relative w-full ${stageHeightClass} flex items-center justify-center touch-pan-y`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {items.map((item, idx) => {
          let diff = (idx - currentIndex + total) % total;
          if (diff > total / 2) diff -= total;

          const isCenter = diff === 0;
          const absDiff = Math.abs(diff);
          if (absDiff > 2) return null;

          let translateXPercent = 0;
          let translateZPx = -120;
          let rotateYDeg = 0;
          let scaleVal = 0.85;
          let opacityVal = 0.88;
          let zIdx = 15;
          let blurPx = 0;

          if (isCenter) {
            translateXPercent = 0;
            translateZPx = isMobile ? 25 : 48;
            rotateYDeg = tilt.active ? tilt.rotateY : 0;
            scaleVal = isMobile ? 1.02 : 1.04;
            opacityVal = 1;
            zIdx = 25;
            blurPx = 0;
          } else if (absDiff === 1) {
            translateXPercent = (diff > 0 ? 1 : -1) * (isMobile ? 50 : 64);
            translateZPx = isMobile ? -80 : -120;
            rotateYDeg = (diff > 0 ? -1 : 1) * (isMobile ? 20 : 28);
            scaleVal = isMobile ? 0.84 : 0.88;
            opacityVal = 0.9;
            zIdx = 18;
            blurPx = 0.9;
          } else {
            translateXPercent = (diff > 0 ? 1 : -1) * (isMobile ? 88 : 110);
            translateZPx = isMobile ? -170 : -240;
            rotateYDeg = (diff > 0 ? -1 : 1) * (isMobile ? 28 : 40);
            scaleVal = isMobile ? 0.7 : 0.74;
            opacityVal = isMobile ? 0.2 : 0.48;
            zIdx = 10;
            blurPx = 2.6;
          }

          const key = getKey ? getKey(item, idx) : item.id || idx;

          return (
            <motion.div
              key={key}
              onClick={() => {
                if (!isCenter) goTo(idx);
              }}
              onMouseMove={isCenter ? handleCenterPointerMove : undefined}
              onMouseLeave={isCenter ? resetCenterTilt : undefined}
              initial={false}
              animate={{
                x: `${translateXPercent}%`,
                z: translateZPx,
                rotateY: rotateYDeg,
                rotateX: isCenter && tilt.active ? tilt.rotateX : 0,
                scale: scaleVal,
                opacity: opacityVal,
              }}
              transition={{
                type: 'spring',
                stiffness: 240,
                damping: 26,
                mass: 0.9,
              }}
              style={{
                zIndex: zIdx,
                transformStyle: 'preserve-3d',
                filter: blurPx > 0 ? `blur(${blurPx}px)` : 'none',
              }}
              className={`absolute ${cardWidthClass} rounded-3xl ${
                isCenter ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              {/* Living 4s Aura Pulse Outer Ring on Active Center Card */}
              <motion.div
                animate={
                  isCenter && !prefersReducedMotion
                    ? {
                        boxShadow: [
                          '0 22px 55px -15px rgba(180,130,40,0.28), 0 0 0 1px rgba(212,175,55,0.45)',
                          '0 26px 68px -12px rgba(212,175,55,0.46), 0 0 0 1.5px rgba(212,175,55,0.75)',
                          '0 22px 55px -15px rgba(180,130,40,0.28), 0 0 0 1px rgba(212,175,55,0.45)',
                        ],
                      }
                    : {
                        boxShadow:
                          '0 15px 35px -10px rgba(0, 0, 0, 0.14), 0 0 0 1px rgba(212, 175, 55, 0.22)',
                      }
                }
                transition={{
                  duration: 4,
                  repeat: isCenter ? Infinity : 0,
                  ease: 'easeInOut',
                }}
                className="relative rounded-3xl overflow-hidden"
              >
                {/* Dynamic Radial Gold Specular Glare on Active Card */}
                {isCenter && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-30 transition-opacity duration-300"
                    style={{
                      opacity: tilt.active ? 1 : 0,
                      background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255, 226, 138, 0.24), transparent 56%)`,
                    }}
                  />
                )}

                {renderCard(item, { isCenter, idx })}
              </motion.div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Pagination Dots */}
      {total > 1 && (
        <div className="flex items-center justify-center gap-2 mt-4 relative z-20" role="tablist">
          {items.map((item, dotIdx) => (
            <button
              key={getKey ? getKey(item, dotIdx) : dotIdx}
              type="button"
              onClick={() => goTo(dotIdx)}
              role="tab"
              aria-selected={currentIndex === dotIdx}
              aria-label={`Go to slide ${dotIdx + 1}`}
              className={`transition-all duration-300 rounded-full cursor-pointer ${
                currentIndex === dotIdx
                  ? 'w-8 h-2 bg-gradient-to-r from-amber-500 to-amber-600 shadow-[0_2px_8px_rgba(212,175,55,0.6)]'
                  : 'w-2 h-2 bg-stone-300 hover:bg-stone-400'
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

