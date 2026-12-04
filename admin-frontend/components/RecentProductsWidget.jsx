'use client';

import React from 'react';
import { Package, Edit } from 'lucide-react';

const ArrowRight = ({ className = "w-3.5 h-3.5", ...props }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

export default function RecentProductsWidget({
  products = [],
  onNavigate,
  onEditProduct,
  onPreviewProduct,
}) {
  const recentList = products.slice(0, 6);

  return (
    <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Package className="w-4 h-4 text-amber-700" />
          <h3 className="text-xs font-serif font-bold text-slate-900 uppercase tracking-wider">
            Recently Added / Updated Specimens
          </h3>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('inventory')}
          className="text-xs font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1 transition-colors cursor-pointer"
        >
          <span>Catalog ({products.length})</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {recentList.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">
          No crystal specimens in database yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {recentList.map((p) => {
            const primaryImg = p.images?.[0] || p.image || p.hero_image || 'https://images.unsplash.com/photo-1599707367072-cd6ada2bc375?auto=format&fit=crop&w=200&q=80';
            const price = Number(p.price || p.selling_price || 699);
            const stock = p.stockCount !== undefined ? p.stockCount : (p.totalStock !== undefined ? p.totalStock : 15);

            return (
              <div
                key={p.id || p.slug}
                className="p-3 rounded-2xl bg-slate-50 border border-slate-100 hover:border-amber-200 hover:bg-amber-50/20 transition-colors flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="w-11 h-11 rounded-xl overflow-hidden bg-slate-200 border border-slate-200 flex-shrink-0">
                    <img src={primaryImg} alt={p.name} className="w-full h-full object-cover" />
                  </div>

                  <div className="truncate">
                    <div className="font-semibold text-slate-900 truncate flex items-center gap-1.5">
                      {p.name || p.title}
                    </div>
                    <div className="text-[10px] font-mono text-slate-500">
                      {p.category || 'Energy Bands'} • Stock: {stock}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <div className="text-right">
                    <div className="font-bold text-slate-900">
                      ₹{price.toLocaleString('en-IN')}
                    </div>
                    <span
                      className={`text-[9px] font-mono font-semibold uppercase ${
                        p.isActive !== false && p.active !== false
                          ? 'text-emerald-700'
                          : 'text-slate-400'
                      }`}
                    >
                      {p.isActive !== false && p.active !== false ? 'Active' : 'Draft'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onEditProduct && onEditProduct(p)}
                    className="p-1.5 rounded-lg bg-white hover:bg-amber-100 text-slate-600 hover:text-amber-800 border border-slate-200 hover:border-amber-300 transition-colors cursor-pointer"
                    title="Edit Specimen"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
