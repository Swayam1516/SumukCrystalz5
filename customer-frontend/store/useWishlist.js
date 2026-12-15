'use client';

import { create } from 'zustand';
import { supabase, normalizeProduct } from '../lib/supabase';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const useWishlistStore = create((set, get) => ({
  items: [],
  productIds: [],
  loadedUserId: null,
  loading: false,

  clearWishlist: () => set({ items: [], productIds: [], loadedUserId: null, loading: false }),

  loadWishlist: async (userId) => {
    if (!userId) {
      set({ items: [], productIds: [], loadedUserId: null, loading: false });
      return [];
    }

    set({ loading: true });
    try {
      const { data, error } = await supabase
        .from('wishlists')
        .select('id, product_id, created_at, products(*, product_variants(*), product_images(*))')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const normalized = (data || [])
        .filter((row) => row.products)
        .map((row) => {
          const prod = normalizeProduct(row.products);
          return {
            ...prod,
            wishlist_id: row.id,
            product_id: row.product_id,
          };
        });

      const ids = (data || []).map((row) => String(row.product_id));
      set({
        items: normalized,
        productIds: ids,
        loadedUserId: userId,
        loading: false,
      });
      return normalized;
    } catch (err) {
      console.warn('Wishlist fetch note:', err.message);
      set({ loading: false });
      return [];
    }
  },

  isInWishlist: (productId) => {
    if (!productId) return false;
    return get().productIds.includes(String(productId));
  },

  toggleWishlist: async (userId, productId, onRequireAuth) => {
    if (!userId) {
      if (typeof onRequireAuth === 'function') onRequireAuth();
      return { ok: false, saved: false, reason: 'auth_required' };
    }

    const targetId = String(productId || '');
    if (!UUID_REGEX.test(targetId)) {
      return { ok: false, saved: false, reason: 'invalid_product' };
    }

    const exists = get().productIds.includes(targetId);

    if (exists) {
      const { error } = await supabase
        .from('wishlists')
        .delete()
        .eq('user_id', userId)
        .eq('product_id', targetId);

      if (error) {
        console.warn('Wishlist delete note:', error.message);
        return { ok: false, saved: true, error: error.message };
      }

      set((state) => ({
        items: state.items.filter((it) => String(it.id || it.product_id) !== targetId),
        productIds: state.productIds.filter((id) => id !== targetId),
      }));
      return { ok: true, saved: false };
    }

    const { error } = await supabase
      .from('wishlists')
      .insert([{ user_id: userId, product_id: targetId }]);

    if (error && !String(error.message || '').toLowerCase().includes('duplicate')) {
      console.warn('Wishlist insert note:', error.message);
      return { ok: false, saved: false, error: error.message };
    }

    await get().loadWishlist(userId);
    return { ok: true, saved: true };
  },

  removeFromWishlist: async (userId, productId) => {
    if (!userId || !productId) return;
    const targetId = String(productId);
    await supabase
      .from('wishlists')
      .delete()
      .eq('user_id', userId)
      .eq('product_id', targetId);

    set((state) => ({
      items: state.items.filter((it) => String(it.id || it.product_id) !== targetId),
      productIds: state.productIds.filter((id) => id !== targetId),
    }));
  },
}));
