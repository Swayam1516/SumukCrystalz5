'use client';

import React, { useEffect, useState } from 'react';
import { BookOpen, Save, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import AdminMediaUploadBox from './AdminMediaUploadBox';
import {
  DEFAULT_BRAND_STORY,
  getAdminBrandStory,
  saveAdminBrandStory,
} from '../lib/supabase';

export default function AdminBrandStoryManager({ onToast }) {
  const [story, setStory] = useState(DEFAULT_BRAND_STORY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [schemaNotice, setSchemaNotice] = useState('');

  const loadStory = async () => {
    setLoading(true);
    setSchemaNotice('');
    try {
      const data = await getAdminBrandStory();
      if (data) setStory(data);
    } catch (err) {
      setSchemaNotice(err?.message || 'Unable to load brand_story table.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStory();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!story.heading.trim() || !story.body_content.trim()) {
      onToast?.('Page heading and main story body are required.', 'error');
      return;
    }

    setSaving(true);
    try {
      const saved = await saveAdminBrandStory(story);
      if (saved) setStory(saved);
      onToast?.('Brand Story saved & published live to Customer Storefront!', 'success');
    } catch (err) {
      onToast?.(err?.message || 'Failed to publish brand story.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const paragraphs = (story.body_content || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-amber-600" />
            Editable Introductory Brand Story (&ldquo;Our Story&rdquo;)
          </h2>
          <p className="text-xs text-slate-500">
            Update headings, multi-paragraph storytelling, founder note, and feature photography synced live to the Customer Storefront &amp; Our Story page.
          </p>
        </div>

        <button
          type="button"
          onClick={loadStory}
          className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer self-start sm:self-auto"
          title="Refresh brand story"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {schemaNotice && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          <strong>Database setup needed:</strong> Run{' '}
          <code className="font-mono font-bold">supabase-admin-storefront-controls.sql</code> in Supabase SQL Editor ({schemaNotice}).
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4"
        >
          <AdminMediaUploadBox
            label="Story Feature Image"
            bucket="brand-assets"
            value={story.hero_image_url}
            onChange={(url) => setStory((s) => ({ ...s, hero_image_url: url }))}
            onToast={onToast}
            maxWidth={1400}
            maxHeight={1400}
            previewClass="h-52 w-full object-cover rounded-2xl border border-slate-200"
          />

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Tagline / Subtitle</label>
            <input
              type="text"
              value={story.subtitle}
              onChange={(e) => setStory((s) => ({ ...s, subtitle: e.target.value }))}
              placeholder="The Story Behind Sumuk Crystalz 5"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Page Heading *</label>
            <input
              type="text"
              required
              value={story.heading}
              onChange={(e) => setStory((s) => ({ ...s, heading: e.target.value }))}
              placeholder="Where Beauty Meets Sacred Intention."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-serif font-bold text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">Main Story Body (Multi-Paragraph) *</label>
              <span className="text-[11px] text-slate-400">Separate paragraphs with a blank line</span>
            </div>
            <textarea
              rows={8}
              required
              value={story.body_content}
              onChange={(e) => setStory((s) => ({ ...s, body_content: e.target.value }))}
              placeholder="Write your brand introduction story..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs leading-relaxed text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Founder / Brand Note</label>
            <textarea
              rows={3}
              value={story.founder_note}
              onChange={(e) => setStory((s) => ({ ...s, founder_note: e.target.value }))}
              placeholder="Personal founder reflection or quote..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs italic text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white text-xs font-bold uppercase tracking-wider shadow-md shadow-amber-500/20 hover:brightness-105 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{saving ? 'Publishing Story...' : 'Save & Publish Story'}</span>
          </button>
        </form>

        {/* Live Storefront Preview */}
        <div className="lg:col-span-5 p-6 rounded-3xl bg-[#F8F6F2] border border-amber-200/80 shadow-sm space-y-4 h-fit">
          <div className="flex items-center justify-between border-b border-amber-200/60 pb-3">
            <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-amber-800 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              Live Storefront Preview
            </span>
          </div>

          {story.hero_image_url && (
            <div className="h-48 w-full rounded-2xl overflow-hidden border border-amber-200/70 shadow-sm">
              <img src={story.hero_image_url} alt={story.heading} className="w-full h-full object-cover" />
            </div>
          )}

          {story.subtitle && (
            <div className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-[10px] font-mono font-bold uppercase tracking-widest">
              {story.subtitle}
            </div>
          )}

          <h3 className="font-serif text-xl font-extrabold text-slate-900 leading-snug">
            {story.heading}
          </h3>

          <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
            {paragraphs.map((p, idx) => (
              <p key={idx}>{p}</p>
            ))}
          </div>

          {story.founder_note && (
            <blockquote className="p-4 rounded-2xl bg-white border-l-4 border-amber-500 text-xs italic text-slate-800 shadow-xs">
              {story.founder_note}
            </blockquote>
          )}
        </div>
      </div>
    </div>
  );
}

