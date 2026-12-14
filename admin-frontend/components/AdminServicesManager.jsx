'use client';

import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Plus,
  Edit3,
  Trash2,
  Loader2,
  Save,
  X,
  Eye,
  EyeOff,
  Clock,
  RefreshCw,
} from 'lucide-react';
import AdminMediaUploadBox from './AdminMediaUploadBox';
import {
  getAdminServicesFull,
  saveAdminService,
  toggleAdminService,
  deleteAdminService,
} from '../lib/supabase';

const EMPTY_SERVICE = {
  id: null,
  title: '',
  description: '',
  price: '1500',
  contact_for_pricing: false,
  duration: '45 mins • Online/In-Person',
  category: 'holistic',
  image_url: '',
  is_active: true,
  display_order: 0,
};

export default function AdminServicesManager({ onToast, onServicesUpdated }) {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_SERVICE);
  const [schemaNotice, setSchemaNotice] = useState('');

  const loadServices = async () => {
    setLoading(true);
    setSchemaNotice('');
    try {
      const list = await getAdminServicesFull();
      setServices(list);
      onServicesUpdated?.(list);
    } catch (err) {
      setSchemaNotice(err?.message || 'Unable to load services table.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadServices();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      onToast?.('Service title is required.', 'error');
      return;
    }

    setSaving(true);
    try {
      await saveAdminService(form);
      onToast?.(form.id ? 'Service updated and synced.' : 'New service added and synced.', 'success');
      setForm(EMPTY_SERVICE);
      await loadServices();
    } catch (err) {
      onToast?.(err?.message || 'Failed to save service.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (service) => {
    const isContactPricing = service.price === null || service.price === undefined || service.price === '';
    setForm({
      id: service.id,
      title: service.title || service.name || '',
      description: service.description || '',
      price: isContactPricing ? '' : String(service.price),
      contact_for_pricing: isContactPricing,
      duration: service.duration || '45 mins • Online/In-Person',
      category: service.category || 'holistic',
      image_url: service.image_url || '',
      is_active: service.is_active !== false,
      display_order: Number(service.display_order || 0),
    });
  };

  const handleToggle = async (service) => {
    try {
      const nextActive = !(service.is_active !== false);
      const updated = await toggleAdminService(service.id, nextActive);
      setServices((prev) =>
        prev.map((s) => (s.id === service.id ? { ...updated, is_active: nextActive } : s))
      );
      onToast?.(
        nextActive ? `"${service.title}" is now visible on storefront.` : `"${service.title}" hidden from storefront.`,
        'success'
      );
    } catch (err) {
      onToast?.(err?.message || 'Failed to toggle service visibility.', 'error');
    }
  };

  const handleDelete = async (service) => {
    if (typeof window !== 'undefined' && !window.confirm(`Delete service "${service.title || service.name}"?`)) return;
    try {
      await deleteAdminService(service.id);
      setServices((prev) => prev.filter((s) => s.id !== service.id));
      if (form.id === service.id) setForm(EMPTY_SERVICE);
      onToast?.('Service removed.', 'success');
    } catch (err) {
      onToast?.(err?.message || 'Failed to delete service.', 'error');
    }
  };

  const activeCount = services.filter((s) => s.is_active !== false).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-600" />
            Dynamic Holistic Services Manager
          </h2>
          <p className="text-xs text-slate-500">
            Add, edit, price, upload imagery, and toggle live storefront visibility for crystal &amp; healing services.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-xs font-mono font-bold text-purple-700">
            {activeCount} / {services.length} Visible
          </span>
          <button
            type="button"
            onClick={loadServices}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
            title="Refresh services"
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
        {/* Add / Edit Service Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4 h-fit"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-serif font-bold text-slate-900 flex items-center gap-2">
              <Plus className="w-4 h-4 text-amber-600" />
              {form.id ? 'Edit Service' : 'Add New Service'}
            </h3>
            {form.id && (
              <button
                type="button"
                onClick={() => setForm(EMPTY_SERVICE)}
                className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Cancel Edit
              </button>
            )}
          </div>

          <AdminMediaUploadBox
            label="Service Image"
            bucket="service-images"
            value={form.image_url}
            onChange={(url) => setForm((f) => ({ ...f, image_url: url }))}
            onToast={onToast}
            maxWidth={1200}
            maxHeight={1200}
          />

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Service Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Crystal Consultation, Vastu Grid Setup"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Description *</label>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Describe what customers receive during this session..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <label className="flex items-center justify-between text-xs font-semibold text-slate-800 cursor-pointer">
              <span>Contact for Pricing (Custom Quote)</span>
              <input
                type="checkbox"
                checked={form.contact_for_pricing}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    contact_for_pricing: e.target.checked,
                    price: e.target.checked ? '' : f.price || '1500',
                  }))
                }
                className="w-4 h-4 accent-amber-600 cursor-pointer"
              />
            </label>

            {!form.contact_for_pricing && (
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">Price (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                  placeholder="1500"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono font-bold text-amber-700 focus:outline-none focus:border-amber-500"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Duration / Format</label>
              <input
                type="text"
                value={form.duration}
                onChange={(e) => setForm((f) => ({ ...f, duration: e.target.value }))}
                placeholder="45 mins • Online/In-Person"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-amber-500"
              >
                <option value="holistic">Holistic &amp; Crystal</option>
                <option value="energy">Energy Healing</option>
                <option value="readings">Tarot &amp; Readings</option>
                <option value="vastu">Vastu &amp; Space Grids</option>
                <option value="bespoke">Bespoke Curation</option>
              </select>
            </div>
          </div>

          <label className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
            <div>
              <div className="text-xs font-bold text-slate-800">Active / Visible on Storefront</div>
              <div className="text-[11px] text-slate-500">Shown in Customer Services section &amp; page</div>
            </div>
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
              className="w-4 h-4 accent-emerald-600 cursor-pointer"
            />
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white text-xs font-bold uppercase tracking-wider shadow-md shadow-amber-500/20 hover:brightness-105 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : form.id ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{saving ? 'Saving...' : form.id ? 'Update Service' : 'Add Service'}</span>
          </button>
        </form>

        {/* Services List */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
          {loading ? (
            <div className="sm:col-span-2 p-12 rounded-3xl bg-white border border-slate-200 text-center text-xs text-slate-500">
              <Loader2 className="w-6 h-6 animate-spin text-amber-600 mx-auto mb-2" />
              Loading services...
            </div>
          ) : services.length === 0 ? (
            <div className="sm:col-span-2 p-12 rounded-3xl bg-white border border-slate-200 text-center text-xs text-slate-500">
              No services found in database yet. Use the form on the left to add your first service.
            </div>
          ) : (
            services.map((service) => {
              const active = service.is_active !== false;
              const priceLabel =
                service.price !== null && service.price !== undefined && service.price !== ''
                  ? `₹${Number(service.price).toLocaleString('en-IN')}`
                  : 'Contact for Pricing';

              return (
                <div
                  key={service.id}
                  className={`p-5 rounded-3xl bg-white border shadow-sm flex flex-col justify-between space-y-4 ${
                    active ? 'border-emerald-200' : 'border-slate-200 opacity-80'
                  }`}
                >
                  <div className="space-y-3">
                    {service.image_url && (
                      <div className="h-36 w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                        <img
                          src={service.image_url}
                          alt={service.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200">
                        {priceLabel}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                          active
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {active ? 'Visible' : 'Hidden'}
                      </span>
                    </div>

                    <div>
                      <h4 className="text-sm font-serif font-bold text-slate-900">
                        {service.title || service.name}
                      </h4>
                      <p className="text-xs text-slate-600 line-clamp-3 mt-1">
                        {service.description || service.tagline}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span>{service.duration || service.format || '45 mins • Online/In-Person'}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleToggle(service)}
                      className={`flex-1 py-2 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{active ? 'Active' : 'Enable'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEdit(service)}
                      className="px-3 py-2 rounded-xl text-[11px] font-bold border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                      title="Edit service"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(service)}
                      className="px-3 py-2 rounded-xl text-[11px] font-bold border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                      title="Delete service"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

