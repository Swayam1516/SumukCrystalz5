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

      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      toggleDrawer: () => set((state) => ({ isDrawerOpen: !state.isDrawerOpen })),

      addItem: (product, quantity = 1) => {
        set((state) => {
          const numericPrice = resolveItemSellingPrice(product);
          const numericOriginalPrice = resolveItemOriginalPrice(product);

          const existingIndex = state.items.findIndex(
            (item) =>
              (item.id && product.id && item.id === product.id && item.variantLabel === product.variantLabel) ||
              (item.productId && product.productId && item.productId === product.productId && item.variantLabel === product.variantLabel) ||
              (item.slug && product.slug && item.slug === product.slug && item.variantLabel === product.variantLabel) ||
              (item.name && product.name && item.name === product.name && item.variantLabel === product.variantLabel)
          );

          if (existingIndex > -1) {
            const updatedItems = [...state.items];
            const prev = updatedItems[existingIndex];
            const resolvedPrice =
              numericPrice > 0 ? numericPrice : resolveItemSellingPrice(prev);
            const resolvedOriginal =
              numericOriginalPrice > 0 ? numericOriginalPrice : resolveItemOriginalPrice(prev);

            updatedItems[existingIndex] = {
              ...prev,
              ...product,
              price: resolvedPrice,
              unitPrice: resolvedPrice,
              selling_price: resolvedPrice,
              originalPrice: resolvedOriginal,
              original_price: resolvedOriginal,
              quantity: (prev.quantity || 1) + (quantity || 1),
            };
            return { items: updatedItems, isDrawerOpen: true };
          } else {
            return {
              items: [
                ...state.items,
                {
                  ...product,
                  price: numericPrice,
                  unitPrice: numericPrice,
                  selling_price: numericPrice,
                  originalPrice: numericOriginalPrice,
                  original_price: numericOriginalPrice,
                  quantity: quantity || 1,
                },
              ],
              isDrawerOpen: true,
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

            // Only apply variant price when the cart item explicitly selected a real variant
            if (Array.isArray(matchedProduct.variants) && matchedProduct.variants.length > 0 && (item.variantId || item.variantLabel)) {
              const vMatch = matchedProduct.variants.find(
                (v) =>
                  (item.variantId && v.id && String(v.id) === String(item.variantId)) ||
                  (item.variantLabel &&
                    (String(v.name || v.variant_name || '').toLowerCase() === String(item.variantLabel).toLowerCase()))
              );
              if (vMatch && Number(vMatch.selling_price ?? vMatch.price) > 0) {
                liveSelling = Number(vMatch.selling_price ?? vMatch.price);
                if (Number(vMatch.original_price ?? vMatch.originalPrice) > 0) {
                  liveOriginal = Number(vMatch.original_price ?? vMatch.originalPrice);
                }
              }
            }

            if (
              liveSelling > 0 &&
              (Number(item.price) !== liveSelling ||
                Number(item.unitPrice) !== liveSelling ||
                Number(item.originalPrice || 0) !== liveOriginal)
            ) {
              changed = true;
              return {
                ...item,
                id: matchedProduct.id || item.id,
                slug: matchedProduct.slug || item.slug,
                price: liveSelling,
                unitPrice: liveSelling,
                selling_price: liveSelling,
                originalPrice: liveOriginal,
                original_price: liveOriginal,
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
        set((state) => ({
          items: state.items.map((item) => {
            const matchesId = item.id === productId || item.slug === productId || item.productId === productId;
            const matchesVariant = !variantLabel || item.variantLabel === variantLabel;
            return matchesId && matchesVariant ? { ...item, quantity } : item;
          }),
        }));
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
