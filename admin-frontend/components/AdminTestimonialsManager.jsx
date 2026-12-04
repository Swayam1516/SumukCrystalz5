'use client';

import React, { useEffect, useState } from 'react';
import {
  Star,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  Edit3,
  Save,
  X,
  MessageSquareQuote,
} from 'lucide-react';
import AdminMediaUploadBox from './AdminMediaUploadBox';
import {
  getAdminTestimonials,
  saveAdminTestimonial,
  toggleAdminTestimonial,
  deleteAdminTestimonial,
} from '../lib/supabase';

const EMPTY_TESTIMONIAL = {
  id: null,
  customer_name: '',
  category: 'Product',
  description: '',
  rating: 5,
  photo_url: '',
  is_visible: true,
};

export default function AdminTestimonialsManager({ onToast }) {
  const [testimonials, setTestimonials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_TESTIMONIAL);
  const [schemaNotice, setSchemaNotice] = useState('');

  const loadTestimonials = async () => {
    setLoading(true);
    setSchemaNotice('');
    try {
      const list = await getAdminTestimonials();
      setTestimonials(list);
    } catch (err) {
      setSchemaNotice(err?.message || 'Unable to load testimonials table.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTestimonials();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.customer_name.trim() || !form.description.trim()) {
      onToast?.('Customer name and review description are required.', 'error');
      return;
    }

    setSaving(true);
    try {
      await saveAdminTestimonial(form);
      onToast?.(form.id ? 'Customer testimonial updated.' : 'Customer testimonial added.', 'success');
      setForm(EMPTY_TESTIMONIAL);
      await loadTestimonials();
    } catch (err) {
      onToast?.(err?.message || 'Failed to save customer testimonial.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (item) => {
    try {
      const updated = await toggleAdminTestimonial(item.id, !item.is_visible);
      setTestimonials((prev) => prev.map((t) => (t.id === item.id ? updated : t)));
      onToast?.(
        updated.is_visible
          ? `Testimonial from "${updated.customer_name}" is now visible.`
          : `Testimonial from "${updated.customer_name}" hidden.`,
        'success'
      );
    } catch (err) {
      onToast?.(err?.message || 'Failed to update visibility.', 'error');
    }
  };

  const handleDelete = async (item) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Delete testimonial from "${item.customer_name}"?`)
    ) {
      return;
    }
    try {
      await deleteAdminTestimonial(item.id);
      setTestimonials((prev) => prev.filter((t) => t.id !== item.id));
      if (form.id === item.id) setForm(EMPTY_TESTIMONIAL);
      onToast?.('Testimonial deleted.', 'success');
    } catch (err) {
      onToast?.(err?.message || 'Failed to delete testimonial.', 'error');
    }
  };

  const visibleCount = testimonials.filter((t) => t.is_visible).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
            Customer Testimonials Manager
          </h2>
          <p className="text-xs text-slate-500">
            Upload customer photos, WhatsApp proof screenshots, ratings, and stories synced directly to the Customer Storefront.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-mono font-bold text-emerald-700">
            {visibleCount} Visible on Storefront
          </span>
          <button
            type="button"
            onClick={loadTestimonials}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
            title="Refresh testimonials"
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
        {/* Upload / Add Testimonial Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4 h-fit"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-serif font-bold text-slate-900 flex items-center gap-2">
              <MessageSquareQuote className="w-4 h-4 text-amber-600" />
              {form.id ? 'Edit Customer Testimonial' : 'Add Customer Testimonial'}
            </h3>
            {form.id && (
              <button
                type="button"
                onClick={() => setForm(EMPTY_TESTIMONIAL)}
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Cancel
              </button>
            )}
          </div>

          <AdminMediaUploadBox
            label="Customer Photo / Product Photo / WhatsApp Proof"
            bucket="testimonials"
            value={form.photo_url}
            onChange={(url) => setForm((f) => ({ ...f, photo_url: url }))}
            onToast={onToast}
            maxWidth={1200}
            maxHeight={1200}
            previewClass="h-44 w-full object-contain bg-slate-50 rounded-2xl border border-slate-200"
          />

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Customer Name *</label>
            <input
              type="text"
              required
              value={form.customer_name}
              onChange={(e) => setForm((f) => ({ ...f, customer_name: e.target.value }))}
              placeholder="e.g. Ananya Deshmukh"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Category / Tag</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-amber-500"
              >
                <option value="Product">Product</option>
                <option value="Service">Service</option>
                <option value="Consultation">Consultation</option>
                <option value="WhatsApp Feedback">WhatsApp Feedback</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Star Rating (1–5)</label>
              <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, rating: star }))}
                    className="cursor-pointer p-0.5"
                    aria-label={`${star} star rating`}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        star <= form.rating
                          ? 'text-amber-500 fill-amber-500'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-auto text-xs font-mono font-bold text-slate-700">{form.rating}/5</span>
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">
              Testimonial Description / Review Text *
            </label>
            <textarea
              rows={4}
              required
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Write the verified customer testimonial..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-slate-800">Visible on Storefront</div>
              <div className="text-[11px] text-slate-500">Display in Customer Testimonials carousel</div>
            </div>
            <input
              type="checkbox"
              checked={form.is_visible}
              onChange={(e) => setForm((f) => ({ ...f, is_visible: e.target.checked }))}
              className="w-4 h-4 accent-emerald-600 cursor-pointer"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white text-xs font-bold uppercase tracking-wider shadow-md shadow-amber-500/20 hover:brightness-105 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : form.id ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : form.id ? 'Update Testimonial' : 'Publish Testimonial'}</span>
          </button>
        </form>

        {/* Live Preview Grid */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
          {loading ? (
            <div className="sm:col-span-2 p-12 rounded-3xl bg-white border border-slate-200 text-center text-xs text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-amber-600 mx-auto mb-2" />
              Loading customer testimonials...
            </div>
          ) : testimonials.length === 0 ? (
            <div className="sm:col-span-2 p-12 rounded-3xl bg-white border border-slate-200 text-center space-y-2">
              <Star className="w-8 h-8 text-amber-300 mx-auto" />
              <h4 className="text-sm font-serif font-bold text-slate-800">No Custom Testimonials Yet</h4>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Add verified customer photos or WhatsApp feedback screenshots using the form to showcase them live on your storefront.
              </p>
            </div>
          ) : (
            testimonials.map((item) => (
              <div
                key={item.id}
                className={`p-5 rounded-3xl bg-white border shadow-sm flex flex-col justify-between space-y-4 ${
                  item.is_visible ? 'border-emerald-200' : 'border-slate-200 opacity-80'
                }`}
              >
                <div className="space-y-3">
                  {item.photo_url && (
                    <div className="h-44 w-full rounded-2xl overflow-hidden bg-slate-50 border border-slate-200">
                      <img
                        src={item.photo_url}
                        alt={item.customer_name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                      {item.category || 'Product'}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: Number(item.rating || 5) }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-serif font-bold text-slate-900">{item.customer_name}</h4>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-4 leading-relaxed">
                      &ldquo;{item.description}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => handleToggleVisibility(item)}
                    className={`flex-1 py-2 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1 cursor-pointer ${
                      item.is_visible
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {item.is_visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{item.is_visible ? 'Visible' : 'Hidden'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm(item)}
                    className="px-3 py-2 rounded-xl text-[11px] font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                    title="Edit testimonial"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="px-3 py-2 rounded-xl text-[11px] font-bold border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                    title="Delete testimonial"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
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

