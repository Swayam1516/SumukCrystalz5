'use client';

import React, { useEffect, useRef } from 'react';

/**
 * Low-CPU Ambient Golden Motes Canvas
 * Drifts warm gold particles behind Cover Flow carousels and reacts subtly to swipe velocity.
 */
export default function AmbientGoldMotes({ swipeImpulse = 0, className = '' }) {
  const canvasRef = useRef(null);
  const impulseRef = useRef(0);

  useEffect(() => {
    if (Math.abs(swipeImpulse) > 0) {
      impulseRef.current = Math.max(-18, Math.min(18, swipeImpulse));
    }
  }, [swipeImpulse]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof window === 'undefined') return;

    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = null;
    let width = 0;
    let height = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : 520;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const moteCount = 30;
    const motes = Array.from({ length: moteCount }, () => ({
      x: Math.random() * (width || 900),
      y: Math.random() * (height || 500),
      r: 1.1 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -0.15 - Math.random() * 0.28,
      alpha: 0.22 + Math.random() * 0.48,
      phase: Math.random() * Math.PI * 2,
    }));

    const render = (time) => {
      ctx.clearRect(0, 0, width, height);
      impulseRef.current *= 0.93;
      const driftBoost = impulseRef.current;

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.x += m.vx + driftBoost * 0.22 * (m.r * 0.45);
        m.y += m.vy;

        if (m.x < -10) m.x = width + 10;
        if (m.x > width + 10) m.x = -10;
        if (m.y < -10) {
          m.y = height + 10;
          m.x = Math.random() * width;
        }

        const twinkle = 0.72 + 0.28 * Math.sin(time * 0.002 + m.phase);
        const alpha = m.alpha * twinkle;

        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(212, 175, 55, ${alpha.toFixed(3)})`;
        ctx.fill();

        if (m.r > 2.2) {
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r * 2.1, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(246, 215, 138, ${(alpha * 0.22).toFixed(3)})`;
          ctx.fill();
        }
      }

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => {
      window.removeEventListener('resize', resize);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`absolute inset-0 w-full h-full pointer-events-none select-none ${className}`}
    />
  );
}

