'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight, Quote } from 'lucide-react';
import { DEFAULT_BRAND_STORY, getSupabaseBrandStory } from '../lib/supabase';

export default function BrandStoryPreview() {
  const [story, setStory] = useState(DEFAULT_BRAND_STORY);

  useEffect(() => {
    let mounted = true;
    getSupabaseBrandStory()
      .then((data) => {
        if (mounted && data) setStory(data);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const paragraphs = (story.body_content || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <section
      className="relative z-20 my-12 sm:my-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"
      aria-label="Our Brand Story"
    >
      <div className="rounded-[28px] sm:rounded-[36px] bg-white border border-[#EAE2F2] p-6 sm:p-10 lg:p-12 shadow-[0_18px_50px_rgba(41,36,45,0.06)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-5">
            <div className="relative aspect-[4/5] max-w-md mx-auto rounded-2xl overflow-hidden border-2 border-[#D4AF37]/40 shadow-lg bg-[#F8F6F2]">
              <img
                src={story.hero_image_url || '/images/soumya-profile.jpeg'}
                alt={story.heading}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            {story.subtitle && (
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-sans uppercase tracking-widest text-[#79539B] bg-[#EAE2F2] border border-[#EAE2F2]">
                <Sparkles className="w-3.5 h-3.5 text-[#C8A65E]" />
                <span>{story.subtitle}</span>
              </div>
            )}

            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#29242D] tracking-tight leading-snug">
              {story.heading}
            </h2>

            <div className="space-y-3 text-sm sm:text-base text-[#29242D]/80 leading-relaxed font-sans">
              {paragraphs.slice(0, 2).map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {story.founder_note && (
              <blockquote className="p-4 sm:p-5 rounded-2xl bg-[#F8F6F2] border-l-4 border-[#C8A65E] text-xs sm:text-sm italic text-[#29242D]/90 flex items-start gap-2.5">
                <Quote className="w-4 h-4 text-[#C8A65E] flex-shrink-0 mt-0.5" />
                <span>{story.founder_note}</span>
              </blockquote>
            )}

            <div className="pt-2">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#79539B] hover:bg-[#684587] text-white text-xs font-bold uppercase tracking-wider shadow-sm transition"
              >
                <span>Read Our Full Story</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

