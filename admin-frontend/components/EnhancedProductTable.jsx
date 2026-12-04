'use client';

import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Plus,
  Edit,
  Trash2,
  Copy,
  Eye,
  Layers,
  Sparkles,
  Star,
  CheckCircle2,
  AlertCircle,
  Package,
  X,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  CheckSquare,
  Square,
  ShieldCheck,
  Tag,
  ArrowUpDown,
  SlidersHorizontal,
} from 'lucide-react';

export default function EnhancedProductTable({
  products = [],
  onOpenCreateProduct,
  onEditProduct,
  onPreviewProduct,
  onDuplicateProduct,
  onToggleProductStatus,
  onDeleteProduct,
  onBulkAction,
  searchQuery,
  setSearchQuery,
}) {
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'grid'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [collectionFilter, setCollectionFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState('all');
  const [badgeFilter, setBadgeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Bulk Selection State
  const [selectedIds, setSelectedIds] = useState([]);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Extract Categories
  const categories = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [products]);

  // Extract Collections
  const collections = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      if (p.collection) set.add(p.collection);
    });
    return Array.from(set);
  }, [products]);

  // Filter & Sort Pipeline
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        // Search query
        if (searchQuery && searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchName = (p.name || p.title || '').toLowerCase().includes(q);
          const matchSku = (p.sku || '').toLowerCase().includes(q);
          const matchDesc = (p.description || p.shortDescription || p.short_description || '').toLowerCase().includes(q);
          const matchCat = (p.category || '').toLowerCase().includes(q);
          const matchType = (p.crystalType || p.crystal_type || '').toLowerCase().includes(q);
          if (!matchName && !matchSku && !matchDesc && !matchCat && !matchType) return false;
        }

        // Category filter
        if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;

        // Collection filter
        if (collectionFilter !== 'all' && p.collection !== collectionFilter) return false;

        // Stock status filter
        const stock = p.stockCount !== undefined ? p.stockCount : (p.totalStock !== undefined ? p.totalStock : 15);
        if (stockFilter === 'instock' && stock <= 5) return false;
        if (stockFilter === 'lowstock' && (stock <= 0 || stock > 5)) return false;
        if (stockFilter === 'outofstock' && stock > 0) return false;

        // Badge filter
        if (badgeFilter === 'new') return p.newArrival || p.new_arrival;
        if (badgeFilter === 'bestseller') return p.bestseller || p.isBestSeller;
        if (badgeFilter === 'limited') return p.isLimitedEdition || p.limited_edition;
        if (badgeFilter === 'featured') return p.isFeatured || p.featured;
        if (badgeFilter === 'premium') return p.isPremiumCollection || p.premium_collection;

        return true;
      })
      .sort((a, b) => {
        const priceA = Number(a.price || a.selling_price || 0);
        const priceB = Number(b.price || b.selling_price || 0);
        const stockA = Number(a.stockCount !== undefined ? a.stockCount : (a.totalStock || 0));
        const stockB = Number(b.stockCount !== undefined ? b.stockCount : (b.totalStock || 0));

        if (sortBy === 'price-asc') return priceA - priceB;
        if (sortBy === 'price-desc') return priceB - priceA;
        if (sortBy === 'stock-asc') return stockA - stockB;
        if (sortBy === 'stock-desc') return stockB - stockA;
        if (sortBy === 'name-asc') return (a.name || a.title || '').localeCompare(b.name || b.title || '');
        // default newest
        const dateA = new Date(a.created_at || a.createdAt || 0).getTime();
        const dateB = new Date(b.created_at || b.createdAt || 0).getTime();
        return dateB - dateA;
      });
  }, [products, searchQuery, categoryFilter, collectionFilter, stockFilter, badgeFilter, sortBy]);

  // Pagination calculation
  const totalItems = filteredProducts.length;
  const totalPages = Math.ceil(totalItems / pageSize) || 1;
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage, pageSize]);

  // Bulk Selection Handlers
  const handleToggleSelectAll = () => {
    if (selectedIds.length === paginatedProducts.length && paginatedProducts.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(paginatedProducts.map((p) => p.id || p.slug));
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const executeBulkStatus = (active) => {
    if (onBulkAction) {
      onBulkAction({ type: 'STATUS', ids: selectedIds, value: active });
      setSelectedIds([]);
    }
  };

  const executeBulkFeature = (feature) => {
    if (onBulkAction) {
      onBulkAction({ type: 'FEATURE', ids: selectedIds, feature });
      setSelectedIds([]);
    }
  };

  const executeBulkDelete = () => {
    if (onBulkAction) {
      onBulkAction({ type: 'DELETE', ids: selectedIds });
      setSelectedIds([]);
      setShowBulkDeleteConfirm(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Filter Header Toolbar */}
      <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-3">
          {/* Global Filter Bar */}
          <div className="md:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:bg-white focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value="all">All Crystal Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Collection Filter */}
          <div className="md:col-span-3">
            <select
              value={collectionFilter}
              onChange={(e) => {
                setCollectionFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:bg-white focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value="all">All Sacred Collections</option>
              {collections.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>

          {/* Stock Filter */}
          <div className="md:col-span-2">
            <select
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:bg-white focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value="all">All Stock Statuses</option>
              <option value="instock">In Stock (&gt;5)</option>
              <option value="lowstock">Low Stock (1-5)</option>
              <option value="outofstock">Out of Stock (0)</option>
            </select>
          </div>

          {/* Badge Filter */}
          <div className="md:col-span-2">
            <select
              value={badgeFilter}
              onChange={(e) => {
                setBadgeFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:bg-white focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value="all">All Badges</option>
              <option value="new">✨ New Arrivals</option>
              <option value="bestseller">🔥 Best Sellers</option>
              <option value="limited">💎 Limited Edition</option>
              <option value="featured">⭐ Featured</option>
              <option value="premium">👑 Premium</option>
            </select>
          </div>

          {/* Sort By */}
          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:bg-white focus:border-amber-500 focus:outline-none cursor-pointer"
            >
              <option value="newest">Newest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="stock-desc">Stock: High to Low</option>
              <option value="stock-asc">Stock: Low to High</option>
              <option value="name-asc">Name: A to Z</option>
            </select>
          </div>
        </div>

        {/* Row 2: Status Meta & View Switcher */}
        <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-3">
            <span>
              Showing <strong className="text-slate-900 font-semibold">{totalItems}</strong> crystal specimens
            </span>
            {selectedIds.length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-mono font-semibold text-[11px]">
                {selectedIds.length} Selected
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-xl border transition-all cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-slate-100 border-slate-200 text-slate-500 hover:text-slate-900'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-xl border transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-amber-50 border-amber-300 text-amber-800'
                  : 'bg-slate-100 border-slate-200 text-slate-500 hover:text-slate-900'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Floating Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="sticky top-24 z-20 p-3 rounded-2xl bg-slate-900 text-white shadow-xl flex flex-wrap items-center justify-between gap-3 animate-in slide-in-from-top-3 duration-200">
          <div className="flex items-center gap-2 text-xs font-semibold pl-2">
            <CheckSquare className="w-4 h-4 text-amber-400" />
            <span>{selectedIds.length} Specimens Selected</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => executeBulkStatus(true)}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Bulk Activate
            </button>
            <button
              type="button"
              onClick={() => executeBulkStatus(false)}
              className="px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
            >
              Bulk Draft
            </button>
            <button
              type="button"
              onClick={() => executeBulkFeature('bestseller')}
              className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Mark Best Seller
            </button>
            <button
              type="button"
              onClick={() => executeBulkFeature('featured')}
              className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Mark Featured
            </button>
            <button
              type="button"
              onClick={() => setShowBulkDeleteConfirm(true)}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Bulk Delete
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
            >
              Deselect All
            </button>
          </div>
        </div>
      )}

      {/* Main Table or Card Grid View */}
      {viewMode === 'table' ? (
        <div className="border border-slate-200 rounded-3xl overflow-hidden bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wider font-semibold">
                  <th className="py-4 px-4 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === paginatedProducts.length && paginatedProducts.length > 0}
                      onChange={handleToggleSelectAll}
                      className="accent-amber-600 rounded"
                    />
                  </th>
                  <th className="py-4 px-3 w-16">Specimen</th>
                  <th className="py-4 px-4 min-w-[200px]">Name &amp; Details</th>
                  <th className="py-4 px-4 min-w-[130px]">Category</th>
                  <th className="py-4 px-4 text-center min-w-[90px]">Variants</th>
                  <th className="py-4 px-4 min-w-[120px]">Stock Status</th>
                  <th className="py-4 px-4 min-w-[120px]">Price</th>
                  <th className="py-4 px-4 w-24 text-center">Status</th>
                  <th className="py-4 px-4 w-44 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedProducts.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-16 text-center text-slate-400">
                      <Package className="w-10 h-10 mx-auto mb-2 opacity-30" />
                      <div className="text-sm font-semibold text-slate-700">No crystal specimens found</div>
                      <div className="text-xs text-slate-400 mt-1">Try adjusting your search criteria or create a new specimen.</div>
                    </td>
                  </tr>
                ) : (
                  paginatedProducts.map((p) => {
                    const id = p.id || p.slug;
                    const isSelected = selectedIds.includes(id);
                    const primaryImg = p.images?.[0] || p.image || p.hero_image || 'https://images.unsplash.com/photo-1599707367072-cd6ada2bc375?auto=format&fit=crop&w=200&q=80';
                    const variantCount = p.variants?.length || p.product_variants?.length || 1;
                    const stock = p.stockCount !== undefined ? p.stockCount : (p.totalStock !== undefined ? p.totalStock : 15);
                    const price = Number(p.price || p.selling_price || 699);
                    const originalPrice = Number(p.originalPrice || p.original_price || (price * 1.5));
                    const discount = originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

                    return (
                      <tr
                        key={id}
                        className={`transition-colors group ${
                          isSelected ? 'bg-amber-50/60' : 'hover:bg-amber-50/20'
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-3 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelect(id)}
                            className="accent-amber-600 rounded"
                          />
                        </td>

                        {/* Thumbnail */}
                        <td className="py-3 px-3">
                          <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 relative group-hover:border-amber-300 transition-colors shadow-xs">
                            <img
                              src={primaryImg}
                              alt={p.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                        </td>

                        {/* Name & Badges */}
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 group-hover:text-amber-800 transition-colors flex items-center gap-1.5">
                            <span className="truncate max-w-xs">{p.name || p.title}</span>
                            {p.bestseller && (
                              <span className="px-1.5 py-0.5 bg-amber-100 text-amber-800 border border-amber-200 rounded text-[9px] font-bold">
                                Best Seller
                              </span>
                            )}
                            {p.new_arrival && (
                              <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[9px] font-bold">
                                New
                              </span>
                            )}
                            {p.limited_edition && (
                              <span className="px-1.5 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded text-[9px] font-bold">
                                Limited
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-xs">
                            {p.subtitle || p.shortDescription || p.short_description || 'Sacred luxury crystal'}
                          </div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                            SKU: {p.sku || `SKU-${p.slug?.toUpperCase().slice(0, 8)}`}
                          </div>
                        </td>

                        {/* Category & Type */}
                        <td className="py-3 px-4">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-medium">
                            {p.category || 'Energy Bands'}
                          </span>
                          {p.crystalType || p.crystal_type ? (
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              {p.crystalType || p.crystal_type}
                            </div>
                          ) : null}
                        </td>

                        {/* Variants */}
                        <td className="py-3 px-4 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-[11px]">
                            <Layers className="w-3 h-3 text-amber-600" /> {variantCount} vars
                          </span>
                        </td>

                        {/* Stock */}
                        <td className="py-3 px-4">
                          {stock <= 0 ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 border border-rose-200 text-rose-700">
                              Out of Stock
                            </span>
                          ) : stock <= 5 ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 border border-amber-200 text-amber-800">
                              Low ({stock} left)
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 border border-emerald-200 text-emerald-700">
                              In Stock ({stock})
                            </span>
                          )}
                        </td>

                        {/* Price */}
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">
                            ₹{price.toLocaleString('en-IN')}
                          </div>
                          {originalPrice > price && (
                            <div className="text-[10px] text-slate-400 line-through">
                              ₹{originalPrice.toLocaleString('en-IN')}
                              {discount > 0 && (
                                <span className="text-emerald-700 ml-1 font-semibold">
                                  ({discount}%)
                                </span>
                              )}
                            </div>
                          )}
                        </td>

                        {/* Status Toggle */}
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => onToggleProductStatus(p)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase transition-all cursor-pointer ${
                              p.isActive !== false && p.active !== false
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-500 border border-slate-200'
                            }`}
                          >
                            {p.isActive !== false && p.active !== false ? 'Active' : 'Draft'}
                          </button>
                        </td>

                        {/* Action Buttons */}
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onPreviewProduct(p)}
                              title="Live Customer Simulator"
                              className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200 transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditProduct(p)}
                              title="Edit in Workspace"
                              className="p-1.5 rounded-lg bg-white hover:bg-amber-100 text-slate-600 hover:text-amber-800 border border-slate-200 hover:border-amber-300 transition-colors cursor-pointer"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicateProduct(p)}
                              title="Duplicate Specimen"
                              className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200 transition-colors cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteProduct(p)}
                              title="Delete Specimen"
                              className="p-1.5 rounded-lg bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* CARD GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {paginatedProducts.map((p) => {
            const primaryImg = p.images?.[0] || p.image || p.hero_image || 'https://images.unsplash.com/photo-1599707367072-cd6ada2bc375?auto=format&fit=crop&w=400&q=80';
            const price = Number(p.price || p.selling_price || 699);
            const originalPrice = Number(p.originalPrice || p.original_price || (price * 1.5));
            const variantCount = p.variants?.length || p.product_variants?.length || 1;

            return (
              <div
                key={p.id || p.slug}
                className="group rounded-3xl bg-white border border-slate-200 overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lg hover:border-amber-300 flex flex-col justify-between"
              >
                <div className="relative aspect-square bg-slate-100 overflow-hidden">
                  <img
                    src={primaryImg}
                    alt={p.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 right-3 flex flex-col gap-1 z-10">
                    <span className="px-2 py-0.5 rounded-md bg-white/90 backdrop-blur-md text-amber-800 border border-slate-200 text-[10px] font-mono font-semibold shadow-xs">
                      {variantCount} vars
                    </span>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="text-[10px] font-mono text-amber-700 uppercase tracking-wider font-semibold">
                      {p.category || 'Crystal Specimen'}
                    </div>
                    <h4 className="text-sm font-semibold text-slate-900 mt-0.5 line-clamp-1 group-hover:text-amber-800">
                      {p.name || p.title}
                    </h4>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-1 font-light">
                      {p.subtitle || p.shortDescription || p.short_description || p.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-sm font-bold text-slate-900">
                        ₹{price.toLocaleString('en-IN')}
                      </span>
                      {originalPrice > price && (
                        <span className="text-xs text-slate-400 line-through ml-1.5">
                          ₹{originalPrice.toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onPreviewProduct(p)}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border border-slate-200 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditProduct(p)}
                        className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="p-4 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs shadow-xs">
          <div className="text-slate-500">
            Page <strong className="text-slate-900">{currentPage}</strong> of{' '}
            <strong className="text-slate-900">{totalPages}</strong>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 disabled:opacity-40 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200 disabled:opacity-40 transition-colors flex items-center gap-1 cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Bulk Delete Safety Confirmation Dialog */}
      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-2xl animate-in fade-in">
            <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-serif font-bold text-slate-900">
                Bulk Delete {selectedIds.length} Specimens?
              </h3>
              <p className="text-xs text-slate-600">
                Are you sure you want to delete these {selectedIds.length} selected crystal specimens? This action will remove their variants and images.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowBulkDeleteConfirm(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeBulkDelete}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold shadow-md shadow-rose-600/20 cursor-pointer"
              >
                Confirm Bulk Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
