'use client';

import React, { useState, useEffect } from 'react';
import {
  SlidersHorizontal,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Sparkles,
  Layers,
  RotateCw,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Tag,
  Hash,
  Compass,
  RefreshCw,
  Search,
  Filter,
} from 'lucide-react';
import {
  getSupabaseStoreFilters,
  saveSupabaseStoreFilters,
  resetDefaultStoreFilters,
  DEFAULT_STORE_FILTERS,
} from '../lib/supabase';

export default function AdminFilterManager({ onToast }) {
  const [filters, setFilters] = useState(DEFAULT_STORE_FILTERS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // New Category State
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('');
  const [newCatType, setNewCatType] = useState('sidebar'); // 'ticker_row1' | 'ticker_row2' | 'sidebar'

  // New Option State (keyed by category ID)
  const [activeAddOptionCatId, setActiveAddOptionCatId] = useState(null);
  const [newOptionLabel, setNewOptionLabel] = useState('');
  const [newOptionValue, setNewOptionValue] = useState('');
  const [newOptionCount, setNewOptionCount] = useState('');

  // Editing Category or Option State
  const [editingCatId, setEditingCatId] = useState(null);
  const [editCatName, setEditCatName] = useState('');

  // Load Filters on Mount
  useEffect(() => {
    loadFilters();
  }, []);

  const loadFilters = async () => {
    setLoading(true);
    try {
      const data = await getSupabaseStoreFilters();
      if (data && Array.isArray(data)) {
        setFilters(data);
      }
    } catch (err) {
      console.error('Failed to load store filters:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAll = async (updatedFilters) => {
    setSaving(true);
    try {
      const target = updatedFilters || filters;
      await saveSupabaseStoreFilters(target);
      setFilters(target);
      if (onToast) onToast('Filter matrix synchronized successfully!', 'success');
    } catch (err) {
      if (onToast) onToast('Failed to save filters: ' + err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  // Add Category Handler
  const handleAddCategory = () => {
    if (!newCatName.trim()) {
      if (onToast) onToast('Please enter a category name.', 'error');
      return;
    }

    const slug = (newCatSlug.trim() || newCatName.toLowerCase().replace(/[^a-z0-9]+/g, '-')).replace(/(^-|-$)/g, '');
    const newCategory = {
      id: slug || `cat_${Date.now()}`,
      name: newCatName.trim(),
      slug: slug || `cat_${Date.now()}`,
      type: newCatType,
      isActive: true,
      options: [],
    };

    const next = [...filters, newCategory];
    setFilters(next);
    handleSaveAll(next);

    setNewCatName('');
    setNewCatSlug('');
    setShowAddCategoryModal(false);
    if (onToast) onToast(`Created filter category "${newCategory.name}"!`, 'success');
  };

  // Delete Category Handler
  const handleDeleteCategory = (catId) => {
    const cat = filters.find((f) => f.id === catId);
    if (confirm(`Are you sure you want to remove the entire "${cat?.name || catId}" filter category?`)) {
      const next = filters.filter((f) => f.id !== catId);
      setFilters(next);
      handleSaveAll(next);
      if (onToast) onToast(`Removed filter category "${cat?.name || catId}".`, 'info');
    }
  };

  // Toggle Category Active
  const handleToggleCategoryActive = (catId) => {
    const next = filters.map((cat) => (cat.id === catId ? { ...cat, isActive: !cat.isActive } : cat));
    setFilters(next);
    handleSaveAll(next);
  };

  // Add Option to Category Handler
  const handleAddOption = (catId) => {
    if (!newOptionLabel.trim()) {
      if (onToast) onToast('Please enter an option label.', 'error');
      return;
    }

    const val = (newOptionValue.trim() || newOptionLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')).replace(/(^-|-$)/g, '');
    const newOpt = {
      id: val || `opt_${Date.now()}`,
      label: newOptionLabel.trim(),
      value: val,
      count: newOptionCount ? Number(newOptionCount) : undefined,
      isActive: true,
    };

    const next = filters.map((cat) => {
      if (cat.id === catId) {
        return {
          ...cat,
          options: [...(cat.options || []), newOpt],
        };
      }
      return cat;
    });

    setFilters(next);
    handleSaveAll(next);

    setNewOptionLabel('');
    setNewOptionValue('');
    setNewOptionCount('');
    setActiveAddOptionCatId(null);
    if (onToast) onToast(`Added "${newOpt.label}" to filter category!`, 'success');
  };

  // Delete Option Handler
  const handleDeleteOption = (catId, optId) => {
    const next = filters.map((cat) => {
      if (cat.id === catId) {
        return {
          ...cat,
          options: (cat.options || []).filter((opt) => opt.id !== optId),
        };
      }
      return cat;
    });

    setFilters(next);
    handleSaveAll(next);
    if (onToast) onToast('Removed filter option.', 'info');
  };

  // Toggle Option Active
  const handleToggleOptionActive = (catId, optId) => {
    const next = filters.map((cat) => {
      if (cat.id === catId) {
        return {
          ...cat,
          options: (cat.options || []).map((opt) =>
            opt.id === optId ? { ...opt, isActive: !opt.isActive } : opt
          ),
        };
      }
      return cat;
    });

    setFilters(next);
    handleSaveAll(next);
  };

  // Reset to Defaults
  const handleResetDefaults = async () => {
    if (confirm('Reset all filters to canonical default Energy Intentions, Modalities, Bead Sizes, and Chakras?')) {
      const resetData = await resetDefaultStoreFilters();
      setFilters(resetData.filters || DEFAULT_STORE_FILTERS);
      if (onToast) onToast('Store filters reset to default sacred collection.', 'info');
    }
  };

  // Filter categories by search query
  const displayedFilters = filters.filter((cat) =>
    cat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (cat.options || []).some((opt) => opt.label.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-600 text-xs font-mono uppercase tracking-widest font-semibold">
            <SlidersHorizontal className="w-4 h-4" />
            <span>Storefront Dynamic Filter Matrix</span>
          </div>
          <h2 className="font-serif text-2xl font-bold text-slate-900">
            Specimen Filters &amp; Sacred Attributes
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Add, edit, remove, and reorganize product filters across the customer storefront.
            Changes immediately synchronize with the top dual-tier scrolling ticker, category tags, and the shop sidebar facets.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:text-rose-600 hover:border-rose-200 text-xs font-medium flex items-center gap-2 transition-all cursor-pointer shadow-sm"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddCategoryModal(true)}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-md shadow-amber-500/20 hover:brightness-105 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Filter Category</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="relative flex-1 min-w-[280px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search filter categories or option values…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-300 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 transition-colors shadow-sm"
          />
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Layers className="w-4 h-4 text-amber-600" />
          <span>{filters.length} Categories</span>
          <span className="text-slate-300">•</span>
          <span>{filters.reduce((sum, f) => sum + (f.options?.length || 0), 0)} Total Options</span>
        </div>
      </div>

      {/* Categories Grid */}
      {loading ? (
        <div className="p-12 text-center text-slate-500 flex items-center justify-center gap-3">
          <RefreshCw className="w-5 h-5 text-amber-600 animate-spin" />
          <span>Loading dynamic store filters…</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {displayedFilters.map((category) => (
            <div
              key={category.id}
              className={`p-6 rounded-3xl border transition-all duration-300 bg-white shadow-sm hover:shadow-md ${
                category.isActive
                  ? 'border-slate-200'
                  : 'border-slate-200/60 opacity-70'
              }`}
            >
              {/* Category Header */}
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-serif text-lg font-bold text-slate-900">{category.name}</h3>
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                        category.type === 'ticker_row1'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : category.type === 'ticker_row2'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {category.type === 'ticker_row1'
                        ? 'Ticker Row 1 (Intentions)'
                        : category.type === 'ticker_row2'
                        ? 'Ticker Row 2 (Modalities)'
                        : 'Shop Sidebar Facet'}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono text-slate-500 mt-1">
                    Slug: <span className="text-slate-700">{category.slug || category.id}</span> •{' '}
                    {category.options?.length || 0} active options
                  </p>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleCategoryActive(category.id)}
                    title={category.isActive ? 'Disable Category' : 'Enable Category'}
                    className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                      category.isActive
                        ? 'bg-amber-50 border-amber-200 text-amber-700'
                        : 'bg-slate-100 border-slate-200 text-slate-400'
                    }`}
                  >
                    {category.isActive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(category.id)}
                    title="Delete Category"
                    className="p-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-400 hover:text-rose-600 hover:border-rose-200 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Options Pills List */}
              <div className="py-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600 font-medium">
                  <span>Filter Options &amp; Values:</span>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveAddOptionCatId(activeAddOptionCatId === category.id ? null : category.id)
                    }
                    className="text-[11px] font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Option</span>
                  </button>
                </div>

                {/* Inline Add Option Form */}
                {activeAddOptionCatId === category.id && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 animate-in fade-in duration-200">
                    <div className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                      <span>Add New Filter Option to {category.name}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="Option Label (e.g. 14mm Jumbo)*"
                        value={newOptionLabel}
                        onChange={(e) => {
                          setNewOptionLabel(e.target.value);
                          if (!newOptionValue) {
                            setNewOptionValue(
                              e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
                            );
                          }
                        }}
                        className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                      />
                      <input
                        type="text"
                        placeholder="Value / Slug (e.g. 14mm)"
                        value={newOptionValue}
                        onChange={(e) => setNewOptionValue(e.target.value)}
                        className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                      />
                      <input
                        type="number"
                        placeholder="Specimen Count (Optional)"
                        value={newOptionCount}
                        onChange={(e) => setNewOptionCount(e.target.value)}
                        className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setActiveAddOptionCatId(null)}
                        className="px-3 py-1 rounded-xl bg-white border border-slate-200 text-slate-600 text-xs hover:text-slate-800"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddOption(category.id)}
                        className="px-4 py-1.5 rounded-xl bg-amber-600 text-white font-bold text-xs hover:bg-amber-700 flex items-center gap-1 cursor-pointer shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Save Option</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Options Badges */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {(category.options || []).length === 0 ? (
                    <div className="text-xs text-slate-400 italic py-2">
                      No options defined yet. Click &quot;Add Option&quot; above to create one.
                    </div>
                  ) : (
                    category.options.map((opt) => (
                      <div
                        key={opt.id}
                        className={`inline-flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-full border text-xs font-medium transition-all ${
                          opt.isActive !== false
                            ? 'bg-slate-50 border-slate-200 text-slate-800 hover:border-amber-400 shadow-sm'
                            : 'bg-slate-100 border-slate-200 text-slate-400 line-through'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {typeof opt.count === 'number' && (
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-amber-100 text-amber-800 font-semibold">
                            {opt.count}
                          </span>
                        )}

                        <div className="flex items-center gap-1 pl-1 border-l border-slate-200">
                          <button
                            type="button"
                            onClick={() => handleToggleOptionActive(category.id, opt.id)}
                            title={opt.isActive !== false ? 'Hide Option' : 'Show Option'}
                            className="text-slate-400 hover:text-amber-600 transition-colors cursor-pointer"
                          >
                            {opt.isActive !== false ? (
                              <Eye className="w-3 h-3" />
                            ) : (
                              <EyeOff className="w-3 h-3" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteOption(category.id, opt.id)}
                            title="Remove Option"
                            className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Filter Category Modal */}
      {showAddCategoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5 text-amber-600">
                <Plus className="w-5 h-5" />
                <h3 className="font-serif text-xl font-bold text-slate-900">
                  Add New Filter Category
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddCategoryModal(false)}
                className="p-1.5 rounded-xl bg-slate-100 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Category Name <span className="text-amber-600">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sacred Crystal Shapes, Vedic Astrological Signs"
                  value={newCatName}
                  onChange={(e) => {
                    setNewCatName(e.target.value);
                    if (!newCatSlug) {
                      setNewCatSlug(
                        e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
                      );
                    }
                  }}
                  className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Slug / Unique Identifier
                </label>
                <input
                  type="text"
                  placeholder="e.g. sacred_shapes"
                  value={newCatSlug}
                  onChange={(e) => setNewCatSlug(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Display Location on Customer Storefront
                </label>
                <select
                  value={newCatType}
                  onChange={(e) => setNewCatType(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                >
                  <option value="sidebar">Shop Sidebar Facet &amp; Accordion</option>
                  <option value="ticker_row1">Dual-Tier Ticker Row 1 (Primary Intentions)</option>
                  <option value="ticker_row2">Dual-Tier Ticker Row 2 (Healing Modalities)</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddCategoryModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600 text-xs hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAddCategory}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white font-bold text-xs uppercase tracking-wider hover:brightness-105 active:scale-95 transition-all shadow-md shadow-amber-500/20 cursor-pointer"
              >
                Create Category
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
