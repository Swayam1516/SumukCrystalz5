'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

function resolveItemSellingPrice(product) {
  const candidates = [
    product?.price,
    product?.unitPrice,
    product?.sellingPrice,
    product?.selling_price,
  ];
  for (const val of candidates) {
    if (val !== undefined && val !== null && val !== '' && !Number.isNaN(Number(val))) {
      return Number(val);
    }
  }
  return 0;
}

function resolveItemOriginalPrice(product) {
  const candidates = [product?.originalPrice, product?.original_price];
  for (const val of candidates) {
    if (val !== undefined && val !== null && val !== '' && !Number.isNaN(Number(val))) {
      return Number(val);
    }
  }
  return 0;
}

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      isDrawerOpen: false,
      stockNotice: '',

      clearStockNotice: () => set({ stockNotice: '' }),
      openDrawer: () => set({ isDrawerOpen: true, stockNotice: '' }),
      closeDrawer: () => set({ isDrawerOpen: false, stockNotice: '' }),
      toggleDrawer: () => set((state) => ({ isDrawerOpen: !state.isDrawerOpen, stockNotice: '' })),

      addItem: (product, quantity = 1) => {
        set((state) => {
          const numericPrice = resolveItemSellingPrice(product);
          const numericOriginalPrice = resolveItemOriginalPrice(product);
          const reqQty = Math.max(1, Number(quantity) || 1);
          const hasStockLimit =
            product.stockCount !== undefined &&
            product.stockCount !== null &&
            !Number.isNaN(Number(product.stockCount));
          const maxStock = hasStockLimit ? Math.max(0, Number(product.stockCount)) : null;

          if (maxStock === 0) {
            return {
              stockNotice: `Out of stock / Not available${product.name ? `: ${product.name}` : ''}`,
              isDrawerOpen: state.isDrawerOpen,
            };
          }

          const targetVariant = product.variantLabel || '';
          const existingIndex = state.items.findIndex(
            (item) =>
              ((item.id && product.id && item.id === product.id) ||
                (item.productId && product.productId && item.productId === product.productId) ||
                (item.slug && product.slug && item.slug === product.slug) ||
                (item.name && product.name && item.name === product.name)) &&
              String(item.variantLabel || '') === String(targetVariant)
          );

          if (existingIndex > -1) {
            const updatedItems = [...state.items];
            const prev = updatedItems[existingIndex];
            const effectiveMax =
              maxStock !== null
                ? maxStock
                : prev.stockCount !== undefined && prev.stockCount !== null
                ? Math.max(0, Number(prev.stockCount))
                : null;
            const currentQty = Number(prev.quantity) || 1;
            const desiredQty = currentQty + reqQty;

            if (effectiveMax !== null && desiredQty > effectiveMax) {
              const cappedQty = Math.max(currentQty, effectiveMax);
              updatedItems[existingIndex] = {
                ...prev,
                stockCount: effectiveMax,
                quantity: cappedQty,
              };
              return {
                items: updatedItems,
                isDrawerOpen: true,
                stockNotice: `Not available — only ${effectiveMax} left in stock`,
              };
            }

            const resolvedPrice =
              numericPrice > 0 ? numericPrice : resolveItemSellingPrice(prev);
            const resolvedOriginal =
              numericOriginalPrice > 0 ? numericOriginalPrice : resolveItemOriginalPrice(prev);

            updatedItems[existingIndex] = {
              ...prev,
              ...product,
              variantLabel: targetVariant,
              price: resolvedPrice,
              unitPrice: resolvedPrice,
              selling_price: resolvedPrice,
              originalPrice: resolvedOriginal,
              original_price: resolvedOriginal,
              stockCount: effectiveMax !== null ? effectiveMax : prev.stockCount,
              quantity: desiredQty,
            };
            return { items: updatedItems, isDrawerOpen: true, stockNotice: '' };
          } else {
            const finalQty = maxStock !== null && reqQty > maxStock ? maxStock : reqQty;
            const notice =
              maxStock !== null && reqQty > maxStock
                ? `Not available — only ${maxStock} left in stock`
                : '';
            return {
              items: [
                ...state.items,
                {
                  ...product,
                  variantLabel: targetVariant,
                  price: numericPrice,
                  unitPrice: numericPrice,
                  selling_price: numericPrice,
                  originalPrice: numericOriginalPrice,
                  original_price: numericOriginalPrice,
                  stockCount: maxStock !== null ? maxStock : product.stockCount,
                  quantity: finalQty,
                },
              ],
              isDrawerOpen: true,
              stockNotice: notice,
            };
          }
        });
      },

      syncCartPrices: (latestProducts = []) => {
        if (!Array.isArray(latestProducts) || latestProducts.length === 0) return;
        set((state) => {
          if (!state.items || state.items.length === 0) return state;
          let changed = false;

          const updatedItems = state.items.map((item) => {
            if (item.itemType === 'service') return item;

            const matchedProduct = latestProducts.find(
              (p) =>
                (item.id && p.id && String(p.id) === String(item.id)) ||
                (item.slug && p.slug && String(p.slug) === String(item.slug)) ||
                (item.productId && p.id && String(p.id) === String(item.productId)) ||
                (item.product_id && p.product_id && String(p.product_id) === String(item.product_id) && item.name?.startsWith(p.name))
            );
            if (!matchedProduct) return item;

            let liveSelling = Number(
              matchedProduct.selling_price ?? matchedProduct.sellingPrice ?? matchedProduct.price ?? 0
            );
            let liveOriginal = Number(
              matchedProduct.original_price ?? matchedProduct.originalPrice ?? 0
            );
            let liveStock =
              matchedProduct.stockCount !== undefined && matchedProduct.stockCount !== null
                ? Number(matchedProduct.stockCount)
                : item.stockCount;

            if (Array.isArray(matchedProduct.variants) && matchedProduct.variants.length > 0 && (item.variantId || item.variantLabel)) {
              const vMatch = matchedProduct.variants.find(
                (v) =>
                  (item.variantId && v.id && String(v.id) === String(item.variantId)) ||
                  (item.variantLabel &&
                    (String(v.name || v.variant_name || '').toLowerCase() === String(item.variantLabel).toLowerCase()))
              );
              if (vMatch) {
                if (Number(vMatch.selling_price ?? vMatch.price) > 0) {
                  liveSelling = Number(vMatch.selling_price ?? vMatch.price);
                }
                if (Number(vMatch.original_price ?? vMatch.originalPrice) > 0) {
                  liveOriginal = Number(vMatch.original_price ?? vMatch.originalPrice);
                }
                if (vMatch.stock !== undefined && vMatch.stock !== null) {
                  liveStock = Number(vMatch.stock);
                }
              }
            }

            const clampedQty =
              typeof liveStock === 'number' && !Number.isNaN(liveStock) && liveStock > 0 && item.quantity > liveStock
                ? liveStock
                : item.quantity;

            if (
              (liveSelling > 0 &&
                (Number(item.price) !== liveSelling ||
                  Number(item.unitPrice) !== liveSelling ||
                  Number(item.originalPrice || 0) !== liveOriginal)) ||
              Number(item.stockCount) !== Number(liveStock) ||
              clampedQty !== item.quantity
            ) {
              changed = true;
              return {
                ...item,
                id: matchedProduct.id || item.id,
                slug: matchedProduct.slug || item.slug,
                price: liveSelling > 0 ? liveSelling : item.price,
                unitPrice: liveSelling > 0 ? liveSelling : item.unitPrice,
                selling_price: liveSelling > 0 ? liveSelling : item.selling_price,
                originalPrice: liveOriginal,
                original_price: liveOriginal,
                stockCount: liveStock,
                quantity: clampedQty,
                image: item.image || matchedProduct.heroImage || matchedProduct.images?.[0],
              };
            }
            return item;
          });

          return changed ? { items: updatedItems } : state;
        });
      },

      removeItem: (productId, variantLabel) => {
        set((state) => ({
          items: state.items.filter((item) => {
            const matchesId = item.id === productId || item.slug === productId || item.productId === productId;
            if (matchesId && variantLabel) {
              return item.variantLabel !== variantLabel;
            }
            return !matchesId;
          }),
          stockNotice: '',
        }));
      },

      updateQuantity: (productId, variantLabelOrQty, maybeQty) => {
        const hasVariant = typeof variantLabelOrQty === 'string';
        const variantLabel = hasVariant ? variantLabelOrQty : null;
        const quantity = hasVariant ? maybeQty : variantLabelOrQty;

        if (quantity <= 0) {
          get().removeItem(productId, variantLabel);
          return;
        }
        set((state) => {
          let notice = '';
          const items = state.items.map((item) => {
            const matchesId = item.id === productId || item.slug === productId || item.productId === productId;
            const matchesVariant = !variantLabel || item.variantLabel === variantLabel;
            if (!matchesId || !matchesVariant) return item;

            const hasLimit =
              item.stockCount !== undefined &&
              item.stockCount !== null &&
              !Number.isNaN(Number(item.stockCount));
            const maxStock = hasLimit ? Math.max(0, Number(item.stockCount)) : null;

            if (maxStock !== null && quantity > maxStock) {
              notice =
                maxStock === 0
                  ? 'Out of stock / Not available'
                  : `Not available — only ${maxStock} left in stock`;
              return { ...item, quantity: Math.max(1, maxStock) };
            }
            return { ...item, quantity };
          });
          return { items, stockNotice: notice };
        });
      },

      clearCart: () => set({ items: [] }),

      getTotalCount: () => {
        return get().items.reduce((total, item) => total + (item.quantity || 1), 0);
      },

      getTotalPrice: () => {
        return get().items.reduce((total, item) => {
          const rawPrice =
            item.price !== undefined && item.price !== null && item.price !== ''
              ? item.price
              : item.unitPrice !== undefined && item.unitPrice !== null && item.unitPrice !== ''
              ? item.unitPrice
              : 0;
          const price = Number(rawPrice) || 0;
          const qty = Number(item.quantity) || 1;
          return total + price * qty;
        }, 0);
      },
    }),
    {
      name: 'crystal-cart-storage',
    }
  )
);
