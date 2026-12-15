'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Sparkles,
  Save,
  Eye,
  Layers,
  Image as ImageIcon,
  DollarSign,
  FileText,
  Tag,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Table as TableIcon,
  Quote,
  Star,
  Zap,
  SlidersHorizontal,
  Flame,
  Plus,
  Trash2,
  Copy,
  Check,
  ChevronRight,
  ChevronDown,
  HelpCircle,
  Search,
} from 'lucide-react';
import LuxuryImageUploader from './LuxuryImageUploader';
import LuxuryVariantBuilder from './LuxuryVariantBuilder';
import ProductPreviewModal from './ProductPreviewModal';
import { supabase, saveProductToSupabase, getSupabaseStoreFilters, saveSupabaseStoreFilters } from '../lib/supabase';
import { useAuthStore, hasValidBackendJwt } from '../store/useAuth';
import { DISCOVERY_PILLARS, formatProductMultiTags, getFilterLabel } from '../lib/discoveryTaxonomy';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || '';

const CRYSTAL_CATEGORIES = [
  'None',
  'Energy Bands',
  'Tumble Stones',
  'Raw Geodes',
  'Sacred Malas',
  'Pendants & Talismans',
  'Crystal Spheres',
  'Energy Wands',
  'Bracelet',
  'Mala',
  'Home Decor',
  'Other',
];

const CRYSTAL_COLLECTIONS = [
  'None',
  'Celestial Sanctuary',
  'Earth Matrix Geodes',
  'Solfeggio Harmonic Attuned',
  'Vedic Heritage Talismans',
  'Founders Private Vault',
];

const CRYSTAL_TYPES = [
  'None',
  'Pyrite',
  'Amethyst',
  'Clear Quartz',
  "Tiger's Eye",
  'Labradorite',
  'Citrine',
  'Moldavite',
  'Rose Quartz',
  'Black Tourmaline',
  'Emerald',
  'Carnelian',
  'Selenite',
  'Aquamarine',
  'Lapis Lazuli',
  'Malachite',
  'Green Jade',
  'Smoky Quartz',
];

const ZODIAC_OPTIONS = [
  'None',
  'All Zodiac Signs',
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
  'Leo, Sagittarius, Aries',
  'Taurus, Libra',
];

const CHAKRA_OPTIONS = [
  'None',
  'All 7 Chakras',
  'Root Chakra (Muladhara)',
  'Sacral Chakra (Svadhishthana)',
  'Solar Plexus Chakra (Manipura)',
  'Heart Chakra (Anahata)',
  'Throat Chakra (Vishuddha)',
  'Third Eye Chakra (Ajna)',
  'Crown Chakra (Sahasrara)',
  'Solar Plexus & Sacral',
  'Crown & Third Eye',
];

const ELEMENT_OPTIONS = [
  'None',
  'Earth',
  'Fire',
  'Water',
  'Air',
  'Ether / Akasha',
  'Earth & Fire',
  'Water & Ether',
];

/**
 * Reusable Combobox / Creatable Select supporting "None", preset selection,
 * and free-text custom value entry.
 */
function CreatableSelectField({
  label,
  labelClassName = 'text-xs font-semibold text-slate-700',
  value,
  options = [],
  onChange,
  placeholder = 'Select or type custom value...',
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = React.useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = useMemo(() => {
    const normalized = options.includes('None') ? options : ['None', ...options];
    const q = query.trim().toLowerCase();
    if (!q) return normalized;
    return normalized.filter((opt) => opt.toLowerCase().includes(q));
  }, [options, query]);

  return (
    <div ref={wrapperRef} className="space-y-1.5 relative">
      <label className={labelClassName}>{label}</label>
      <div className="relative flex items-center">
        <input
          type="text"
          value={value ?? ''}
          onFocus={() => {
            setQuery('');
            setOpen(true);
          }}
          onChange={(e) => {
            onChange(e.target.value);
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className="w-full bg-white border border-slate-300 rounded-xl pl-3.5 pr-9 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
        />
        <button
          type="button"
          onClick={() => {
            setQuery('');
            setOpen((prev) => !prev);
          }}
          aria-label={`Toggle ${label} options`}
          className="absolute right-2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 mt-1 max-h-52 overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-xl z-40 py-1 text-xs">
          {filteredOptions.map((opt) => {
            const isSelected = String(value || '').toLowerCase() === opt.toLowerCase();
            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  onChange(opt);
                  setOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2 flex items-center justify-between hover:bg-amber-50 transition-colors cursor-pointer ${
                  isSelected ? 'bg-amber-50/90 text-amber-900 font-bold' : 'text-slate-700'
                }`}
              >
                <span>{opt}</span>
                {isSelected && <Check className="w-3.5 h-3.5 text-amber-600" />}
              </button>
            );
          })}
          {value &&
            value.trim() &&
            !options.some((o) => o.toLowerCase() === value.trim().toLowerCase()) && (
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full text-left px-3.5 py-2 border-t border-slate-100 text-amber-800 bg-amber-50/50 font-semibold hover:bg-amber-100/70 cursor-pointer"
              >
                Use custom: &ldquo;{value.trim()}&rdquo;
              </button>
            )}
        </div>
      )}
    </div>
  );
}

export default function AdvancedProductWorkspace({
  isOpen,
  onClose,
  initialProduct = null,
  onSaveSuccess,
  existingProducts = [],
}) {
  if (!isOpen) return null;

  const { token } = useAuthStore();

  // Active Tab State (8 Tabs)
  const [activeTab, setActiveTab] = useState('general'); // 'general' | 'media' | 'pricing' | 'inventory' | 'variants' | 'attributes' | 'filters' | 'features'

  // Master Product Form State
  const [productData, setProductData] = useState({
    name: '',
    subtitle: '',
    category: 'Energy Bands',
    collection: 'None',
    crystalType: 'Pyrite',
    zodiac: 'None',
    chakra: 'None',
    element: 'None',
    shortDescription: '',
    healingCleansing: '',
    authenticityNote: '',
    price: 699,
    originalPrice: 1299,
    costPrice: 350,
    energizedPrice: 100,
    stockCount: 20,
    lowStockThreshold: 5,
    sku: `SKU-CRYS-${Math.floor(1000 + Math.random() * 9000)}`,
    isActive: true,
    isNewArrival: false,
    isBestSeller: false,
    isLimitedEdition: false,
    isPremiumCollection: false,
    isFeatured: false,
    isOnSale: false,
    seoTitle: '',
    seoDescription: '',
    seoKeywords: '',
    images: [
      'https://images.unsplash.com/photo-1599707367072-cd6ada2bc375?auto=format&fit=crop&w=1000&q=80',
    ],
    variants: [],
    customAttributes: [],
    assignedFilters: [],
  });

  const [filterSearch, setFilterSearch] = useState('');
  const [customFilterInput, setCustomFilterInput] = useState('');
  const [pillarsList, setPillarsList] = useState(DISCOVERY_PILLARS);
  const [sectionFilterInputs, setSectionFilterInputs] = useState({});
  const [activeAddSection, setActiveAddSection] = useState(null);
  const [savingSectionId, setSavingSectionId] = useState(null);
  const [openPillarAccordions, setOpenPillarAccordions] = useState({
    purpose: true,
    energy_system: true,
    crystal_specimen: true,
    jewellery: true,
    bead_size: true,
    home_space: true,
    collections: true,
  });

  // Load any custom per-section filters saved in Supabase / localStorage
  useEffect(() => {
    let mounted = true;
    getSupabaseStoreFilters()
      .then((stored) => {
        if (!mounted || !Array.isArray(stored) || stored.length === 0) return;
        const storedById = new Map(stored.map((s) => [s.id, s]));
        const merged = DISCOVERY_PILLARS.map((base) => {
          const match = storedById.get(base.id);
          if (!match || !Array.isArray(match.options)) return base;
          const seen = new Set(base.options.map((o) => String(o.id).toLowerCase()));
          const extras = match.options.filter((o) => o && o.id && !seen.has(String(o.id).toLowerCase()));
          return extras.length > 0 ? { ...base, options: [...base.options, ...extras] } : base;
        });
        setPillarsList(merged);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const PILLAR_PREFIX_MAP = {
    purpose: 'purpose',
    energy_system: 'energy',
    crystal_specimen: 'specimen',
    jewellery: 'jewellery',
    bead_size: 'bead',
    home_space: 'home',
    collections: 'collection',
  };

  const handleAddFilterToSection = async (pillarId) => {
    const rawLabel = String(sectionFilterInputs[pillarId] || '').trim();
    if (!rawLabel) return;
    const slug = rawLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    if (!slug) return;
    const prefix = PILLAR_PREFIX_MAP[pillarId] || 'custom';
    const newId = `${prefix}:${slug}`;

    let updatedPillars = pillarsList;
    const targetPillar = pillarsList.find((p) => p.id === pillarId);
    const alreadyInPillar = targetPillar?.options?.some(
      (o) => String(o.id).toLowerCase() === newId.toLowerCase()
    );

    if (!alreadyInPillar) {
      const newOpt = { id: newId, label: rawLabel, value: slug, isCustom: true, isActive: true };
      updatedPillars = pillarsList.map((p) =>
        p.id === pillarId ? { ...p, options: [...p.options, newOpt] } : p
      );
      setPillarsList(updatedPillars);
      setSavingSectionId(pillarId);
      try {
        await saveSupabaseStoreFilters(updatedPillars);
      } finally {
        setSavingSectionId(null);
      }
    }

    if (!productData.assignedFilters.includes(newId)) {
      handleFieldChange('assignedFilters', [...productData.assignedFilters, newId]);
    }
    setSectionFilterInputs((prev) => ({ ...prev, [pillarId]: '' }));
  };

  const handleRemoveCustomSectionFilter = async (pillarId, filterId) => {
    const updatedPillars = pillarsList.map((p) =>
      p.id === pillarId
        ? { ...p, options: p.options.filter((o) => o.id !== filterId) }
        : p
    );
    setPillarsList(updatedPillars);
    if (productData.assignedFilters.includes(filterId)) {
      handleFieldChange(
        'assignedFilters',
        productData.assignedFilters.filter((f) => f !== filterId)
      );
    }
    await saveSupabaseStoreFilters(updatedPillars);
  };

  const [validationError, setValidationError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [syncPriceToVariants, setSyncPriceToVariants] = useState(false);
  const [newAttrKey, setNewAttrKey] = useState('');
  const [newAttrVal, setNewAttrVal] = useState('');

  // Hydrate on mount/change of initialProduct
  useEffect(() => {
    if (initialProduct) {
      setProductData({
        id: initialProduct.id,
        slug: initialProduct.slug,
        name: initialProduct.name || initialProduct.title || '',
        subtitle: initialProduct.subtitle || initialProduct.short_description || initialProduct.shortDescription || '',
        category: initialProduct.category || 'None',
        collection: initialProduct.collection || 'None',
        crystalType: initialProduct.crystalType || initialProduct.crystal_type || 'None',
        zodiac: initialProduct.zodiac || 'None',
        chakra: initialProduct.chakra || 'None',
        element: initialProduct.element || 'None',
        shortDescription: initialProduct.shortDescription || initialProduct.short_description || '',
        healingCleansing:
          initialProduct.healingCleansing ||
          initialProduct.healing_cleansing_instructions ||
          [initialProduct.healingBenefits || initialProduct.healing_benefits, initialProduct.careInstructions || initialProduct.care_instructions]
            .filter((v) => v && String(v).trim() && String(v).trim().toLowerCase() !== 'none')
            .join('\n\n') ||
          '',
        authenticityNote: initialProduct.authenticityNote || initialProduct.authenticity_info || '',
        price: Number(initialProduct.price || initialProduct.selling_price || 699),
        originalPrice: Number(initialProduct.originalPrice || initialProduct.original_price || 1299),
        costPrice: Number(initialProduct.costPrice || initialProduct.cost_price || 350),
        energizedPrice: Number(initialProduct.energizedPrice || 100),
        stockCount: initialProduct.stockCount !== undefined ? Number(initialProduct.stockCount) : 20,
        lowStockThreshold: Number(initialProduct.lowStockThreshold || 5),
        sku: initialProduct.sku || `SKU-CRYS-${Math.floor(1000 + Math.random() * 9000)}`,
        isActive: initialProduct.isActive !== undefined ? Boolean(initialProduct.isActive) : (initialProduct.active !== undefined ? Boolean(initialProduct.active) : true),
        isNewArrival: Boolean(initialProduct.isNewArrival || initialProduct.new_arrival),
        isBestSeller: Boolean(initialProduct.isBestSeller || initialProduct.bestseller),
        isLimitedEdition: Boolean(initialProduct.isLimitedEdition || initialProduct.limited_edition),
        isPremiumCollection: Boolean(initialProduct.isPremiumCollection || initialProduct.premium_collection),
        isFeatured: Boolean(initialProduct.isFeatured || initialProduct.featured),
        isOnSale: Boolean(initialProduct.isOnSale ?? initialProduct.is_on_sale),
        seoTitle: initialProduct.seoTitle || initialProduct.name || '',
        seoDescription: initialProduct.seoDescription || initialProduct.short_description || '',
        seoKeywords: initialProduct.seoKeywords || `${initialProduct.crystal_type || 'Crystal'}, Healing, Meditation`,
        images: Array.isArray(initialProduct.images) && initialProduct.images.length > 0
          ? initialProduct.images
          : (initialProduct.image || initialProduct.hero_image ? [initialProduct.image || initialProduct.hero_image] : []),
        variants: initialProduct.variants || initialProduct.product_variants || [],
        customAttributes: initialProduct.customAttributes || [],
        assignedFilters: initialProduct.assignedFilters || [],
      });
      setIsDirty(false);
      setSyncPriceToVariants(false);
    }
  }, [initialProduct]);

  // Compute discount percentage
  const discountPercent =
    productData.originalPrice > productData.price
      ? Math.round(((productData.originalPrice - productData.price) / productData.originalPrice) * 100)
      : 0;

  // Field change handler
  const handleFieldChange = (field, value) => {
    setProductData((prev) => {
      const updated = { ...prev, [field]: value };
      if (field === 'name' && (!prev.sku || prev.sku.startsWith('SKU-CRYS-'))) {
        const slugPart = value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4) || 'CRYS';
        updated.sku = `SKU-${slugPart}-${Math.floor(100 + Math.random() * 900)}`;
      }
      return updated;
    });
    if (field === 'price' || field === 'originalPrice') {
      setSyncPriceToVariants(true);
    }
    setIsDirty(true);
    setValidationError('');
  };

  const handleSyncPriceToVariantsNow = () => {
    const baseSelling = parseFloat(productData.price) || 0;
    const baseOriginal = parseFloat(productData.originalPrice || productData.price) || baseSelling;
    setProductData((prev) => ({
      ...prev,
      variants: (prev.variants || []).map((v) => ({
        ...v,
        shortDescription: productData.shortDescription || '',
        short_description: productData.shortDescription || '',
        healingCleansing: productData.healingCleansing || '',
        healing_cleansing_instructions: productData.healingCleansing || '',
        healing_benefits: productData.healingCleansing || '',
        care_instructions: '',
        description: '',
        price: baseSelling,
        selling_price: baseSelling,
        originalPrice: baseOriginal,
        original_price: baseOriginal,
      })),
    }));
    setSyncPriceToVariants(true);
    setIsDirty(true);
  };

  // Rich text markdown helper for Healing & Cleansing Instructions
  const insertFormatting = (prefix, suffix = '') => {
    const textarea = document.getElementById('rich-healing-cleansing-input');
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    const replacement = `${prefix}${selectedText || 'text'}${suffix}`;

    const newText = textarea.value.substring(0, start) + replacement + textarea.value.substring(end);
    handleFieldChange('healingCleansing', newText);

    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + replacement.length - suffix.length);
    }, 50);
  };

  // Validation
  const validateForm = () => {
    if (!productData.name.trim()) {
      setValidationError('Crystal Specimen Name is mandatory.');
      setActiveTab('general');
      return false;
    }

    if (!productData.images || productData.images.length === 0) {
      setValidationError('At least one high-resolution photograph is required.');
      setActiveTab('media');
      return false;
    }

    if (!productData.price || parseFloat(productData.price) <= 0) {
      setValidationError('Selling price must be greater than ₹0.');
      setActiveTab('pricing');
      return false;
    }

    if (parseInt(productData.stockCount, 10) < 0) {
      setValidationError('Total stock count cannot be negative.');
      setActiveTab('inventory');
      return false;
    }

    // Check SKU duplicate (excluding self if editing)
    if (productData.sku) {
      const isDuplicate = existingProducts.some(
        (p) =>
          p.sku &&
          p.sku.toLowerCase() === productData.sku.toLowerCase() &&
          p.id !== (initialProduct?.id || null)
      );
      if (isDuplicate) {
        setValidationError(`SKU "${productData.sku}" is already in use by another specimen. Please assign a unique SKU.`);
        setActiveTab('inventory');
        return false;
      }
    }

    return true;
  };

  // Save handler (persists to Supabase and syncs with backend)
  const handleSave = async () => {
    if (!validateForm()) return;

    setIsSaving(true);
    setValidationError('');

    try {
      const slug =
        productData.slug ||
        productData.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');

      const isEditing = !!(initialProduct?.id || initialProduct?.slug);
      const targetId = initialProduct?.id || initialProduct?.slug;

      const baseSelling = parseFloat(productData.price);
      const baseOrig = parseFloat(productData.originalPrice || productData.price);
      const finalVariants = (productData.variants || []).map((v) =>
        syncPriceToVariants
          ? {
              ...v,
              shortDescription: productData.shortDescription || '',
        short_description: productData.shortDescription || '',
        healingCleansing: productData.healingCleansing || '',
        healing_cleansing_instructions: productData.healingCleansing || '',
        healing_benefits: productData.healingCleansing || '',
        care_instructions: '',
        description: '',
        price: baseSelling,
              selling_price: baseSelling,
              originalPrice: baseOrig,
              original_price: baseOrig,
            }
          : v
      );

      const productPayload = {
        ...productData,
        id: initialProduct?.id || undefined,
        slug,
        title: productData.name,
        name: productData.name,
        shortDescription: productData.shortDescription || '',
        short_description: productData.shortDescription || '',
        healingCleansing: productData.healingCleansing || '',
        healing_cleansing_instructions: productData.healingCleansing || '',
        healing_benefits: productData.healingCleansing || '',
        care_instructions: '',
        description: '',
        price: baseSelling,
        selling_price: baseSelling,
        originalPrice: baseOrig,
        original_price: baseOrig,
        stockCount: parseInt(productData.stockCount, 10) || 0,
        totalStock: parseInt(productData.stockCount, 10) || 0,
        images: productData.images,
        image: productData.images[0],
        variants: finalVariants,
        assigned_filters: productData.assignedFilters || [],
        assignedFilters: productData.assignedFilters || [],
        tags: productData.assignedFilters || [],
        featured: Boolean(productData.isFeatured),
        bestseller: Boolean(productData.isBestSeller),
        new_arrival: Boolean(productData.isNewArrival),
        premium_collection: Boolean(productData.isPremiumCollection),
        limited_edition: Boolean(productData.isLimitedEdition),
        active: Boolean(productData.isActive),
        updated_at: new Date().toISOString(),
      };

      // 1. Save directly to Supabase & Local Sanctuary Vault
      let savedProduct = productPayload;
      try {
        const supabaseResult = await saveProductToSupabase(productPayload);
        if (supabaseResult?.product) {
          savedProduct = supabaseResult.product;
        }
      } catch (supaErr) {
        console.warn('Supabase save notice:', supaErr.message);
      }

      // 2. Also sync to backend API if available and authenticated with backend JWT
      if (API_BASE && hasValidBackendJwt(token)) {
        try {
          const isUuid = typeof targetId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId);
          const safeIdOrSlug = isUuid ? targetId : (productPayload.slug || targetId);
          const endpoint = isEditing
            ? `${API_BASE}/api/admin/products/${encodeURIComponent(safeIdOrSlug)}`
            : `${API_BASE}/api/admin/products`;
          const method = isEditing ? 'PUT' : 'POST';
          const headers = { 'Content-Type': 'application/json' };
          if (token) headers['Authorization'] = `Bearer ${token}`;

          const res = await fetch(endpoint, {
            method,
            headers,
            body: JSON.stringify(productPayload),
          }).catch(() => null);

          // If PUT was 404 (specimen did not exist by that ID on remote DB), retry with POST
          if (res && res.status === 404 && isEditing) {
            await fetch(`${API_BASE}/api/admin/products`, {
              method: 'POST',
              headers,
              body: JSON.stringify(productPayload),
            }).catch(() => {});
          }
        } catch (e) {}
      }

      setIsDirty(false);
      if (onSaveSuccess) {
        onSaveSuccess(savedProduct || productPayload);
      }
      onClose();
    } catch (err) {
      console.error('Error saving crystal product:', err);
      // Fallback: gracefully save locally and close
      if (onSaveSuccess) onSaveSuccess(productPayload);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    if (isDirty) {
      if (window.confirm('You have unsaved changes in this crystal specimen. Discard changes?')) {
        onClose();
      }
    } else {
      onClose();
    }
  };

  const tabs = [
    { id: 'general', label: '1. General Info & Lore', icon: FileText },
    { id: 'media', label: `2. Media (${productData.images.length})`, icon: ImageIcon },
    { id: 'pricing', label: '3. Pricing & Margins', icon: DollarSign },
    { id: 'inventory', label: '4. Inventory & SKU', icon: Tag },
    { id: 'variants', label: `5. Variants (${productData.variants.length})`, icon: Layers },
    { id: 'attributes', label: '6. Custom Attributes', icon: SlidersHorizontal },
    { id: 'filters', label: '7. Dynamic Filters', icon: Sparkles },
    { id: 'features', label: '8. Features & Badges', icon: Star },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 md:p-6 overflow-hidden animate-in fade-in duration-200">
      <div className="relative w-full max-w-6xl bg-white border border-slate-200 rounded-3xl shadow-2xl overflow-hidden h-[92vh] max-h-[92vh] flex flex-col text-slate-900">
        {/* Workspace Top Header (sticky / non-shrinking) */}
        <div className="shrink-0 relative z-20 p-4 sm:p-5 bg-white border-b border-slate-200 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shadow-sm flex-shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="overflow-hidden">
              <h2 className="text-sm sm:text-base font-serif font-bold text-slate-900 flex items-center gap-2 truncate">
                {initialProduct ? `Edit Specimen: ${productData.name || 'Specimen'}` : 'Create Luxury Crystal Specimen'}
              </h2>
              <p className="text-[11px] text-slate-500 truncate">
                Comprehensive 8-Tab Product Workspace • Real-time DB Synchronization
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleClose}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 8-Tab Navigation Bar (shrink-0 & z-20 prevents clipping/overlap on Tab 7) */}
        <div className="shrink-0 relative z-20 flex flex-wrap lg:flex-nowrap items-center border-b border-slate-200 bg-slate-50 px-4 sm:px-6 gap-1 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`shrink-0 py-3 px-3.5 text-xs font-medium border-b-2 flex items-center gap-2 transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'border-amber-600 text-amber-900 font-bold bg-amber-50/70'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-amber-700' : 'text-slate-400'}`} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Error Notification Banner */}
        {validationError && (
          <div className="shrink-0 mx-6 mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2.5 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Scrollable Form Body (strictly confined with flex-1 min-h-0 overflow-y-auto) */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-6 scrollbar-thin scrollbar-thumb-[#D4AF37]/20">
          {/* TAB 1: GENERAL INFO & LORE */}
          {activeTab === 'general' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Crystal Specimen Name <span className="text-[#D4AF37]">*</span>
                  </label>
                  <input
                    type="text"
                    value={productData.name}
                    onChange={(e) => handleFieldChange('name', e.target.value)}
                    placeholder="e.g. Natural Peruvian Pyrite Wealth Cluster"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Sanctum Tagline / Subtitle
                  </label>
                  <input
                    type="text"
                    value={productData.subtitle}
                    onChange={(e) => handleFieldChange('subtitle', e.target.value)}
                    placeholder="e.g. Peruvian Hydrothermal Matrix for Pure Abundance"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <CreatableSelectField
                  label="Category"
                  value={productData.category}
                  options={CRYSTAL_CATEGORIES}
                  onChange={(val) => handleFieldChange('category', val)}
                  placeholder="Select None or type custom category..."
                />

                <CreatableSelectField
                  label="Collection"
                  value={productData.collection}
                  options={CRYSTAL_COLLECTIONS}
                  onChange={(val) => handleFieldChange('collection', val)}
                  placeholder="Select None or type custom collection..."
                />

                <CreatableSelectField
                  label="Crystal Family"
                  value={productData.crystalType}
                  options={CRYSTAL_TYPES}
                  onChange={(val) => handleFieldChange('crystalType', val)}
                  placeholder="Select None or type crystal family..."
                />
              </div>

              {/* Metaphysical Alignments */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <CreatableSelectField
                  label="Zodiac Compatibility"
                  labelClassName="text-xs font-semibold text-amber-700"
                  value={productData.zodiac}
                  options={ZODIAC_OPTIONS}
                  onChange={(val) => handleFieldChange('zodiac', val)}
                  placeholder="Select None or type signs..."
                />

                <CreatableSelectField
                  label="Chakra Resonance"
                  labelClassName="text-xs font-semibold text-amber-700"
                  value={productData.chakra}
                  options={CHAKRA_OPTIONS}
                  onChange={(val) => handleFieldChange('chakra', val)}
                  placeholder="Select None or type chakras..."
                />

                <CreatableSelectField
                  label="Elemental Force"
                  labelClassName="text-xs font-semibold text-amber-700"
                  value={productData.element}
                  options={ELEMENT_OPTIONS}
                  onChange={(val) => handleFieldChange('element', val)}
                  placeholder="Select None or type element..."
                />
              </div>

              {/* Short Summary */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Storefront Teaser Summary (1-2 sentences)
                </label>
                <input
                  type="text"
                  value={productData.shortDescription}
                  onChange={(e) => handleFieldChange('shortDescription', e.target.value)}
                  placeholder="e.g. Peruvian Pyrite specimen radiating pure solar plexus manifestation frequencies."
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Combined Rich Editor: Healing & Cleansing Instructions */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    Healing &amp; Cleansing Instructions (Rich Formatted)
                  </label>
                  <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 rounded-lg p-1">
                    <button
                      type="button"
                      onClick={() => insertFormatting('**', '**')}
                      title="Bold"
                      className="p-1 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
                    >
                      <Bold className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormatting('*', '*')}
                      title="Italic"
                      className="p-1 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
                    >
                      <Italic className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormatting('## ')}
                      title="Heading 2"
                      className="p-1 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
                    >
                      <Heading2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormatting('- ')}
                      title="Bullet List"
                      className="p-1 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormatting('\n| Guide | Instructions |\n|---|---|\n| Cleansing | Moonlight or Singing Bowl |\n')}
                      title="Spec Table"
                      className="p-1 rounded hover:bg-slate-200 text-slate-700 cursor-pointer"
                    >
                      <TableIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <textarea
                  id="rich-healing-cleansing-input"
                  rows={6}
                  value={productData.healingCleansing}
                  onChange={(e) => handleFieldChange('healingCleansing', e.target.value)}
                  placeholder="Enter metaphysical healing benefits, how to wear, sound cleansing, and moonlight charging instructions..."
                  className="w-full bg-white border border-slate-300 rounded-xl p-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 font-mono leading-relaxed"
                />
              </div>
            </div>
          )}

          {/* TAB 2: MEDIA & HIGH-RES PHOTOGRAPHY */}
          {activeTab === 'media' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <LuxuryImageUploader
                images={productData.images}
                onChange={(imgs) => handleFieldChange('images', imgs)}
                onError={(err) => setValidationError(err)}
                maxImages={12}
              />
            </div>
          )}

          {/* TAB 3: PRICING & MARGINS */}
          {activeTab === 'pricing' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="p-5 rounded-2xl bg-amber-50/40 border border-amber-200 space-y-4">
                <h3 className="text-xs font-semibold text-[#D4AF37] uppercase tracking-wider flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4" /> Selling Price &amp; Discount Mechanics
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Selling Price (₹) <span className="text-[#D4AF37]">*</span>
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500">₹</span>
                      <input
                        type="number"
                        min="1"
                        value={productData.price}
                        onChange={(e) => handleFieldChange('price', e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl pl-7 pr-3 py-2.5 text-xs text-[#D4AF37] font-bold focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Original / Compare-At (₹)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500">₹</span>
                      <input
                        type="number"
                        min="0"
                        value={productData.originalPrice}
                        onChange={(e) => handleFieldChange('originalPrice', e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-xl pl-7 pr-3 py-2.5 text-xs text-slate-500 focus:outline-none focus:border-[#D4AF37]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Computed Discount %
                    </label>
                    <div className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs flex items-center justify-between">
                      <span className="text-slate-500">Discount:</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold">
                        {discountPercent}% OFF
                      </span>
                    </div>
                  </div>
                </div>

                {Array.isArray(productData.variants) && productData.variants.length > 0 && (
                  <div className="pt-3 border-t border-amber-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <label className="flex items-center gap-2 text-xs text-slate-700 font-medium cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={syncPriceToVariants}
                        onChange={(e) => setSyncPriceToVariants(e.target.checked)}
                        className="w-4 h-4 accent-amber-600 rounded cursor-pointer"
                      />
                      <span>
                        Sync updated Selling (₹{productData.price || 0}) &amp; Original Price (₹{productData.originalPrice || 0}) to all {productData.variants.length} variant(s) on save
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={handleSyncPriceToVariantsNow}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition cursor-pointer self-start sm:self-auto flex-shrink-0"
                    >
                      Apply Base Price to Variants Now
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: INVENTORY & SKU */}
          {activeTab === 'inventory' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-[#D4AF37]" /> Stock Quantities &amp; SKU Identifier
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Total Base Stock <span className="text-[#D4AF37]">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={productData.stockCount}
                      onChange={(e) => handleFieldChange('stockCount', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Low Stock Threshold Alert
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={productData.lowStockThreshold}
                      onChange={(e) => handleFieldChange('lowStockThreshold', e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-amber-400 font-mono focus:outline-none focus:border-[#D4AF37]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Unique Specimen SKU
                    </label>
                    <input
                      type="text"
                      value={productData.sku}
                      onChange={(e) => handleFieldChange('sku', e.target.value)}
                      placeholder="SKU-PYR-8MM"
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 font-mono focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">
                      Visibility Status
                    </label>
                    <select
                      value={productData.isActive ? 'active' : 'draft'}
                      onChange={(e) => handleFieldChange('isActive', e.target.value === 'active')}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                    >
                      <option value="active">🟢 Active &amp; Published to Storefront</option>
                      <option value="draft">🟡 Draft / Hidden in Vault</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: VARIANTS MATRIX */}
          {activeTab === 'variants' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <LuxuryVariantBuilder
                variants={productData.variants}
                basePrice={productData.price}
                baseOriginalPrice={productData.originalPrice}
                baseSku={productData.sku}
                onChange={(updatedVariants) => handleFieldChange('variants', updatedVariants)}
                onTotalStockChange={(total) => handleFieldChange('stockCount', total)}
              />
            </div>
          )}

          {/* TAB 6: CUSTOM ATTRIBUTES */}
          {activeTab === 'attributes' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <SlidersHorizontal className="w-4 h-4 text-amber-600" /> Dynamic Attributes &amp; Options
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Attribute Name (e.g. Origin Cave)"
                    value={newAttrKey}
                    onChange={(e) => setNewAttrKey(e.target.value)}
                    className="bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900"
                  />
                  <input
                    type="text"
                    placeholder="Value (e.g. Huaron Hydrothermal Mines)"
                    value={newAttrVal}
                    onChange={(e) => setNewAttrVal(e.target.value)}
                    className="bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newAttrKey.trim() && newAttrVal.trim()) {
                        handleFieldChange('customAttributes', [
                          ...productData.customAttributes,
                          { id: Date.now(), name: newAttrKey.trim(), values: [newAttrVal.trim()] },
                        ]);
                        setNewAttrKey('');
                        setNewAttrVal('');
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-semibold text-[#D4AF37]"
                  >
                    Add Attribute
                  </button>
                </div>

                <div className="space-y-2 pt-2">
                  {productData.customAttributes.map((attr, idx) => (
                    <div
                      key={attr.id || idx}
                      className="p-3 rounded-xl bg-stone-950 border border-stone-800 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-semibold text-stone-200">{attr.name}: </span>
                        <span className="text-slate-500">{attr.values?.join(', ')}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleFieldChange(
                            'customAttributes',
                            productData.customAttributes.filter((_, i) => i !== idx)
                          )
                        }
                        className="text-rose-400 hover:text-rose-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: 6-PILLAR DYNAMIC FILTERS & DISCOVERY TAXONOMY */}
          {activeTab === 'filters' && (
            <div className="space-y-6 animate-in fade-in duration-150">
              {/* Top Discovery Header & Live Tag Preview Bar */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-stone-900/90 via-[#181512] to-stone-900/90 border border-[#D4AF37]/30 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-serif font-bold text-[#F3E5AB] flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#D4AF37]" /> 6-Pillar Multi-Discovery Taxonomy
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Customers discover this specimen through multiple independent pathways simultaneously.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F3E5AB] text-xs font-mono font-bold">
                      {productData.assignedFilters.length} Filters Assigned
                    </span>
                    {productData.assignedFilters.length > 0 && (
                      <button
                        type="button"
                        onClick={() => handleFieldChange('assignedFilters', [])}
                        className="px-2.5 py-1 rounded-lg bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800 text-rose-300 text-[11px] font-medium transition"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                </div>

                {/* Search Bar Across All 6 Pillars */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search any filter tag (e.g. Vastu, 8mm, Love, Zodiac, Solar Plexus, Geode)..."
                    value={filterSearch}
                    onChange={(e) => setFilterSearch(e.target.value)}
                    className="w-full bg-stone-950/90 border border-stone-800 rounded-xl pl-9 pr-3 py-2 text-xs text-stone-200 placeholder-stone-600 focus:outline-none focus:border-[#D4AF37]"
                  />
                  {filterSearch && (
                    <button
                      type="button"
                      onClick={() => setFilterSearch('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-300"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Add Custom Dynamic Filter Tag */}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    placeholder="Add custom dynamic filter tag (e.g. Masterworks, Diwali Special, Rare Pocket)..."
                    value={customFilterInput}
                    onChange={(e) => setCustomFilterInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const clean = customFilterInput.trim();
                        if (!clean) return;
                        const slugTag = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                        const fullTag = slugTag === 'masterworks' ? 'collection:masterworks' : `custom:${slugTag}`;
                        if (!productData.assignedFilters.includes(fullTag)) {
                          handleFieldChange('assignedFilters', [...productData.assignedFilters, fullTag]);
                        }
                        setCustomFilterInput('');
                      }
                    }}
                    className="flex-1 bg-stone-950/90 border border-stone-800 rounded-xl px-3.5 py-2 text-xs text-stone-200 placeholder-stone-500 focus:outline-none focus:border-[#D4AF37]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = customFilterInput.trim();
                      if (!clean) return;
                      const slugTag = clean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                      const fullTag = slugTag === 'masterworks' ? 'collection:masterworks' : `custom:${slugTag}`;
                      if (!productData.assignedFilters.includes(fullTag)) {
                        handleFieldChange('assignedFilters', [...productData.assignedFilters, fullTag]);
                      }
                      setCustomFilterInput('');
                    }}
                    className="px-4 py-2 rounded-xl bg-[#D4AF37] hover:bg-amber-400 text-stone-950 font-bold text-xs whitespace-nowrap cursor-pointer"
                  >
                    + Add Filter Tag
                  </button>
                </div>

                {/* Live Multi-Tag Preview on Product Card */}
                <div className="p-3.5 rounded-xl bg-stone-950/80 border border-stone-800/80 space-y-1.5">
                  <div className="text-[10px] uppercase font-mono tracking-wider text-[#D4AF37] font-bold flex items-center gap-1.5">
                    <Eye className="w-3 h-3 text-[#D4AF37]" /> Storefront Product Card Multi-Tag Display Preview:
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#EAE3D5]">
                    <span className="font-semibold text-white">{productData.name || 'Crystal Specimen'}</span>
                    <span className="text-stone-600">&bull;</span>
                    {formatProductMultiTags(productData, 6).length > 0 ? (
                      formatProductMultiTags(productData, 6).map((tag, idx, arr) => {
                        const tagText = typeof tag === 'object' ? (tag?.label || tag?.name || tag?.id || '') : String(tag || '');
                        return (
                          <React.Fragment key={`${tagText}-${idx}`}>
                            <span className="text-[#D4AF37] font-medium">{tagText}</span>
                            {idx < arr.length - 1 && <span className="text-stone-600 font-bold">&middot;</span>}
                          </React.Fragment>
                        );
                      })
                    ) : (
                      <span className="text-stone-500 italic text-[11px]">No tags assigned yet — select below</span>
                    )}
                  </div>
                </div>
              </div>

              {/* 6 PILLAR ACCORDIONS & OPTION MATRICES */}
              <div className="space-y-4">
                {pillarsList.map((pillar) => {
                  const filteredOptions = filterSearch.trim()
                    ? pillar.options.filter(
                        (opt) =>
                          opt.label.toLowerCase().includes(filterSearch.toLowerCase()) ||
                          opt.id.toLowerCase().includes(filterSearch.toLowerCase()) ||
                          (opt.subGroup && opt.subGroup.toLowerCase().includes(filterSearch.toLowerCase()))
                      )
                    : pillar.options;

                  if (filteredOptions.length === 0 && filterSearch.trim()) return null;

                  const isOpen = openPillarAccordions[pillar.id] !== false;
                  const selectedInPillar = pillar.options.filter((o) =>
                    productData.assignedFilters.includes(o.id)
                  );
                  const sectionInputVal = sectionFilterInputs[pillar.id] || '';
                  const showAddBar = isOpen || activeAddSection === pillar.id;

                  return (
                    <div
                      key={pillar.id}
                      className="rounded-2xl bg-slate-50 border border-slate-200/80 overflow-hidden transition-all duration-200"
                    >
                      {/* Pillar Header */}
                      <div className="p-4 bg-stone-950/60 border-b border-stone-800/60 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenPillarAccordions((prev) => ({
                              ...prev,
                              [pillar.id]: !isOpen,
                            }))
                          }
                          className="flex items-center gap-3 text-left flex-1"
                        >
                          <div className={`p-2 rounded-xl bg-gradient-to-br ${pillar.badgeColor} border`}>
                            <Sparkles className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="text-xs font-bold font-serif text-stone-200 uppercase tracking-wider">
                                {pillar.name}
                              </h4>
                              {selectedInPillar.length > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/40 text-[#F3E5AB] text-[10px] font-mono font-bold">
                                  {selectedInPillar.length} selected
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-slate-500 mt-0.5">{pillar.subtitle}</p>
                          </div>
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenPillarAccordions((prev) => ({ ...prev, [pillar.id]: true }));
                              setActiveAddSection(pillar.id);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#D4AF37]/20 hover:bg-[#D4AF37]/35 border border-[#D4AF37]/50 text-[#F3E5AB] text-[10px] font-semibold flex items-center gap-1 transition cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Filter</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const pillarIds = pillar.options.map((o) => o.id);
                              const allSelected = pillarIds.every((id) =>
                                productData.assignedFilters.includes(id)
                              );
                              const next = allSelected
                                ? productData.assignedFilters.filter((id) => !pillarIds.includes(id))
                                : Array.from(new Set([...productData.assignedFilters, ...pillarIds]));
                              handleFieldChange('assignedFilters', next);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 text-[10px] font-semibold transition cursor-pointer"
                          >
                            {pillar.options.length > 0 &&
                            pillar.options.every((o) => productData.assignedFilters.includes(o.id))
                              ? 'Clear Pillar'
                              : 'Select All'}
                          </button>
                        </div>
                      </div>

                      {/* Options Grid + Per-Section Add Filter Bar */}
                      {showAddBar && (
                        <div className="p-4 space-y-3">
                          {isOpen && (
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                              {filteredOptions.map((opt) => {
                                const isSelected = productData.assignedFilters.includes(opt.id);
                                const isVastuOption = opt.id.includes('vastu');

                                return (
                                  <label
                                    key={opt.id}
                                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5 select-none text-left relative group ${
                                      isSelected
                                        ? 'bg-[#D4AF37]/15 border-[#D4AF37] ring-1 ring-[#D4AF37]/30 text-[#F3E5AB]'
                                        : 'bg-stone-950/80 border-stone-800 text-slate-500 hover:border-stone-700 hover:text-stone-200'
                                    }`}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={(e) => {
                                        const next = e.target.checked
                                          ? [...productData.assignedFilters, opt.id]
                                          : productData.assignedFilters.filter((f) => f !== opt.id);
                                        handleFieldChange('assignedFilters', next);
                                      }}
                                      className="mt-0.5 accent-[#D4AF37] rounded"
                                    />
                                    <div className="min-w-0 flex-1 pr-3">
                                      <div className="text-xs font-medium leading-snug break-words">
                                        {opt.label}
                                      </div>
                                      {isVastuOption && (
                                        <span className="inline-block mt-1 text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                                          ⭐ Dual Discovery
                                        </span>
                                      )}
                                    </div>
                                    {opt.isCustom && (
                                      <button
                                        type="button"
                                        title={`Remove custom filter "${opt.label}"`}
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          handleRemoveCustomSectionFilter(pillar.id, opt.id);
                                        }}
                                        className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-rose-950/70 hover:bg-rose-800 text-rose-300 flex items-center justify-center opacity-70 hover:opacity-100 transition cursor-pointer"
                                      >
                                        <X className="w-2.5 h-2.5" />
                                      </button>
                                    )}
                                  </label>
                                );
                              })}
                            </div>
                          )}

                          {/* Inline Add New Filter Directly Under This Section */}
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-slate-200/80">
                            <input
                              type="text"
                              autoFocus={activeAddSection === pillar.id}
                              placeholder={`Add new filter inside "${pillar.name}"...`}
                              value={sectionInputVal}
                              onChange={(e) =>
                                setSectionFilterInputs((prev) => ({
                                  ...prev,
                                  [pillar.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddFilterToSection(pillar.id);
                                }
                              }}
                              className="flex-1 bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#D4AF37]"
                            />
                            <button
                              type="button"
                              disabled={!sectionInputVal.trim() || savingSectionId === pillar.id}
                              onClick={() => handleAddFilterToSection(pillar.id)}
                              className="px-4 py-2 rounded-xl bg-[#D4AF37] hover:bg-amber-400 disabled:opacity-50 text-stone-950 font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>
                                {savingSectionId === pillar.id ? 'Adding...' : `Add to ${pillar.shortName}`}
                              </span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 8: FEATURES & BADGES */}
          {activeTab === 'features' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <h3 className="text-xs font-semibold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-amber-600" /> Feature Badges &amp; Storefront Highlights
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { key: 'isNewArrival', label: '✨ New Arrival', desc: 'Displays green New tag on cards' },
                    { key: 'isBestSeller', label: '🔥 Best Seller', desc: 'Golden popular ribbon' },
                    { key: 'isLimitedEdition', label: '💎 Limited Edition', desc: 'Purple rarity indicator' },
                    { key: 'isPremiumCollection', label: '👑 Premium Masterwork', desc: 'Founders vault seal tag' },
                    { key: 'isFeatured', label: '⭐ Featured Showcase', desc: 'Hero carousel spotlight' },
                    { key: 'isOnSale', label: '🏷️ On Sale / Special Privilege', desc: 'Highlight discount tag' },
                  ].map((badge) => (
                    <label
                      key={badge.key}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5 select-none ${
                        productData[badge.key]
                          ? 'bg-[#D4AF37]/15 border-[#D4AF37] ring-1 ring-[#D4AF37]/30'
                          : 'bg-stone-950 border-stone-800 hover:border-stone-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={!!productData[badge.key]}
                        onChange={(e) => handleFieldChange(badge.key, e.target.checked)}
                        className="mt-0.5 accent-[#D4AF37]"
                      />
                      <div>
                        <div className="text-xs font-semibold text-stone-200">{badge.label}</div>
                        <div className="text-[10px] text-stone-500 mt-0.5">{badge.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Workspace Footer Bar (sticky / non-shrinking) */}
        <div className="shrink-0 relative z-20 p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-4">
          <div className="text-xs text-slate-500 hidden sm:block">
            <span className="text-amber-800 font-semibold">{productData.variants.length}</span> variants •{' '}
            <span className="text-emerald-700 font-semibold">{productData.images.length}</span> photos •{' '}
            <span className="text-purple-700 font-semibold">{productData.stockCount}</span> units in stock
          </div>

          <div className="flex items-center gap-3 ml-auto">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="px-6 py-2.5 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white font-semibold text-xs tracking-wider uppercase rounded-xl hover:brightness-105 shadow-md shadow-amber-500/20 flex items-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Synchronizing Database...</span>
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 stroke-[2.5]" />
                  <span>Save &amp; Synchronize Specimen</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
