'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCartStore } from '../../../store/useCart';
import { useAuthStore } from '../../../store/useAuth';
import { useWishlistStore } from '../../../store/useWishlist';
import { getSupabaseProductBySlug, getSupabaseDeliverySettings } from '../../../lib/supabase';
import { uploadProductReviewPhotos } from '../../../lib/accountService';
import { calculateDeliveryFee, DEFAULT_DELIVERY_SETTINGS } from '../../../lib/shippingEngine';
import {
  ShieldCheck,
  Award,
  Sparkles,
  Compass,
  Heart,
  ShoppingBag,
  Check,
  ArrowRight,
  Star,
  Zap,
  Lock,
  ChevronDown,
  ChevronUp,
  MapPin,
  Calendar,
  Share2,
  Truck,
  AlertTriangle,
  MessageCircle,
  Phone,
  Clock,
  Info,
  Upload,
  X,
  CheckCircle2,
  Loader2,
  Camera,
  ZoomIn,
} from 'lucide-react';

function hasDisplayValue(val) {
  if (val === null || val === undefined) return false;
  if (Array.isArray(val)) return val.some((item) => hasDisplayValue(item));
  const str = String(val).trim();
  if (!str) return false;
  if (str.toLowerCase() === 'none' || str.toLowerCase() === 'n/a') return false;
  return true;
}

function renderInlineFormatting(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold text-[#1F1A15]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedRichDescription({ content }) {
  if (!hasDisplayValue(content)) return null;
  const lines = String(content).split(/\r?\n/);

  return (
    <div className="space-y-2 text-xs text-[#4A4237] leading-relaxed font-sans-ui">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        if (line.startsWith('## ')) {
          return (
            <h4 key={idx} className="font-editorial text-sm font-bold text-[#1F1A15] pt-1">
              {renderInlineFormatting(line.slice(3))}
            </h4>
          );
        }
        if (line.startsWith('### ')) {
          return (
            <h5 key={idx} className="font-editorial text-xs font-bold uppercase tracking-wider text-[#8C6208] pt-1">
              {renderInlineFormatting(line.slice(4))}
            </h5>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <Sparkles className="w-3 h-3 text-[#D4AF37] flex-shrink-0 mt-1" />
              <span>{renderInlineFormatting(line.slice(2))}</span>
            </div>
          );
        }
        if (line.startsWith('|') && line.endsWith('|')) {
          if (/^\|[\s\-|:]+\|$/.test(line)) return null;
          const cells = line
            .split('|')
            .slice(1, -1)
            .map((c) => c.trim());
          return (
            <div key={idx} className="grid grid-cols-2 gap-2 px-3 py-1.5 rounded-lg bg-[#FDFBF7] border border-[#EDE6DA] text-[11px]">
              {cells.map((cell, cIdx) => (
                <span key={cIdx} className={cIdx === 0 ? 'font-semibold text-[#1F1A15]' : 'text-[#6B6357]'}>
                  {renderInlineFormatting(cell)}
                </span>
              ))}
            </div>
          );
        }
        return <p key={idx}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

export default function ProductDetailPage() {
  const { slug } = useParams();
  const router = useRouter();
  const { items: cartItems, addItem, openDrawer } = useCartStore();
  const { user, openAuthModal } = useAuthStore();
  const { productIds: wishlistIds, loadWishlist, toggleWishlist } = useWishlistStore();

  useEffect(() => {
    if (user?.id) loadWishlist(user.id);
  }, [user?.id, loadWishlist]);

  const [product, setProduct] = useState(null);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [addedNotice, setAddedNotice] = useState(false);
  const [stockError, setStockError] = useState('');

  // Verified Customer Reviews State
  const [approvedReviews, setApprovedReviews] = useState([]);
  const [averageReviewRating, setAverageReviewRating] = useState(0);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewEligibility, setReviewEligibility] = useState({
    loggedIn: false,
    eligible: false,
    alreadyReviewed: false,
    existingStatus: null,
  });
  const [reviewRating, setReviewRating] = useState(5);
  const [hoverStar, setHoverStar] = useState(0);
  const [reviewFeedback, setReviewFeedback] = useState('');
  const [reviewFiles, setReviewFiles] = useState([]);
  const [reviewPreviews, setReviewPreviews] = useState([]);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewToast, setReviewToast] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewLightbox, setReviewLightbox] = useState(null);

  // Express delivery checker states
  const [pincode, setPincode] = useState('');
  const [pincodeStatus, setPincodeStatus] = useState(null); // null | 'valid' | 'invalid'
  const [pincodeResult, setPincodeResult] = useState(null);
  const [isCheckingPincode, setIsCheckingPincode] = useState(false);
  const [deliverySettings, setDeliverySettings] = useState(DEFAULT_DELIVERY_SETTINGS);
  const [contactOwnerChecked, setContactOwnerChecked] = useState(false);

  // Load delivery settings from Supabase
  useEffect(() => {
    let isMounted = true;
    getSupabaseDeliverySettings()
      .then((settings) => {
        if (isMounted && settings) setDeliverySettings(settings);
      })
      .catch((err) => console.warn('Delivery settings fetch note:', err.message));
    return () => {
      isMounted = false;
    };
  }, []);

  // Accordion states
  const [openAccordions, setOpenAccordions] = useState({
    benefits: true,
    care: false,
    shipping: false,
  });

  const toggleAccordion = (key) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const [selectedVariant, setSelectedVariant] = useState(null);
  const API_BASE = process.env.NEXT_PUBLIC_API_BASE || '';

  const [notFound, setNotFound] = useState(false);

  // Fetch Approved Customer Reviews + Verified Buyer Eligibility
  useEffect(() => {
    if (!product?.id && !slug) return;
    let mounted = true;
    setLoadingReviews(true);

    const pid = product?.id || '';
    const pslug = product?.slug || slug || '';
    fetch(`/api/reviews?productId=${encodeURIComponent(pid)}&slug=${encodeURIComponent(pslug)}`)
      .then((r) => r.json())
      .then((data) => {
        if (!mounted) return;
        setApprovedReviews(Array.isArray(data.reviews) ? data.reviews : []);
        setAverageReviewRating(Number(data.averageRating || 0));
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoadingReviews(false);
      });

    if (user && (user.id || user.email)) {
      const eligParams = new URLSearchParams({
        productId: String(pid),
        slug: String(pslug),
        name: String(product?.name || ''),
        userId: String(user.id || ''),
        email: String(user.email || ''),
      });
      fetch(`/api/reviews/eligibility?${eligParams.toString()}`)
        .then((r) => r.json())
        .then((res) => {
          if (mounted) setReviewEligibility(res);
        })
        .catch(() => {});
    } else {
      setReviewEligibility({ loggedIn: false, eligible: false, alreadyReviewed: false });
    }

    return () => {
      mounted = false;
    };
  }, [product?.id, product?.slug, product?.name, slug, user]);

  const handleReviewPhotosSelected = (e) => {
    setReviewError('');
    const chosen = Array.from(e.target.files || []);
    if (chosen.length === 0) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    const combined = [...reviewFiles];
    const previews = [...reviewPreviews];

    for (const file of chosen) {
      if (combined.length >= 3) {
        setReviewError('You can upload a maximum of 3 photos per review.');
        break;
      }
      if (!validTypes.includes(file.type)) {
        setReviewError('Only JPEG, PNG, or WEBP images are allowed.');
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        setReviewError('Each image must be smaller than 5MB.');
        continue;
      }
      combined.push(file);
      previews.push(URL.createObjectURL(file));
    }

    setReviewFiles(combined);
    setReviewPreviews(previews);
    if (e.target) e.target.value = '';
  };

  const handleRemoveReviewPhoto = (idx) => {
    const url = reviewPreviews[idx];
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
    setReviewFiles((prev) => prev.filter((_, i) => i !== idx));
    setReviewPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewError('');
    setReviewToast('');

    if (!reviewRating || reviewRating < 1 || reviewRating > 5) {
      setReviewError('Please select a star rating (1 to 5 stars).');
      return;
    }
    if (!reviewFeedback.trim()) {
      setReviewError('Please write your feedback before submitting.');
      return;
    }

    setIsSubmittingReview(true);
    try {
      let uploadedUrls = [];
      if (reviewFiles.length > 0) {
        uploadedUrls = await uploadProductReviewPhotos(user?.id || user?.email || 'buyer', reviewFiles);
      }

      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          productName: product.name,
          productSlug: product.slug || slug,
          rating: reviewRating,
          feedback: reviewFeedback.trim(),
          imageUrls: uploadedUrls,
          userId: user?.id || '',
          customerEmail: user?.email || '',
          customerName: user?.fullName || user?.name || reviewEligibility?.customerName || 'Verified Customer',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Could not submit your review.');
      }

      setReviewToast('Thank you! Your review has been submitted for approval.');
      setReviewFeedback('');
      setReviewRating(5);
      reviewPreviews.forEach((p) => p?.startsWith('blob:') && URL.revokeObjectURL(p));
      setReviewFiles([]);
      setReviewPreviews([]);
      setReviewEligibility({
        loggedIn: true,
        eligible: false,
        alreadyReviewed: true,
        existingStatus: 'pending',
      });
    } catch (err) {
      setReviewError(err.message || 'Unable to submit review. Please try again.');
    } finally {
      setIsSubmittingReview(false);
    }
  };

  useEffect(() => {
    if (!slug) return;

    let isMounted = true;
    const loadProduct = async () => {
      setNotFound(false);
      // 1. Fetch live product directly from Supabase (Source of Truth)
      try {
        const supaProd = await getSupabaseProductBySlug(slug);
        if (supaProd && isMounted) {
          setProduct(supaProd);
          const activeVars = (supaProd.variants || []).filter(
            (v) => v.available !== false && v.isAvailable !== false
          );
          if (activeVars.length > 0) {
            const baseSell = Number(supaProd.selling_price ?? supaProd.price ?? 0);
            const hasMatchingOrCheaperVariant =
              baseSell <= 0 || activeVars.some((v) => Number(v.price) > 0 && Number(v.price) <= baseSell);
            if (hasMatchingOrCheaperVariant) {
              const firstInStock = activeVars.find((v) => Number(v.stock ?? 0) > 0) || activeVars[0];
              setSelectedVariant(firstInStock);
              setSelectedSize(firstInStock.name || firstInStock.variant_name || '');
            } else {
              // Keep base updated selling_price selected by default if existing variants hold older higher prices
              setSelectedVariant(null);
              setSelectedSize('');
            }
          } else {
            setSelectedVariant(null);
            setSelectedSize('');
          }
          return;
        }
      } catch (sbErr) {
        console.warn('Supabase product slug fetch note:', sbErr.message);
      }

      // 2. Fallback to Backend REST API if configured and Supabase did not locate
      if (API_BASE) {
        try {
          const res = await fetch(`${API_BASE}/api/products/${slug}`);
          if (res.ok) {
            const data = await res.json();
            if (isMounted && data.product) {
              setProduct(data.product);
              if (data.product.variants && data.product.variants.length > 0) {
                setSelectedVariant(data.product.variants[0]);
                setSelectedSize(data.product.variants[0].name);
              }
              return;
            }
          }
        } catch (e) {
          console.warn('Backend product slug fetch note:', e.message);
        }
      }

      // If specimen is not in live database, set notFound to true
      if (isMounted) {
        setNotFound(true);
      }
    };

    loadProduct();
    return () => { isMounted = false; };
  }, [slug, API_BASE]);

  if (notFound) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-6 text-center px-4 bg-[#FCFAF6]">
        <div className="w-16 h-16 rounded-full bg-[#FFF4E0] border border-[#D4AF37]/40 flex items-center justify-center shadow-lg">
          <Sparkles className="w-8 h-8 text-[#8C6208]" />
        </div>
        <div className="space-y-2 max-w-md">
          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1F1A15]">
            Specimen Not Located in Store
          </h2>
          <p className="text-xs sm:text-sm font-sans-ui text-[#6B6357] leading-relaxed">
            The requested crystal specimen may have been acquired or relocated in our sacred treasury.
          </p>
        </div>
        <Link
          href="/shop"
          className="cta-3d-gold px-8 py-3 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-2"
        >
          <span>Explore Treasury Catalog</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 text-center px-4 bg-[#FCFAF6]">
        <div className="w-10 h-10 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin"></div>
        <p className="font-mono text-xs text-[#8C6208] uppercase tracking-widest font-bold">
          Attuning to sacred specimen matrix…
        </p>
      </div>
    );
  }

  // Active variants strictly configured in Admin Tab 5
  const activeVariants = (product.variants || []).filter(
    (v) => v.available !== false && v.isAvailable !== false
  );

  // Strict stock calculation accounting for items already in customer's cart
  const availableStock = selectedVariant
    ? Math.max(0, Number(selectedVariant.stock ?? 0))
    : Math.max(0, Number(product.stockCount ?? 0));

  const variantLabelToUse = selectedVariant?.name || selectedSize || '';
  const qtyInCart = (cartItems || [])
    .filter(
      (it) =>
        (String(it.id) === String(product.id) || String(it.slug) === String(product.slug)) &&
        String(it.variantLabel || '') === String(variantLabelToUse)
    )
    .reduce((sum, it) => sum + (Number(it.quantity) || 1), 0);
  const remainingStock = Math.max(0, availableStock - qtyInCart);

  // Dynamic price calculation directly adhering to Admin-saved values (no dummy multipliers)
  const productSellingPrice = Number(product.selling_price ?? product.sellingPrice ?? product.price ?? 0);
  const productOriginalPrice = Number(product.original_price ?? product.originalPrice ?? 0);

  const basePrice = (selectedVariant && Number(selectedVariant.price) > 0)
    ? Number(selectedVariant.price)
    : productSellingPrice;

  const baseOriginalPrice = (selectedVariant && Number(selectedVariant.originalPrice) > 0)
    ? Number(selectedVariant.originalPrice)
    : productOriginalPrice;

  const unitPrice = basePrice;
  const originalUnitPrice = baseOriginalPrice;
  const totalPrice = unitPrice * quantity;
  const discountPercent =
    originalUnitPrice > unitPrice && unitPrice > 0
      ? Math.round(((originalUnitPrice - unitPrice) / originalUnitPrice) * 100)
      : Number(product.discountPercent || product.discount_percentage || 0);

  const handleDecreaseQty = () => {
    setStockError('');
    setQuantity((q) => Math.max(1, q - 1));
  };

  const handleIncreaseQty = () => {
    if (availableStock <= 0) {
      setStockError('Out of stock / Not available');
      return;
    }
    if (quantity + 1 > remainingStock) {
      setStockError(
        remainingStock === 0 && qtyInCart > 0
          ? `Not available — all ${availableStock} left in stock are already in your cart`
          : `Not available — only ${availableStock} left in stock`
      );
      return;
    }
    setStockError('');
    setQuantity((q) => q + 1);
  };

  const handleQuantityInput = (rawVal) => {
    const parsed = parseInt(rawVal, 10);
    if (Number.isNaN(parsed) || parsed < 1) {
      setStockError('');
      setQuantity(1);
      return;
    }
    if (availableStock <= 0) {
      setStockError('Out of stock / Not available');
      setQuantity(1);
      return;
    }
    if (parsed > remainingStock) {
      setStockError(
        remainingStock === 0 && qtyInCart > 0
          ? `Not available — all ${availableStock} left in stock are already in your cart`
          : `Not available — only ${availableStock} left in stock`
      );
      setQuantity(Math.max(1, remainingStock || 1));
      return;
    }
    setStockError('');
    setQuantity(parsed);
  };

  const handleAddToCart = () => {
    if (availableStock <= 0) {
      setStockError('Out of stock / Not available');
      return;
    }
    if (quantity > remainingStock) {
      setStockError(
        remainingStock === 0 && qtyInCart > 0
          ? `Not available — all ${availableStock} left in stock are already in your cart`
          : `Not available — only ${availableStock} left in stock`
      );
      return;
    }
    setStockError('');
    const assignedId = product.product_id || product.productId || product.id;
    addItem({
      productId: assignedId,
      product_id: assignedId,
      id: product.id,
      slug: product.slug,
      name: variantLabelToUse ? `${product.name} - ${variantLabelToUse}` : product.name,
      image: product.images?.[0] || product.image,
      variantId: selectedVariant?.id || null,
      variantLabel: variantLabelToUse,
      price: unitPrice,
      unitPrice,
      selling_price: unitPrice,
      originalPrice: originalUnitPrice,
      original_price: originalUnitPrice,
      stockCount: availableStock,
      quantity,
    });
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 2000);
    openDrawer();
  };

  const handleInstantBuy = () => {
    if (availableStock <= 0) {
      setStockError('Out of stock / Not available');
      return;
    }
    if (quantity > remainingStock) {
      setStockError(
        remainingStock === 0 && qtyInCart > 0
          ? `Not available — all ${availableStock} left in stock are already in your cart`
          : `Not available — only ${availableStock} left in stock`
      );
      return;
    }
    setStockError('');
    const assignedId = product.product_id || product.productId || product.id;
    addItem({
      productId: assignedId,
      product_id: assignedId,
      id: product.id,
      slug: product.slug,
      name: variantLabelToUse ? `${product.name} - ${variantLabelToUse}` : product.name,
      image: product.images?.[0] || product.image,
      variantId: selectedVariant?.id || null,
      variantLabel: variantLabelToUse,
      price: unitPrice,
      unitPrice,
      selling_price: unitPrice,
      originalPrice: originalUnitPrice,
      original_price: originalUnitPrice,
      stockCount: availableStock,
      quantity,
    });
    router.push('/checkout');
  };

  const handleCheckPincode = async (e) => {
    if (e) e.preventDefault();
    const cleanPin = pincode.replace(/\D/g, '').slice(0, 6);
    if (cleanPin.length < 6) return;

    setIsCheckingPincode(true);
    try {
      const res = await calculateDeliveryFee(cleanPin, totalPrice, deliverySettings);
      setPincodeResult(res);
      setPincodeStatus(res.valid ? 'valid' : 'invalid');
      if (Number(res.distanceKm || 0) > 300) {
        setContactOwnerChecked(true);
      }
    } catch (err) {
      console.warn('Pincode check error:', err);
    } finally {
      setIsCheckingPincode(false);
    }
  };

  return (
    <div className="min-h-screen store-canvas-light text-[#1F1A15] pb-28 transition-colors duration-500">
      {/* 1. BREADCRUMBS */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4">
        <div className="flex items-center gap-2 text-xs font-sans-ui text-[#8C8377]">
          <Link href="/" className="hover:text-[#1F1A15] transition">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-[#1F1A15] transition">
            Store
          </Link>
          {hasDisplayValue(product.category) && (
            <>
              <span>/</span>
              <span className="font-medium text-[#6B6357]">{product.category}</span>
            </>
          )}
          <span>/</span>
          <span className="text-[#8C6208] font-bold truncate max-w-[220px] sm:max-w-none">
            {product.name}
          </span>
        </div>
      </div>

      {/* 2. MAIN 2-COLUMN PDP LAYOUT (LIGHT SPIRITUAL LUXURY) */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* LEFT COLUMN: PRODUCT MEDIA GALLERY */}
          <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-28">
            {/* Main Image */}
            <div className="relative aspect-square w-full rounded-3xl overflow-hidden bg-[#FFFFFF] border border-[#EDE6DA] shadow-xl group">
              <Image
                src={product.images[selectedImageIndex] || product.images[0]}
                alt={product.name}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover group-hover:scale-105 transition-transform duration-700"
                priority
              />

              {/* Floating Variant Tag (Only when a real variant is selected) */}
              {variantLabelToUse && (
                <div className="absolute top-4 left-4 z-10">
                  <span className="px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-[#8C6208] text-xs font-mono font-bold tracking-wider border border-[#D4AF37]/50 shadow-md">
                    {variantLabelToUse}
                  </span>
                </div>
              )}

              {/* Discount Tag Top-Right (Only when genuine discount > 0) */}
              {discountPercent > 0 && (
                <div className="absolute top-4 right-4 z-10 px-3 py-1 rounded-full bg-[#BA3C2A] text-white text-xs font-mono font-bold shadow-lg">
                  {discountPercent}% OFF
                </div>
              )}
            </div>

            {/* Thumbnails */}
            {product.images && product.images.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-2">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 transition-all flex-shrink-0 ${
                      selectedImageIndex === idx
                        ? 'border-[#D4AF37] scale-105 shadow-md ring-2 ring-[#D4AF37]/30'
                        : 'border-[#EDE6DA] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <Image src={img} alt={`Thumbnail ${idx}`} fill sizes="80px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: HIGH-CONVERTING 3D PURCHASE ENGINE */}
          <div className="lg:col-span-5 space-y-6">
            {/* Header: Discount Badge, Title, Ratings */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {discountPercent > 0 && (
                  <span className="px-3 py-1 rounded-md bg-[#BA3C2A]/10 border border-[#BA3C2A]/30 text-[#BA3C2A] text-[11px] font-mono font-bold uppercase tracking-wider">
                    {discountPercent}% OFF{product.isBestSeller ? ' • BESTSELLER' : ''}
                  </span>
                )}
                {availableStock > 0 ? (
                  <span className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-mono font-bold uppercase tracking-wider">
                    {availableStock} in stock
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-mono font-bold uppercase tracking-wider">
                    Out of stock / Not available
                  </span>
                )}
              </div>

              <h1 className="font-editorial text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#1F1A15] leading-tight text-3d-title-light">
                {product.name}
              </h1>

              {/* Category & Collection Pills (No internal Product ID exposed) */}
              {(hasDisplayValue(product.category) || hasDisplayValue(product.collection)) && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {hasDisplayValue(product.category) && (
                    <span className="text-xs font-mono text-[#8C8377]">
                      Category: <strong className="text-[#1F1A15]">{product.category}</strong>
                    </span>
                  )}
                  {hasDisplayValue(product.collection) && (
                    <span className="text-xs font-mono text-[#79539B] bg-[#EAE2F2] px-2.5 py-0.5 rounded-full border border-[#79539B]/25 font-semibold">
                      {product.collection}
                    </span>
                  )}
                </div>
              )}

              {hasDisplayValue(product.subtitle) && (
                <p className="text-xs text-[#6B6357] font-sans-ui leading-relaxed">
                  {product.subtitle}
                </p>
              )}

              {/* Live Approved Customer Rating Summary (No Dummy Reviews/Counts) */}
              <a
                href="#customer-reviews"
                className="inline-flex items-center gap-2 pt-1 text-xs font-sans-ui hover:underline"
              >
                {approvedReviews.length > 0 ? (
                  <>
                    <div className="flex items-center">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= Math.round(averageReviewRating)
                              ? 'fill-[#D4AF37] text-[#D4AF37]'
                              : 'text-stone-300 fill-transparent'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-bold text-[#1F1A15] text-sm">{averageReviewRating.toFixed(1)}</span>
                    <span className="text-[#8C8377]">
                      ({approvedReviews.length} Verified {approvedReviews.length === 1 ? 'Review' : 'Reviews'})
                    </span>
                  </>
                ) : (
                  <span className="text-[#8C8377]">Be the first to review</span>
                )}
              </a>
            </div>

            {/* Price Display */}
            <div className="p-5 rounded-2xl store-card-light space-y-2">
              <div className="flex items-baseline gap-3">
                <span className="font-display text-3xl sm:text-4xl font-bold text-[#1F1A15]">
                  ₹{unitPrice}
                </span>
                {originalUnitPrice > unitPrice && (
                  <>
                    <span className="text-base text-[#9E9589] font-mono line-through">
                      ₹{originalUnitPrice}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-mono font-bold">
                      Save ₹{originalUnitPrice - unitPrice}
                    </span>
                  </>
                )}
              </div>

            </div>

            {/* Conditional Admin-Configured Variants (Only displayed if admin added variants in Tab 5) */}
            {activeVariants.length > 0 && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-[#1F1A15] font-bold uppercase tracking-wider">
                    Select Specification / Variant:
                  </span>
                  {variantLabelToUse && (
                    <span className="text-[#8C6208] font-bold">{variantLabelToUse}</span>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {productSellingPrice > 0 &&
                    activeVariants.every((v) => Number(v.price) > productSellingPrice) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVariant(null);
                          setSelectedSize('');
                          setStockError('');
                          setQuantity(1);
                        }}
                        className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                          !selectedVariant
                            ? 'bg-[#FFF9EE] border-[#D4AF37] ring-1 ring-[#D4AF37]/50 shadow-md text-[#1F1A15]'
                            : 'bg-white border-[#EDE6DA] hover:border-[#D4AF37]/60 text-[#6B6357]'
                        }`}
                      >
                        <div className="font-bold text-xs truncate">Standard Edition</div>
                        <div className="flex items-center justify-between mt-1 text-[11px]">
                          <span className="text-[#8C6208] font-bold">₹{productSellingPrice}</span>
                        </div>
                      </button>
                    )}
                  {activeVariants.map((v, idx) => {
                    const isSelected = selectedVariant?.id ? selectedVariant.id === v.id : selectedVariant?.name === v.name;
                    const vOutOfStock = Number(v.stock ?? 0) <= 0;
                    return (
                      <button
                        key={v.id || idx}
                        type="button"
                        disabled={vOutOfStock}
                        onClick={() => {
                          setSelectedVariant(v);
                          setSelectedSize(v.name || v.variant_name || '');
                          setStockError('');
                          setQuantity(1);
                        }}
                        className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                          isSelected
                            ? 'bg-[#FFF9EE] border-[#D4AF37] ring-1 ring-[#D4AF37]/50 shadow-md text-[#1F1A15]'
                            : 'bg-white border-[#EDE6DA] hover:border-[#D4AF37]/60 text-[#6B6357]'
                        } ${vOutOfStock ? 'opacity-40 cursor-not-allowed' : ''}`}
                      >
                        <div className="font-bold text-xs truncate">{v.name || v.variant_name}</div>
                        <div className="flex items-center justify-between mt-1 text-[11px]">
                          <span className="text-[#8C6208] font-bold">₹{v.price || product.price}</span>
                          {(v.sizeOrWeight || v.beadSize) && (
                            <span className="text-[10px] text-[#8C8377] font-mono">{v.sizeOrWeight || v.beadSize}</span>
                          )}
                        </div>
                        {vOutOfStock && (
                          <span className="text-[9px] font-mono text-rose-600 font-bold mt-1">Out of stock</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Action Buttons: Stock-Capped Stepper + Add to Cart + Express Checkout */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                {/* 3D Quantity Stepper with Direct Entry */}
                <div className="flex items-center border border-[#E0D7C7] rounded-xl bg-[#FFFFFF] p-1 shadow-inner">
                  <button
                    type="button"
                    disabled={availableStock <= 0 || quantity <= 1}
                    onClick={handleDecreaseQty}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#1F1A15] hover:bg-[#F4EFE6] text-sm font-bold transition disabled:opacity-40 cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, availableStock)}
                    disabled={availableStock <= 0}
                    value={quantity}
                    onChange={(e) => handleQuantityInput(e.target.value)}
                    aria-label="Quantity"
                    className="w-10 text-center text-xs font-mono font-bold text-[#1F1A15] bg-transparent focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <button
                    type="button"
                    disabled={availableStock <= 0}
                    onClick={handleIncreaseQty}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-[#1F1A15] hover:bg-[#F4EFE6] text-sm font-bold transition disabled:opacity-40 cursor-pointer"
                  >
                    +
                  </button>
                </div>

                {/* 3D Add to Cart Button */}
                <button
                  type="button"
                  disabled={availableStock <= 0}
                  onClick={handleAddToCart}
                  className={`flex-1 py-3.5 px-4 rounded-xl font-option text-xs font-bold transition flex items-center justify-center gap-2 shadow-md ${
                    availableStock <= 0
                      ? 'bg-stone-300 text-stone-600 cursor-not-allowed'
                      : 'cta-3d-gold text-white cursor-pointer'
                  }`}
                >
                  {availableStock <= 0 ? (
                    <span>OUT OF STOCK / NOT AVAILABLE</span>
                  ) : addedNotice ? (
                    <>
                      <Check className="w-4 h-4 text-white" />
                      <span>Added to Your Cart!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>ADD TO YOUR CART &bull; ₹{totalPrice}</span>
                    </>
                  )}
                </button>

                {/* Save to Wishlist Button */}
                {(() => {
                  const isSaved = wishlistIds.includes(String(product.id));
                  return (
                    <button
                      type="button"
                      onClick={() => toggleWishlist(user?.id, product.id, () => openAuthModal('login'))}
                      title={isSaved ? 'Remove from Wishlist' : 'Save to Wishlist'}
                      aria-label={isSaved ? 'Remove from Wishlist' : 'Save to Wishlist'}
                      className={`p-3.5 rounded-xl border transition shadow-xs cursor-pointer flex items-center justify-center ${
                        isSaved
                          ? 'bg-rose-50 border-rose-300 text-rose-600'
                          : 'bg-white border-[#E0D7C7] text-[#6B6357] hover:border-rose-300 hover:text-rose-600'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isSaved ? 'fill-rose-500 text-rose-600' : ''}`} />
                    </button>
                  );
                })()}
              </div>

              {stockError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                  <span>{stockError}</span>
                </div>
              )}

              {/* High-Intent Instant Express Checkout 3D Button */}
              <button
                type="button"
                disabled={availableStock <= 0}
                onClick={handleInstantBuy}
                className={`w-full py-4 px-6 rounded-2xl font-option text-sm font-extrabold uppercase tracking-wider flex items-center justify-center gap-2.5 transition-all ${
                  availableStock <= 0
                    ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                    : 'cta-3d-red text-white transform hover:scale-101 active:scale-99 cursor-pointer'
                }`}
              >
                <Zap className="w-4 h-4 fill-white text-white" />
                <span>EXPRESS CHECKOUT &bull; INSTANT BUY (PREPAID)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            {/* Express Delivery & Pincode Checker */}
            <div className="p-4 sm:p-5 rounded-2xl store-card-light space-y-3.5 border border-[#EDE6DA] shadow-sm">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-option uppercase text-[#1F1A15] font-bold flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-[#B8860B]" />
                  <span>Check Express Delivery Date</span>
                </span>
                <span className="text-[10px] font-mono text-emerald-800 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                  <span>Shipping: 6&ndash;8 Working Days</span>
                </span>
              </div>

              {/* Delivery Guidelines Clause */}
              <div className="text-[11px] text-[#6B6357] font-sans-ui space-y-1.5 bg-[#FFFBF4] p-3 rounded-xl border border-[#EDE6DA]/90">
                <div className="flex items-start gap-1.5 text-[#4A4237]">
                  <Clock className="w-3.5 h-3.5 text-[#B8860B] flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Dispatch &amp; Transit:</strong> <strong>6&ndash;8 Working days</strong> required to ship and deliver the order.
                  </span>
                </div>
                <div className="flex items-start gap-1.5 text-[#4A4237]">
                  <MapPin className="w-3.5 h-3.5 text-[#B8860B] flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>Coverage:</strong> Delivery is only available to <strong>cities and taluk places</strong>, or to the nearest delivery agent office assigned.
                  </span>
                </div>
              </div>

              {/* Pincode Input Form */}
              <form onSubmit={handleCheckPincode} className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="Enter 6-digit Pincode (e.g. 411001, 560001)"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] border border-[#E0D7C7] text-xs text-[#1F1A15] placeholder:text-[#9E9589] focus:outline-none focus:border-[#D4AF37] font-mono shadow-inner"
                />
                <button
                  type="submit"
                  disabled={isCheckingPincode || pincode.length < 6}
                  className="cta-3d-gold px-5 py-2.5 rounded-xl text-xs font-bold text-white cursor-pointer disabled:opacity-50 transition shadow-sm"
                >
                  {isCheckingPincode ? 'Checking…' : 'Check'}
                </button>
              </form>

              {/* Result State: Valid */}
              {pincodeStatus === 'valid' && pincodeResult && (
                <div className="space-y-3 pt-1 animate-fade-in">
                  <div className="p-3.5 rounded-xl bg-gradient-to-r from-emerald-50 via-emerald-100/40 to-emerald-50 border border-emerald-200 text-emerald-950 text-xs space-y-2 font-sans-ui shadow-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                        <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>
                          {pincodeResult.city ? `${pincodeResult.city}, ${pincodeResult.state}` : pincodeResult.state}
                        </span>
                      </div>
                      <span className="text-[10.5px] font-mono px-2 py-0.5 rounded bg-emerald-200/70 font-bold text-emerald-800">
                        ~{pincodeResult.distanceKm || 0} km from Pune Sanctuary
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-emerald-200/60 text-emerald-900">
                      <span>
                        Estimated Arrival: <strong>6&ndash;8 Working Days</strong>
                      </span>
                      <span className="font-mono font-bold">
                        {pincodeResult.isFree ? (
                          <span className="text-emerald-700 font-bold">FREE DELIVERY</span>
                        ) : (
                          `₹${pincodeResult.fee} Delivery Fee`
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Distance Above 300 KMs: Contact Owner Checkbox & Direct Action */}
                  {Number(pincodeResult.distanceKm || 0) > 300 && (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-2.5 shadow-xs">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold text-amber-900">
                            Location is above 300 km ({pincodeResult.distanceKm} km from Pune HQ)
                          </p>
                          <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                            Delivery is available to cities and taluk places or the nearest delivery agent office assigned. Please check the box below to coordinate with the owner.
                          </p>
                        </div>
                      </div>

                      <label className="flex items-start gap-2.5 p-2 rounded-lg bg-white/80 border border-amber-200 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={contactOwnerChecked}
                          onChange={(e) => setContactOwnerChecked(e.target.checked)}
                          className="w-4 h-4 accent-[#B8860B] rounded mt-0.5 cursor-pointer"
                        />
                        <span className="text-[11.5px] text-[#4A4237] leading-tight font-medium">
                          <strong>Contact the Owner:</strong> Location is above 300 km range. Confirm city / taluk delivery agent routing.
                        </span>
                      </label>

                      {contactOwnerChecked && (
                        <div className="pt-1 flex flex-wrap items-center gap-2 animate-fade-in">
                          <a
                            href={`https://wa.me/919111716355?text=${encodeURIComponent(
                              `Hello Soumyaa Naveen, I am ordering ${product.name} to Pincode ${pincode} (${pincodeResult.city}, ${pincodeResult.state} - ~${pincodeResult.distanceKm} km distance). Please confirm delivery availability to my city/taluk place or nearest agent office.`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-mono text-[11px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm transition"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp Owner (+91 91117 16355)</span>
                          </a>

                          <a
                            href="tel:+919111716355"
                            className="py-2 px-3 rounded-lg bg-[#1F1A15] hover:bg-black text-[#D4AF37] font-mono text-[11px] font-bold flex items-center gap-1.5 transition"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>Call</span>
                          </a>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Distance <= 300 KM Standard Note */}
                  {Number(pincodeResult.distanceKm || 0) <= 300 && (
                    <div className="flex items-center justify-between text-[11px] text-[#6B6357] px-1">
                      <span>✓ Standard regional dispatch active (6&ndash;8 working days).</span>
                      <a
                        href={`https://wa.me/919111716355?text=${encodeURIComponent(
                          `Hello Soumyaa, I have a delivery inquiry for Pincode ${pincode} (${product.name}).`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#8C6208] hover:underline font-mono font-semibold"
                      >
                        Contact Owner?
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Result State: Invalid */}
              {pincodeStatus === 'invalid' && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 font-sans-ui">
                  <span className="font-semibold">Please enter a valid 6-digit Indian PIN code.</span>
                </div>
              )}
            </div>



            {/* ABOUT PRODUCT — Zero Hardcoded Badges, Purely Dynamic Fields Only */}
            {(() => {
              const featureBadges = [
                Boolean(product.isNewArrival || product.new_arrival) && { label: 'New Arrival', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
                Boolean(product.isBestSeller || product.bestseller) && { label: 'Best Seller', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
                Boolean(product.isLimitedEdition || product.limited_edition) && { label: 'Limited Edition', cls: 'bg-purple-50 text-purple-800 border-purple-200' },
                Boolean(product.isPremiumCollection || product.premium_collection) && { label: 'Premium Masterwork', cls: 'bg-stone-900 text-amber-300 border-amber-500/40' },
                Boolean(product.isFeatured || product.featured) && { label: 'Featured Showcase', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
                Boolean(product.isOnSale || product.is_on_sale) && { label: 'On Sale', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
              ].filter(Boolean);

              const metadataItems = [
                { label: 'Category', value: product.category },
                { label: 'Collection', value: product.collection },
                { label: 'Crystal Family', value: product.crystalType || product.crystal_type },
                { label: 'Zodiac Compatibility', value: product.zodiac },
                { label: 'Chakra Resonance', value: product.chakra },
                { label: 'Elemental Force', value: product.element },
              ].filter((m) => hasDisplayValue(m.value));

              const showShortDesc =
                hasDisplayValue(product.shortDescription) && product.shortDescription !== product.subtitle;

              const combinedHealingCleansing =
                product.healingCleansing ||
                product.healing_cleansing_instructions ||
                [product.healingBenefits || product.healing_benefits, product.careInstructions || product.care_instructions]
                  .filter(hasDisplayValue)
                  .join('\n\n');
              const showHealingCleansing = hasDisplayValue(combinedHealingCleansing);
              const showDescription =
                hasDisplayValue(product.description) &&
                product.description !== product.shortDescription &&
                product.description !== combinedHealingCleansing;

              const validAttrs = (product.customAttributes || product.custom_attributes || []).filter(
                (attr) => attr && hasDisplayValue(attr.name) && hasDisplayValue(attr.values)
              );

              if (
                featureBadges.length === 0 &&
                metadataItems.length === 0 &&
                !showShortDesc &&
                !showDescription &&
                !showHealingCleansing &&
                activeVariants.length === 0 &&
                validAttrs.length === 0
              ) {
                return null;
              }

              return (
                <section className="p-5 sm:p-6 rounded-2xl bg-white border border-[#EDE6DA] shadow-sm space-y-5" aria-label="About Product">
                  <div className="flex items-center justify-between pb-2.5 border-b border-[#EDE6DA]">
                    <h2 className="font-editorial text-lg font-bold text-[#1F1A15] flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#B8860B]" />
                      <span>About Product</span>
                    </h2>
                  </div>

                  {featureBadges.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {featureBadges.map((b) => (
                        <span key={b.label} className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border ${b.cls}`}>
                          {b.label}
                        </span>
                      ))}
                    </div>
                  )}

                  {metadataItems.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {metadataItems.map((m) => (
                        <div key={m.label} className="p-3 rounded-xl bg-[#FDFBF7] border border-[#EDE6DA]">
                          <span className="text-[10px] text-[#8C8377] block font-mono uppercase">{m.label}</span>
                          <span className="text-xs font-semibold text-[#1F1A15] mt-0.5 block">{m.value}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {showShortDesc && (
                    <div className="text-xs text-[#4A4237] bg-[#FFFBF4] border border-[#EDE6DA] p-3.5 rounded-xl leading-relaxed">
                      {product.shortDescription}
                    </div>
                  )}

                  {showDescription && (
                    <div className="space-y-1.5 pt-2 border-t border-[#EDE6DA]">
                      <FormattedRichDescription content={product.description} />
                    </div>
                  )}

                  {showHealingCleansing && (
                    <div className="space-y-1.5 pt-2 border-t border-[#EDE6DA]">
                      <h3 className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#8C6208]">
                        Healing &amp; Cleansing Instructions
                      </h3>
                      <FormattedRichDescription content={combinedHealingCleansing} />
                    </div>
                  )}

                  {activeVariants.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-[#EDE6DA]">
                      <h3 className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#8C6208]">
                        Available Variants
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {activeVariants.map((v, idx) => (
                          <span
                            key={v.id || idx}
                            className="px-3 py-1.5 rounded-xl bg-[#FDFBF7] border border-[#EDE6DA] text-xs font-semibold text-[#1F1A15]"
                          >
                            {v.name || v.variant_name}
                            {Number(v.price) > 0 ? ` — ₹${Number(v.price).toLocaleString('en-IN')}` : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {validAttrs.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-[#EDE6DA]">
                      <h3 className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#8C6208]">
                        Specifications &amp; Custom Attributes
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {validAttrs.map((attr, idx) => {
                          const cleanVals = (Array.isArray(attr.values) ? attr.values : [attr.values])
                            .filter(hasDisplayValue)
                            .join(', ');
                          return (
                            <div key={attr.id || idx} className="p-3 rounded-xl bg-[#FDFBF7] border border-[#EDE6DA] flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-[#6B6357]">{attr.name}</span>
                              <span className="font-bold text-[#1F1A15] text-right">{cleanVals}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>
              );
            })()}

            {/* Return Policy & Compulsory Unboxing Video Accordion */}
            <div className="space-y-3 pt-2">
              <div className="rounded-2xl store-card-light overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggleAccordion('returns')}
                  className="w-full p-4 flex items-center justify-between text-xs font-editorial font-bold text-[#1F1A15] hover:bg-[#FDFBF7]"
                >
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#B8860B]" />
                    <span>Return Policy &amp; Compulsory Unboxing Video</span>
                  </div>
                  {openAccordions.returns ? <ChevronUp className="w-4 h-4 text-[#B8860B]" /> : <ChevronDown className="w-4 h-4 text-[#B8860B]" />}
                </button>
                {openAccordions.returns && (
                  <div className="p-4 pt-0 text-xs text-[#6B6357] space-y-2 border-t border-[#EDE6DA] font-sans-ui leading-relaxed">
                    <p>
                      <strong>Compulsory Unboxing Video Requirement:</strong> For all return, replacement, or transit damage claims, a continuous uncut unboxing video is <strong>compulsorily required</strong> (recorded from the sealed parcel opening to crystal inspection without pauses or edits).
                    </p>
                    <p>
                      <strong>Contact the Owner:</strong> Please contact Founder Soumyaa Naveen directly on WhatsApp/Call at <strong>+91 91117 16355</strong> within 7 days of delivery to initiate any return or replacement.
                    </p>
                    <p className="text-[11px] text-[#8C8377] italic">
                      *Note: Due to sacred energetic consecration, opened or handled crystals cannot be returned for change of mind.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* VERIFIED BUYER WRITE A REVIEW SECTION (Visible ONLY to eligible verified buyers) */}
        {(reviewEligibility.eligible || reviewToast || reviewEligibility.alreadyReviewed) && (
          <section className="mt-10 p-6 sm:p-8 rounded-3xl bg-white border border-[#EDE6DA] shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EDE6DA] pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-mono font-bold mb-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verified Buyer</span>
                </div>
                <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#1F1A15]">
                  Write a Review
                </h2>
              </div>
              {reviewEligibility.orderNumber && (
                <span className="text-xs font-mono text-[#6B6357] bg-[#FDFBF7] px-3 py-1 rounded-xl border border-[#EDE6DA]">
                  Verified Order: {reviewEligibility.orderNumber}
                </span>
              )}
            </div>

            {reviewToast && (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <span>{reviewToast}</span>
              </div>
            )}

            {reviewEligibility.alreadyReviewed && !reviewToast && (
              <div className="p-4 rounded-2xl bg-[#FAF8FD] border border-[#EAE2F2] text-xs text-[#29242D] flex items-center justify-between gap-3">
                <span>
                  Thank you for sharing your review for <strong>{product.name}</strong>.
                </span>
                <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-mono font-bold uppercase text-[10px]">
                  {reviewEligibility.existingStatus === 'approved' ? 'Approved' : 'Pending Approval'}
                </span>
              </div>
            )}

            {reviewEligibility.eligible && (
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                {reviewError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    <span>{reviewError}</span>
                  </div>
                )}

                {/* Star Rating Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase tracking-wider font-bold text-[#6B6357] block">
                    Star Rating *
                  </label>
                  <div className="flex items-center gap-1.5" onMouseLeave={() => setHoverStar(0)}>
                    {[1, 2, 3, 4, 5].map((starIdx) => {
                      const active = (hoverStar || reviewRating) >= starIdx;
                      return (
                        <button
                          key={starIdx}
                          type="button"
                          onClick={() => setReviewRating(starIdx)}
                          onMouseEnter={() => setHoverStar(starIdx)}
                          className="p-1 cursor-pointer transition-transform hover:scale-110"
                          aria-label={`Rate ${starIdx} stars`}
                        >
                          <Star
                            className={`w-7 h-7 transition-colors ${
                              active ? 'text-[#D4AF37] fill-[#D4AF37]' : 'text-stone-300 fill-transparent'
                            }`}
                          />
                        </button>
                      );
                    })}
                    <span className="text-xs font-mono font-bold text-[#8C6208] ml-2">
                      {hoverStar || reviewRating} / 5
                    </span>
                  </div>
                </div>

                {/* Feedback Textarea */}
                <div className="space-y-1.5">
                  <label className="text-xs font-mono uppercase tracking-wider font-bold text-[#6B6357] block">
                    Your Feedback *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={reviewFeedback}
                    onChange={(e) => setReviewFeedback(e.target.value)}
                    placeholder="Share your honest experience with this crystal specimen..."
                    className="w-full rounded-2xl border border-[#E0D7C7] bg-[#FDFBF7] p-3.5 text-sm text-[#1F1A15] placeholder:text-[#9E9589] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>

                {/* Multi-Photo Upload (up to 3 photos -> `product-reviews` bucket) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-mono uppercase tracking-wider font-bold text-[#6B6357]">
                      Upload Product Photos (Optional, up to 3)
                    </label>
                    <span className="text-[11px] font-mono text-[#8C8377]">
                      {reviewFiles.length} / 3 attached
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {reviewPreviews.map((previewUrl, idx) => (
                      <div
                        key={idx}
                        className="relative w-20 h-20 rounded-xl overflow-hidden border border-[#E0D7C7] shadow-xs"
                      >
                        <img
                          src={previewUrl}
                          alt={`Selected preview ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveReviewPhoto(idx)}
                          className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-rose-600 cursor-pointer"
                          aria-label="Remove photo"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}

                    {reviewFiles.length < 3 && (
                      <label className="w-20 h-20 rounded-xl border-2 border-dashed border-[#D4AF37]/60 hover:border-[#D4AF37] bg-[#FFFBF4] flex flex-col items-center justify-center gap-1 text-[#8C6208] cursor-pointer transition">
                        <Camera className="w-5 h-5" />
                        <span className="text-[10px] font-semibold">Add Photo</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/jpg"
                          multiple
                          onChange={handleReviewPhotosSelected}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingReview || !reviewRating || !reviewFeedback.trim()}
                  className="px-6 py-3 rounded-xl bg-[#79539B] hover:bg-[#684587] text-white font-bold text-xs uppercase tracking-wider flex items-center gap-2 shadow-md transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSubmittingReview ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting Review...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Submit Review for Approval</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </section>
        )}

        {/* DYNAMIC LIVE CUSTOMER REVIEWS SECTION (Strictly Admin-Approved Reviews) */}
        <section
          id="customer-reviews"
          className="mt-10 p-6 sm:p-8 rounded-3xl bg-white border border-[#EDE6DA] shadow-sm space-y-6"
          aria-label="Customer Reviews"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#EDE6DA] pb-5">
            <div>
              <h2 className="font-editorial text-2xl font-bold text-[#1F1A15]">
                Customer Reviews
              </h2>
              {approvedReviews.length > 0 ? (
                <div className="flex items-center gap-2.5 mt-1.5">
                  <div className="flex items-center">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= Math.round(averageReviewRating)
                            ? 'fill-[#D4AF37] text-[#D4AF37]'
                            : 'text-stone-300 fill-transparent'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-bold text-base text-[#1F1A15]">
                    {averageReviewRating.toFixed(1)} out of 5
                  </span>
                  <span className="text-xs text-[#6B6357] font-mono">
                    ({approvedReviews.length} Verified {approvedReviews.length === 1 ? 'Review' : 'Reviews'})
                  </span>
                </div>
              ) : (
                <p className="text-xs text-[#8C8377] mt-1">
                  0 approved customer reviews yet
                </p>
              )}
            </div>

            {!user && (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="px-4 py-2 rounded-xl bg-[#EAE2F2] hover:bg-[#79539B] text-[#79539B] hover:text-white text-xs font-bold transition cursor-pointer self-start sm:self-auto"
              >
                Sign in if you purchased to review
              </button>
            )}
          </div>

          {loadingReviews ? (
            <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#8C8377]">
              <Loader2 className="w-4 h-4 animate-spin text-[#B8860B]" />
              <span>Loading approved reviews...</span>
            </div>
          ) : approvedReviews.length === 0 ? (
            <div className="py-8 text-center space-y-2 bg-[#FDFBF7] rounded-2xl border border-[#EDE6DA]">
              <Star className="w-7 h-7 text-[#D4AF37]/60 mx-auto" />
              <p className="font-editorial text-base font-bold text-[#1F1A15]">
                Be the first to review
              </p>
              <p className="text-xs text-[#6B6357] max-w-md mx-auto">
                Verified customers who have received their order can share their feedback and photos right here once approved.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {approvedReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="p-5 rounded-2xl bg-[#FDFBF7] border border-[#EDE6DA] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#1F1A15]">
                            {rev.customerName}
                          </span>
                          {rev.isVerifiedBuyer && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-mono font-bold">
                              <ShieldCheck className="w-3 h-3" />
                              <span>Verified Buyer</span>
                            </span>
                          )}
                        </div>
                        {rev.createdAt && (
                          <span className="text-[11px] text-[#8C8377] font-mono block mt-0.5">
                            {new Date(rev.createdAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= rev.rating
                                ? 'fill-[#D4AF37] text-[#D4AF37]'
                                : 'text-stone-300 fill-transparent'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {rev.title && (
                      <h4 className="font-bold text-xs text-[#1F1A15]">
                        {rev.title}
                      </h4>
                    )}

                    <p className="text-xs sm:text-sm text-[#4A4237] leading-relaxed">
                      {rev.feedback}
                    </p>
                  </div>

                  {rev.imageUrls && rev.imageUrls.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EDE6DA]/70">
                      {rev.imageUrls.map((imgUrl, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setReviewLightbox(imgUrl)}
                          className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#E0D7C7] hover:border-[#D4AF37] cursor-pointer group"
                          title="Click to enlarge photo"
                        >
                          <img
                            src={imgUrl}
                            alt={`Verified review photo ${idx + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <ZoomIn className="w-3.5 h-3.5" />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        {reviewLightbox && (
          <div
            onClick={() => setReviewLightbox(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-2xl max-h-[85vh] bg-white rounded-2xl overflow-hidden shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setReviewLightbox(null)}
                className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/70 text-white hover:bg-black cursor-pointer"
                aria-label="Close photo"
              >
                <X className="w-5 h-5" />
              </button>
              <img
                src={reviewLightbox}
                alt="Customer review photo enlarged"
                className="max-h-[82vh] w-auto object-contain"
              />
            </div>
          </div>
        )}
      </main>

      {/* 3. MOBILE STICKY BOTTOM PURCHASE BAR */}
      <div className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-[#FFFFFF]/95 backdrop-blur-2xl border-t border-[#EDE6DA] p-3.5 shadow-2xl flex items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-mono text-[#8C8377] block truncate max-w-[130px]">
            {product.name}
          </span>
          <span className="font-display text-lg font-bold text-[#1F1A15]">
            ₹{unitPrice}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-1 justify-end">
          <button
            type="button"
            disabled={availableStock <= 0}
            onClick={handleAddToCart}
            className="p-2.5 rounded-xl bg-[#F4EFE6] text-[#1F1A15] border border-[#E0D7C7] disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label="Add to cart"
          >
            <ShoppingBag className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={availableStock <= 0}
            onClick={handleInstantBuy}
            className={`py-2.5 px-4 rounded-xl font-option text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-lg flex-1 ${
              availableStock <= 0
                ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                : 'cta-3d-red text-white'
            }`}
          >
            <Zap className="w-3.5 h-3.5 fill-white" />
            <span>{availableStock <= 0 ? 'OUT OF STOCK' : 'BUY NOW'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
