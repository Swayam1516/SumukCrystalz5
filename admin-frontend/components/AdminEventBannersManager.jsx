'use client';

import React, { useEffect, useState } from 'react';
import {
  Image as ImageIcon,
  Plus,
  Edit3,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  Sparkles,
  ExternalLink,
  RefreshCw,
  Save,
  X,
} from 'lucide-react';
import AdminMediaUploadBox from './AdminMediaUploadBox';
import {
  getAdminEventBanners,
  saveAdminEventBanner,
  toggleAdminEventBanner,
  deleteAdminEventBanner,
} from '../lib/supabase';

const EMPTY_FORM = {
  id: null,
  event_name: '',
  title: '',
  subtitle: '',
  cta_label: 'Explore Collection',
  cta_link: '/shop',
  image_url: '',
  is_active: true,
  display_order: 0,
};

export default function AdminEventBannersManager({ onToast }) {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [schemaNotice, setSchemaNotice] = useState('');

  const loadBanners = async () => {
    setLoading(true);
    setSchemaNotice('');
    try {
      const list = await getAdminEventBanners();
      setBanners(list);
    } catch (err) {
      setSchemaNotice(err?.message || 'Unable to load event_banners table.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBanners();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      onToast?.('Event headline title is required.', 'error');
      return;
    }
    if (!form.image_url.trim()) {
      onToast?.('Please upload a banner image or provide an image URL.', 'error');
      return;
    }

    setSaving(true);
    try {
      await saveAdminEventBanner(form);
      onToast?.(form.id ? 'Event banner updated.' : 'New event banner published.', 'success');
      setForm(EMPTY_FORM);
      await loadBanners();
    } catch (err) {
      onToast?.(err?.message || 'Failed to save event banner.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (banner) => {
    try {
      const updated = await toggleAdminEventBanner(banner.id, !banner.is_active);
      setBanners((prev) => prev.map((b) => (b.id === banner.id ? updated : b)));
      onToast?.(
        updated.is_active ? `"${updated.title}" is now ACTIVE on storefront.` : `"${updated.title}" paused.`,
        'success'
      );
    } catch (err) {
      onToast?.(err?.message || 'Failed to toggle banner status.', 'error');
    }
  };

  const handleDelete = async (banner) => {
    if (typeof window !== 'undefined' && !window.confirm(`Delete event banner "${banner.title}"?`)) return;
    try {
      await deleteAdminEventBanner(banner.id);
      setBanners((prev) => prev.filter((b) => b.id !== banner.id));
      if (form.id === banner.id) setForm(EMPTY_FORM);
      onToast?.('Event banner deleted.', 'success');
    } catch (err) {
      onToast?.(err?.message || 'Failed to delete banner.', 'error');
    }
  };

  const activeCount = banners.filter((b) => b.is_active).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-amber-600" />
            Event-Based Dynamic Storefront Banners
          </h2>
          <p className="text-xs text-slate-500">
            Upload festival, launch, and campaign banners synced live to the Customer Storefront hero carousel.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-mono font-bold text-emerald-700">
            {activeCount} Active on Storefront
          </span>
          <button
            type="button"
            onClick={loadBanners}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
            title="Refresh banners"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {schemaNotice && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          <strong>Database setup needed:</strong> Run{' '}
          <code className="font-mono font-bold">supabase-admin-storefront-controls.sql</code> in Supabase SQL Editor ({schemaNotice}).
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Card */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4 h-fit"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-serif font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-600" />
              {form.id ? 'Edit Event Banner' : 'Create Event Banner'}
            </h3>
            {form.id && (
              <button
                type="button"
                onClick={() => setForm(EMPTY_FORM)}
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Cancel Edit
              </button>
            )}
          </div>

          <AdminMediaUploadBox
            label="Banner Artwork (16:9 recommended)"
            bucket="store-banners"
            value={form.image_url}
            onChange={(url) => setForm((f) => ({ ...f, image_url: url }))}
            onToast={onToast}
            maxWidth={1920}
            maxHeight={1080}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Event Tag / Occasion</label>
              <input
                type="text"
                value={form.event_name}
                onChange={(e) => setForm((f) => ({ ...f, event_name: e.target.value }))}
                placeholder="e.g. Diwali Sale, Akshaya Tritiya"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Display Order</label>
              <input
                type="number"
                value={form.display_order}
                onChange={(e) => setForm((f) => ({ ...f, display_order: Number(e.target.value) }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Banner Headline Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Sacred Diwali Abundance Drop"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Subtitle (Optional)</label>
            <input
              type="text"
              value={form.subtitle}
              onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
              placeholder="e.g. Complimentary Vedic sound attunement on consecrated crystals"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">CTA Button Label</label>
              <input
                type="text"
                value={form.cta_label}
                onChange={(e) => setForm((f) => ({ ...f, cta_label: e.target.value }))}
                placeholder="Explore Collection"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">CTA Link</label>
              <input
                type="text"
                value={form.cta_link}
                onChange={(e) => setForm((f) => ({ ...f, cta_link: e.target.value }))}
                placeholder="/shop"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-slate-800">Active on Customer Storefront</div>
              <div className="text-[11px] text-slate-500">Show immediately in landing hero slider</div>
            </div>
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              className="w-4 h-4 accent-amber-600 cursor-pointer"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white text-xs font-bold uppercase tracking-wider shadow-md shadow-amber-500/20 hover:brightness-105 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : form.id ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : form.id ? 'Update Event Banner' : 'Publish Event Banner'}</span>
          </button>
        </form>

        {/* Active / Scheduled List */}
        <div className="lg:col-span-7 space-y-4">
          {loading ? (
            <div className="p-12 rounded-3xl bg-white border border-slate-200 text-center text-xs text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-amber-600 mx-auto mb-2" />
              Loading event banners...
            </div>
          ) : banners.length === 0 ? (
            <div className="p-12 rounded-3xl bg-white border border-slate-200 text-center space-y-2">
              <ImageIcon className="w-8 h-8 text-slate-300 mx-auto" />
              <h4 className="text-sm font-serif font-bold text-slate-800">No Event Banners Uploaded Yet</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                While no event banner is active, the Customer Storefront gracefully displays the default Ganesha Sanctuary hero.
              </p>
            </div>
          ) : (
            banners.map((banner) => (
              <div
                key={banner.id}
                className={`p-4 rounded-3xl bg-white border shadow-sm flex flex-col sm:flex-row gap-4 items-start sm:items-center transition ${
                  banner.is_active ? 'border-emerald-200' : 'border-slate-200 opacity-85'
                }`}
              >
                <div className="w-full sm:w-44 h-28 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex-shrink-0">
                  <img
                    src={banner.image_url}
                    alt={banner.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {banner.event_name && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200">
                        {banner.event_name}
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                        banner.is_active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {banner.is_active ? 'Active' : 'Paused'}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">Order #{banner.display_order || 0}</span>
                  </div>
                  <h4 className="text-sm font-serif font-bold text-slate-900 truncate">{banner.title}</h4>
                  {banner.subtitle && (
                    <p className="text-xs text-slate-600 line-clamp-2">{banner.subtitle}</p>
                  )}
                  <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                    <ExternalLink className="w-3 h-3" />
                    <span>
                      {banner.cta_label || 'Explore'} &rarr; {banner.cta_link || '/shop'}
                    </span>
                  </div>
                </div>

                <div className="flex sm:flex-col gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => handleToggleActive(banner)}
                    className={`flex-1 sm:flex-none px-3 py-1.5 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1 cursor-pointer transition ${
                      banner.is_active
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {banner.is_active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{banner.is_active ? 'Active' : 'Enable'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm(banner)}
                    className="flex-1 sm:flex-none px-3 py-1.5 rounded-xl text-[11px] font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(banner)}
                    className="flex-1 sm:flex-none px-3 py-1.5 rounded-xl text-[11px] font-bold border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

