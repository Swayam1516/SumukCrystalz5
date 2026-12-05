'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Sparkles,
  ShoppingBag,
  Star,
  Check,
  Eye,
  ShieldCheck,
  Rotate3d,
} from 'lucide-react';
import { useCartStore } from '../store/useCart';
import { getSupabaseProducts } from '../lib/supabase';
import { ENERGY_STONES_CATALOG } from '../data/energyStones';
import { crystalAudio } from '../utils/harmonicResonance';
import CoverFlow3DStage from './coverflow/CoverFlow3DStage';
import CoverFlowMediaImage from './coverflow/CoverFlowMediaImage';
import CrystalShowcaseBadge3D from './coverflow/CrystalShowcaseBadge3D';

export default function CoverFlow3DSlideshow({ className = '' }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [quickAddedId, setQuickAddedId] = useState(null);
  const [inspect3DId, setInspect3DId] = useState(null);

  const { addItem, openDrawer } = useCartStore();

  // Fetch live products from Supabase `products` table (with cache: 'no-store' in client)
  useEffect(() => {
    let isMounted = true;
    async function loadMasterworks() {
      setLoading(true);
      try {
        let items = await getSupabaseProducts(true);
        if (!items || items.length === 0) {
          items = await getSupabaseProducts(false);
        }
        if (isMounted) {
          if (items && items.length > 0) {
            setProducts(items.slice(0, 10));
          } else {
            setProducts(ENERGY_STONES_CATALOG.slice(0, 8));
          }
        }
      } catch (_) {
        if (isMounted) {
          setProducts(ENERGY_STONES_CATALOG.slice(0, 8));
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadMasterworks();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleQuickAdd = (product, e) => {
    e?.preventDefault();
    e?.stopPropagation();
    const prodId = product.id || product._id;
    const maxStock = Number(product.stockCount ?? 0);
    if (maxStock <= 0) return;

    const price = Number(product.selling_price ?? product.sellingPrice ?? product.price ?? 699);
    const origPrice = Number(product.original_price ?? product.originalPrice ?? 0);
    const matchingVariant =
      product.variants?.[0] &&
      Number(product.variants[0].selling_price ?? product.variants[0].price ?? price) === price
        ? product.variants[0]
        : null;
    const img =
      product.images?.[0] ||
      product.heroImage ||
      product.image ||
      '/images/products/pyrite.jpg';

    addItem({
      productId: prodId,
      id: prodId,
      slug: product.slug,
      name: product.name,
      price,
      unitPrice: price,
      selling_price: price,
      originalPrice: origPrice,
      original_price: origPrice,
      stockCount: maxStock,
      quantity: 1,
      variantId: matchingVariant?.id || null,
      variantLabel: matchingVariant?.name || product.beadSize || '',
      image: img,
    });

    setQuickAddedId(prodId);
    try {
      crystalAudio?.playSingingBowl(528);
    } catch (_) {}
    setTimeout(() => setQuickAddedId(null), 1800);
    openDrawer();
  };

  return (
    <section
      className={`w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative select-none ${className}`}
      aria-label="Sumuk Crystalz 3D Cover Flow Product Slideshow"
    >
      {/* Section Header */}
      <div className="text-center max-w-3xl mx-auto mb-6 sm:mb-8 space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono uppercase tracking-widest text-[#B45309] bg-amber-50 border border-amber-200 shadow-xs">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Interactive 3D Crystal Showcase</span>
        </div>
        <h2 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-bold text-stone-900 tracking-tight">
          Crystal Sanctuary Masterworks
        </h2>
        <p className="text-xs sm:text-sm text-stone-600 font-sans max-w-lg mx-auto">
          Drag, swipe, or click through our consecrated gemstone specimens attuned with authentic Vedic energy.
        </p>
      </div>

      {/* 3D Animistic Cover Flow Stage */}
      <CoverFlow3DStage
        items={products}
        currentIndex={currentIndex}
        onIndexChange={(idx) => {
          setCurrentIndex(idx);
          setInspect3DId(null);
        }}
        loading={loading}
        stageHeightClass="h-[510px] sm:h-[550px]"
        cardWidthClass="w-[290px] sm:w-[340px] md:w-[360px]"
        autoPlayMs={inspect3DId ? 0 : 3800}
        getKey={(p, idx) => p.id || p._id || `prod-${idx}`}
        ariaLabel="Crystal Sanctuary Masterworks 3D Cover Flow"
        renderCard={(product, { isCenter, idx }) => {
          const prodId = product.id || product._id || `item-${idx}`;
          const prodSlug = product.slug || prodId;
          const prodImg =
            product.images?.[0] ||
            product.heroImage ||
            product.image ||
            '/images/products/pyrite.jpg';
          const price = Number(product.price || product.sellingPrice || product.selling_price || 699);
          const origPrice = Number(product.originalPrice || product.original_price || 0);
          const discount =
            product.discountPercent ||
            (origPrice > price ? Math.round(((origPrice - price) / origPrice) * 100) : 0);
          const badge =
            product.badge ||
            (product.isNewArrival
              ? 'NEW ARRIVAL'
              : product.isBestSeller
              ? 'BESTSELLER'
              : '');
          const inStock = product.inStock !== false && (product.stockCount === undefined || product.stockCount > 0);
          const isInspecting3D = isCenter && inspect3DId === prodId;

          return (
            <div className="bg-white/95 backdrop-blur-xl rounded-3xl overflow-hidden border border-[#EAE3D5] flex flex-col justify-between h-[475px] sm:h-[505px]">
              {/* Top Media Box */}
              <div className="relative h-[250px] sm:h-[270px] w-full overflow-hidden flex-shrink-0">
                {isInspecting3D ? (
                  <div className="w-full h-full bg-gradient-to-br from-[#12091E] via-[#211038] to-[#0B0514] flex items-center justify-center">
                    <CrystalShowcaseBadge3D productName={product.name} mode="stage" />
                  </div>
                ) : (
                  <CoverFlowMediaImage
                    src={prodImg}
                    fallbackSrc="/images/products/pyrite.jpg"
                    alt={product.name || 'Crystal Specimen'}
                    className={isCenter ? 'hover:scale-105 transition-transform duration-700' : ''}
                  />
                )}

                {/* Top Left Badges */}
                {(badge || product.beadSize) && (
                  <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
                    {badge && (
                      <span className="px-2.5 py-1 rounded-full bg-amber-500 text-stone-950 text-[10px] font-mono font-extrabold uppercase tracking-wider shadow-md">
                        {badge}
                      </span>
                    )}
                    {product.beadSize && (
                      <span className="px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-md text-[#5C5245] text-[10px] font-mono font-semibold border border-amber-200 shadow-sm">
                        {product.beadSize}
                      </span>
                    )}
                  </div>
                )}

                {/* Top Right: Discount + 3D R3F Toggle on Active Card */}
                <div className="absolute top-3 right-3 flex items-center gap-1.5 z-20">
                  {discount > 0 && (
                    <span className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-mono font-extrabold shadow-md">
                      {discount}% OFF
                    </span>
                  )}
                  {isCenter && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspect3DId((prev) => (prev === prodId ? null : prodId));
                      }}
                      className="px-2.5 py-1 rounded-full bg-[#1B102E]/90 hover:bg-[#2C1A4B] text-[#FDE68A] border border-[#D4AF37]/60 text-[10px] font-mono font-bold flex items-center gap-1 shadow-md cursor-pointer"
                      title={isInspecting3D ? 'Show Specimen Photo' : 'View Interactive 3D Crystal'}
                    >
                      <Rotate3d className="w-3 h-3 text-[#D4AF37]" />
                      <span>{isInspecting3D ? 'Photo' : '3D'}</span>
                    </button>
                  )}
                </div>

              </div>

              {/* Card Details */}
              <div className="p-4 sm:p-5 flex flex-col justify-between flex-1 bg-white">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    {Number(product.rating) > 0 ? (
                      <div className="flex items-center gap-1 text-amber-500">
                        <div className="flex items-center">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3 h-3 ${
                                s <= Math.round(Number(product.rating))
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-amber-200'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-[11px] font-bold text-stone-800">{Number(product.rating).toFixed(1)}</span>
                      </div>
                    ) : (
                      <span />
                    )}

                    <span
                      className={`text-[10px] font-mono font-bold tracking-wider uppercase px-2 py-0.5 rounded-full ${
                        inStock
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {inStock ? 'IN STOCK' : 'OUT OF STOCK'}
                    </span>
                  </div>

                  <Link href={`/product/${prodSlug}`}>
                    <h3 className="font-editorial text-base sm:text-lg font-bold text-[#1F1A15] hover:text-amber-700 transition line-clamp-2 min-h-[2.75rem] leading-snug cursor-pointer">
                      {product.name}
                    </h3>
                  </Link>

                  {(product.subtitle || product.shortDescription) && (
                    <p className="text-xs text-[#5C5245] line-clamp-2 font-sans-ui">
                      {product.subtitle || product.shortDescription}
                    </p>
                  )}
                </div>

                {/* Standardized Footer Height (`min-h-[64px]`) */}
                <div className="pt-3 mt-2 border-t border-[#EAE3D5] min-h-[64px] flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-serif text-lg sm:text-xl font-bold text-amber-700">
                        ₹{price.toLocaleString('en-IN')}
                      </span>
                      {origPrice > price && (
                        <span className="text-xs text-stone-400 font-mono line-through">
                          ₹{origPrice.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/product/${prodSlug}`}
                      className="px-2.5 py-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-mono font-bold flex items-center gap-1 transition"
                      title="View Specimen Details"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Details</span>
                    </Link>

                    <motion.button
                      type="button"
                      disabled={!inStock}
                      animate={
                        isCenter && inStock
                          ? { scale: [1, 1.03, 1] }
                          : undefined
                      }
                      transition={{ duration: 4, repeat: isCenter ? Infinity : 0, ease: 'easeInOut' }}
                      onClick={(e) => handleQuickAdd(product, e)}
                      className={`px-3.5 py-2 rounded-lg font-bold font-mono text-[11px] uppercase tracking-wider flex items-center gap-1 transition shadow-sm ${
                        !inStock
                          ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                          : 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-500 hover:to-amber-600 text-stone-950 cursor-pointer active:scale-95'
                      }`}
                      title={!inStock ? 'Out of stock / Not available' : 'Add to Your Cart'}
                    >
                      {!inStock ? (
                        <span>Out of stock</span>
                      ) : quickAddedId === prodId ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-3 h-3" />
                          <span>Add</span>
                        </>
                      )}
                    </motion.button>
                  </div>
                </div>
              </div>
            </div>
          );
        }}
      />
    </section>
  );
}
