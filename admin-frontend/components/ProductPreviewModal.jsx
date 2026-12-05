'use client';

import React, { useState } from 'react';
import {
  X,
  Sparkles,
  ShieldCheck,
  Award,
  Truck,
  RotateCw,
  Gift,
  Heart,
  ShoppingBag,
  Star,
  Check,
  ChevronDown,
  ChevronUp,
  Zap,
  Lock,
  Layers,
  Flame,
  Info
} from 'lucide-react';
import { formatProductMultiTags } from '../lib/discoveryTaxonomy';

export default function ProductPreviewModal({ product, onClose }) {
  if (!product) return null;

  const images = product.images && product.images.length > 0
    ? product.images
    : ['https://images.unsplash.com/photo-1599707367072-cd6ada2bc375?auto=format&fit=crop&w=1000&q=80'];

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [openAccordion, setOpenAccordion] = useState('healing');

  const variants = product.variants && product.variants.length > 0
    ? product.variants
    : [
        {
          name: 'Standard Edition',
          sizeOrWeight: '8mm Regular',
          price: product.price || 699,
          originalPrice: product.originalPrice || 1299,
          stock: product.stockCount || 15,
          isAvailable: true,
        },
      ];

  const currentVariant = variants[selectedVariantIndex] || variants[0];
  const currentPrice = currentVariant.price || product.price || 699;
  const currentOriginalPrice = currentVariant.originalPrice || product.originalPrice || 1299;
  const currentStock = currentVariant.stock !== undefined ? currentVariant.stock : (product.stockCount || 15);
  const discountPercent = currentOriginalPrice > currentPrice
    ? Math.round(((currentOriginalPrice - currentPrice) / currentOriginalPrice) * 100)
    : 0;

  const getStockStatus = () => {
    if (currentStock <= 0) {
      return { text: 'Sold Out • Vault Consecration in Progress', color: 'text-rose-700 bg-rose-50 border-rose-200' };
    }
    if (currentStock <= 5) {
      return { text: `Only ${currentStock} Specimen(s) Left • High Demand`, color: 'text-amber-800 bg-amber-50 border-amber-200' };
    }
    return { text: 'In Stock • Ready for Consecration', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
  };

  const stockBadge = getStockStatus();

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-5xl bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col text-slate-900">
        {/* Preview Banner Header */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 bg-amber-100 text-amber-800 border border-amber-200 rounded-full text-xs font-semibold flex items-center gap-1.5 uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> Customer Storefront Live Simulator
            </span>
            <span className="text-xs text-slate-500 hidden sm:inline">
              (Interactive customer-facing experience with live variant calculation)
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="overflow-y-auto p-6 md:p-8 space-y-8">
          {/* Main Product Showcase Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            {/* Left: Gallery Experience */}
            <div className="space-y-4">
              {/* Hero Image with Zoom Hover */}
              <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shadow-xs group">
                <img
                  src={images[selectedImageIndex] || images[0]}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                />

                {/* Badges Overlay */}
                <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
                  {product.isNewArrival && (
                    <span className="px-2.5 py-1 rounded-md bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider shadow">
                      New Arrival
                    </span>
                  )}
                  {product.isBestSeller && (
                    <span className="px-2.5 py-1 rounded-md bg-amber-600 text-white text-[10px] font-bold uppercase tracking-wider shadow flex items-center gap-1">
                      <Star className="w-3 h-3 fill-current" /> Best Seller
                    </span>
                  )}
                  {product.isLimitedEdition && (
                    <span className="px-2.5 py-1 rounded-md bg-purple-600 text-white text-[10px] font-bold uppercase tracking-wider shadow">
                      Limited Edition
                    </span>
                  )}
                </div>
              </div>

              {/* Thumbnail Strip */}
              {images.length > 1 && (
                <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                  {images.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedImageIndex(idx)}
                      className={`relative w-16 h-16 rounded-xl overflow-hidden border-2 transition-all flex-shrink-0 cursor-pointer ${
                        selectedImageIndex === idx
                          ? 'border-amber-600 ring-2 ring-amber-500/20'
                          : 'border-slate-200 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Product Details & Purchase Controls */}
            <div className="space-y-6">
              <div>
                {product.category && product.category.toLowerCase() !== 'none' && (
                  <span className="text-[11px] font-mono uppercase text-amber-700 tracking-widest font-bold">
                    {product.category}
                  </span>
                )}
                <h1 className="text-xl sm:text-2xl font-serif font-bold text-slate-900 mt-1">
                  {product.name || product.title}
                </h1>
                {product.subtitle && (
                  <p className="text-xs text-slate-600 mt-1">{product.subtitle}</p>
                )}
              </div>

              {/* Price Block */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="text-2xl font-serif font-bold text-slate-900">
                    ₹{Number(currentPrice).toLocaleString('en-IN')}
                  </div>
                  {currentOriginalPrice > currentPrice && (
                    <div className="text-xs text-slate-400 line-through">
                      ₹{Number(currentOriginalPrice).toLocaleString('en-IN')}{' '}
                      <span className="text-emerald-700 font-semibold no-underline">
                        Save {discountPercent}%
                      </span>
                    </div>
                  )}
                </div>

                <span className={`px-3 py-1 rounded-full text-[11px] font-semibold border ${stockBadge.color}`}>
                  {stockBadge.text}
                </span>
              </div>

              {/* Variant Selector */}
              {variants.length > 1 && (
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 block">
                    Choose Specimen Variant ({variants.length} available)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {variants.map((v, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSelectedVariantIndex(i)}
                        className={`p-3 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                          selectedVariantIndex === i
                            ? 'bg-amber-50 border-amber-500 font-semibold text-amber-900 shadow-xs'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="font-semibold">{v.name || v.sizeOrWeight}</div>
                        <div className="text-[11px] text-slate-500">₹{Number(v.price || currentPrice).toLocaleString('en-IN')}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Description */}
              <div className="space-y-2 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-4">
                <p>{product.description || 'Channeled directly by Founder Soumyaa Naveen to align subtle energy bodies, stimulate spiritual awareness, and bestow harmonious grounding vibrations.'}</p>
              </div>

              {/* Storytelling Accordions */}
              <div className="space-y-2 pt-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(openAccordion === 'healing' ? '' : 'healing')}
                    className="w-full p-3.5 flex items-center justify-between text-left text-xs font-semibold text-slate-800 hover:text-amber-800"
                  >
                    <span>🌿 Healing & Metaphysical Resonance</span>
                    {openAccordion === 'healing' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {openAccordion === 'healing' && (
                    <div className="p-3.5 pt-0 text-xs text-slate-600 border-t border-slate-200 leading-relaxed">
                      <p>{product.healingBenefits || product.description || 'Harmonizes the chakra centers and elevates personal vibration.'}</p>
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(openAccordion === 'care' ? '' : 'care')}
                    className="w-full p-3.5 flex items-center justify-between text-left text-xs font-semibold text-slate-800 hover:text-amber-800"
                  >
                    <span>🌙 Sacred Care & Cleansing Rituals</span>
                    {openAccordion === 'care' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                  {openAccordion === 'care' && (
                    <div className="p-3.5 pt-0 text-xs text-slate-600 border-t border-slate-200 leading-relaxed">
                      <p>{product.careInstructions || 'Cleanse under gentle moonlight or with sage / palo santo smoke periodically.'}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
