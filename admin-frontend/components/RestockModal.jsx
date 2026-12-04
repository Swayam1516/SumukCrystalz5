'use client';

import React, { useState } from 'react';
import { X, Package, Save, Plus, Minus, AlertCircle } from 'lucide-react';
import { saveProductToSupabase } from '../lib/supabase';

export default function RestockModal({
  product = null,
  onClose,
  onSaveSuccess,
}) {
  if (!product) return null;

  const currentStock = product.stockCount !== undefined ? product.stockCount : (product.totalStock !== undefined ? product.totalStock : 0);
  const [stock, setStock] = useState(currentStock);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const payload = {
        ...product,
        stockCount: parseInt(stock, 10),
        totalStock: parseInt(stock, 10),
        active: parseInt(stock, 10) > 0 ? (product.isActive !== false) : false,
        isActive: parseInt(stock, 10) > 0 ? (product.isActive !== false) : false,
      };

      const res = await saveProductToSupabase(payload);
      if (!res.success) throw new Error(res.error || 'Failed to update stock');

      onSaveSuccess(res.product || payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Error updating stock.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-6 space-y-5 shadow-2xl animate-in fade-in text-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-serif font-bold text-slate-900">Quick Restock Specimen</h3>
              <p className="text-[11px] text-slate-500 truncate max-w-xs">{product.name || product.title}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">
              Adjust Inventory Stock Level
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setStock((s) => Math.max(0, Number(s) - 5))}
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 cursor-pointer font-bold"
              >
                -5
              </button>
              <button
                type="button"
                onClick={() => setStock((s) => Math.max(0, Number(s) - 1))}
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <input
                type="number"
                min={0}
                value={stock}
                onChange={(e) => setStock(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="flex-1 text-center bg-slate-50 border border-slate-300 rounded-xl py-2 font-mono font-bold text-lg text-slate-900 focus:outline-none focus:border-amber-500"
              />
              <button
                type="button"
                onClick={() => setStock((s) => Number(s) + 1)}
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setStock((s) => Number(s) + 10)}
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 cursor-pointer font-bold"
              >
                +10
              </button>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex justify-between items-center">
            <span>Resulting Visibility:</span>
            <span className={`font-mono font-bold uppercase ${Number(stock) > 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
              {Number(stock) > 0 ? 'In Stock (Live)' : 'Out of Stock (Hidden)'}
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shadow-md shadow-amber-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Updating...' : 'Save Stock'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
