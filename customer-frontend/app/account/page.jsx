'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import LuxuryInvoiceModal from '@/components/LuxuryInvoiceModal';
import ProductReviewModal from '@/components/ProductReviewModal';
import { useAuthStore } from '@/store/useAuth';
import { useCartStore } from '@/store/useCart';
import { useWishlistStore } from '@/store/useWishlist';
import { supabase, getSupabaseOrdersByUser, normalizeProduct } from '@/lib/supabase';
import {
  LayoutDashboard,
  Sparkles,
  Package,
  User,
  Heart,
  MapPin,
  Bell,
  Printer,
  Truck,
  ExternalLink,
  CheckCircle2,
  Clock,
  Shield,
  ChevronRight,
  LogOut,
  Edit3,
  Save,
  ShoppingBag,
  ArrowRight,
  Copy,
  Check,
  Award,
  Crown,
  Star
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || '';

export default function AccountPage() {
  const router = useRouter();
  const { user, token, isAuthenticated, logout, openAuthModal, initAuth, updateUser } = useAuthStore();
  const { addItem, openDrawer } = useCartStore();
  const {
    items: wishlist,
    loadWishlist,
    removeFromWishlist: removeWishlistRow,
    clearWishlist,
  } = useWishlistStore();

  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'orders' | 'tracking' | 'wishlist' | 'addresses' | 'profile' | 'notifications'
  
  // Data States
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  const [selectedTrackingOrder, setSelectedTrackingOrder] = useState(null);
  const [copiedAwb, setCopiedAwb] = useState(null);

  // Product Review Modal State
  const [selectedReviewItem, setSelectedReviewItem] = useState(null);
  const [selectedReviewOrderId, setSelectedReviewOrderId] = useState(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  // Profile Form State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    phone: '',
    zodiac: 'Leo',
    spiritualIntent: 'Wealth & Abundance',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');

  // Addresses State
  const [addresses, setAddresses] = useState([]);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressIndex, setEditingAddressIndex] = useState(null);
  const [addressForm, setAddressForm] = useState({
    label: 'Home',
    name: '',
    phone: '',
    address: '',
    addressLine2: '',
    city: '',
    state: '',
    pincode: '',
    isDefault: true,
  });

  // Notification Preferences
  const [notifications, setNotifications] = useState({
    whatsappShipment: true,
    whatsappOffers: false,
    emailInvoice: true,
    emailAstrology: true,
  });

  useEffect(() => {
    setMounted(true);
    initAuth();
    if (typeof window !== 'undefined') {
      const requestedTab = new URLSearchParams(window.location.search).get('tab');
      if (requestedTab && ['overview', 'orders', 'tracking', 'wishlist', 'addresses', 'profile', 'notifications'].includes(requestedTab)) {
        setActiveTab(requestedTab);
      }
    }
  }, [initAuth]);

  // Sync profile when user loads
  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name || '',
        email: user.email || '',
        phone: user.phone || '',
        zodiac: user.zodiac || 'Leo',
        spiritualIntent: user.spiritualIntent || 'Wealth & Abundance',
      });
    }
  }, [user]);

  // Load wishlist, saved addresses, profile, and subscribe to live Supabase Realtime order updates
  useEffect(() => {
    if (!user?.id) {
      clearWishlist();
      setAddresses([]);
      return;
    }

    let cancelled = false;

    const loadAccountData = async () => {
      const [, addressResult, profileResult] = await Promise.all([
        loadWishlist(user.id),
        supabase
          .from('customer_addresses')
          .select('*')
          .eq('user_id', user.id)
          .order('is_default', { ascending: false })
          .order('created_at', { ascending: true }),
        supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle(),
      ]);

      if (cancelled) return;
      const liveAddresses = (addressResult.data || []).filter((address) => {
        const line1 = String(address.address_line_1 || '').toLowerCase();
        const line2 = String(address.address_line_2 || '').toLowerCase();
        return !line1.includes('villa 14')
          && !line1.includes('suite 402')
          && !line2.includes('sus gaon')
          && String(address.pincode || '') !== '411045';
      });
      setAddresses(liveAddresses);

      if (profileResult?.data) {
        setProfileData((prev) => ({
          ...prev,
          name: profileResult.data.full_name || prev.name || user.name || '',
          phone: profileResult.data.phone || prev.phone || user.phone || '',
          email: user.email || prev.email || '',
        }));
      }
    };

    loadAccountData().catch(() => {});

    const formatOrderRow = (ord) => {
      const rawItems = ord.order_items || ord.items || [];
      return {
        ...ord,
        items: rawItems.map((it) => ({
          id: it.id || it._id,
          product_id: it.product_id || it.productId || it.id,
          name: it.product_name || it.name,
          image: it.product_image || it.image || '',
          price: Number(it.price || it.unit_price || it.unitPrice || 0),
          quantity: Number(it.quantity || 1),
          variantLabel: it.variant_label || it.variantLabel || '',
          is_reviewed: it.is_reviewed || false,
        })),
      };
    };

    const channel = supabase
      .channel(`customer-orders-${user.id}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'orders',
        filter: `user_id=eq.${user.id}`,
      }, (payload) => {
        if (!payload?.new) return;
        setOrders((current) =>
          current.map((order) =>
            order.id === payload.new.id
              ? { ...order, ...payload.new, items: order.items, order_items: order.order_items }
              : order
          )
        );
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'orders',
        filter: `user_id=eq.${user.id}`,
      }, async () => {
        const refreshed = await getSupabaseOrdersByUser(user.id);
        setOrders((refreshed || []).map(formatOrderRow));
      })
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [user?.id, loadWishlist, clearWishlist]);

  // Fetch paid/verified Supabase orders only
  useEffect(() => {
    const fetchOrders = async () => {
      setLoadingOrders(true);
      setOrders([]);
      try {
        if (!user?.id) {
          setOrders([]);
          return;
        }
        const remoteOrders = await getSupabaseOrdersByUser(user.id);
        const legacyOrderNumbers = new Set(['ORD-100284', 'ORD-100192', 'ORD-108842', 'ORD-108843', 'ORD-108844']);
        const formatted = remoteOrders
          .filter((ord) => !legacyOrderNumbers.has(ord.order_number) && !legacyOrderNumbers.has(ord.orderId))
          .map((ord) => {
            const rawItems = ord.order_items || ord.items || [];
            return {
              ...ord,
              items: rawItems.map((it) => ({
                id: it.id || it._id,
                product_id: it.product_id,
                name: it.product_name || it.name,
                image: it.product_image || it.image || '',
                price: Number(it.price || it.unitPrice || 0),
                quantity: Number(it.quantity || 1),
                is_reviewed: it.is_reviewed || false,
              })),
            };
          });
        setOrders(formatted);
      } catch (err) {
        console.warn('Could not fetch verified Supabase orders:', err);
        setOrders([]);
      } finally {
        setLoadingOrders(false);
      }
    };

    fetchOrders();
  }, [user]);

  const handleCopyAwb = (awb) => {
    if (!awb) return;
    navigator.clipboard.writeText(awb);
    setCopiedAwb(awb);
    setTimeout(() => setCopiedAwb(null), 2500);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMessage('');

    try {
      if (!user?.id) throw new Error('Please sign in before updating your profile.');

      const { error } = await supabase
        .from('profiles')
        .upsert({ id: user.id, full_name: profileData.name, phone: profileData.phone, updated_at: new Date().toISOString() })
        .select()
        .single();
      if (error) throw error;

      await supabase.auth.updateUser({ data: { full_name: profileData.name, name: profileData.name, phone: profileData.phone } });
      if (updateUser) updateUser({ name: profileData.name, fullName: profileData.name, phone: profileData.phone });

      setProfileMessage('Your customer profile has been saved.');
      setIsEditingProfile(false);
    } catch (err) {
      setProfileMessage(err.message || 'Unable to save profile.');
    } finally {
      setSavingProfile(false);
      setTimeout(() => setProfileMessage(''), 4000);
    }
  };

  const handleRemoveFromWishlist = async (productId) => {
    if (!user?.id) return;
    await removeWishlistRow(user.id, productId);
  };

  const handleMoveToCart = (item) => {
    const normalized = item?.sellingPrice ? item : normalizeProduct(item);
    const price = Number(normalized?.price ?? normalized?.selling_price ?? 0);
    addItem({
      productId: normalized?.id || item.product_id || item.id,
      id: normalized?.id || item.product_id || item.id,
      slug: normalized?.slug || item.slug,
      name: normalized?.name || item.name,
      image: normalized?.images?.[0] || normalized?.heroImage || item.hero_image || '',
      price,
      unitPrice: price,
      selling_price: price,
      originalPrice: Number(normalized?.originalPrice ?? 0),
      stockCount: Number(normalized?.stockCount ?? item.total_stock ?? 0),
      quantity: 1,
    });
    openDrawer();
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!user?.id) return;

    const phone = String(addressForm.phone || '').replace(/\D/g, '');
    const pincode = String(addressForm.pincode || '').replace(/\D/g, '');
    if (!/^\d{10}$/.test(phone) || !/^\d{6}$/.test(pincode)) {
      setProfileMessage('Phone must be 10 digits and PIN code must be 6 digits.');
      return;
    }

    const payload = {
      user_id: user.id,
      label: addressForm.label,
      full_name: addressForm.name,
      phone,
      email: user.email,
      address_line_1: addressForm.address,
      address_line_2: addressForm.addressLine2 || null,
      city: addressForm.city,
      state: addressForm.state,
      pincode,
      country: 'India',
      is_default: addressForm.isDefault,
    };

    if (payload.is_default) {
      await supabase.from('customer_addresses').update({ is_default: false }).eq('user_id', user.id);
    }

    const existing = editingAddressIndex !== null ? addresses[editingAddressIndex] : null;
    const result = existing?.id
      ? await supabase.from('customer_addresses').update(payload).eq('id', existing.id).eq('user_id', user.id).select().single()
      : await supabase.from('customer_addresses').insert(payload).select().single();

    if (result.error) {
      setProfileMessage(result.error.message);
      return;
    }

    const refreshed = await supabase
      .from('customer_addresses')
      .select('*')
      .eq('user_id', user.id)
      .order('is_default', { ascending: false });
    setAddresses(refreshed.data || []);
    setShowAddressModal(false);
    setEditingAddressIndex(null);
    setAddressForm({
      label: 'Home', name: '', phone: '', address: '', addressLine2: '', city: '', state: '', pincode: '', isDefault: false,
    });
  };

  const handleSetDefaultAddress = async (addressId) => {
    if (!user?.id) return;
    await supabase.from('customer_addresses').update({ is_default: false }).eq('user_id', user.id);
    await supabase.from('customer_addresses').update({ is_default: true }).eq('id', addressId).eq('user_id', user.id);
    const refreshed = await supabase.from('customer_addresses').select('*').eq('user_id', user.id).order('is_default', { ascending: false });
    setAddresses(refreshed.data || []);
  };

  const handleRemoveAddress = async (addressId) => {
    if (!user?.id) return;
    await supabase.from('customer_addresses').delete().eq('id', addressId).eq('user_id', user.id);
    setAddresses((current) => current.filter((address) => address.id !== addressId));
  };

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-[#07050d] text-white flex flex-col selection:bg-amber-500 selection:text-black">
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Luxury Top Header Banner */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#171026] via-[#100b1d] to-[#1c1230] border border-amber-500/25 p-6 sm:p-10 mb-8 shadow-2xl">
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-amber-400/20 to-amber-600/10 border-2 border-amber-400/40 flex items-center justify-center shadow-lg shadow-amber-500/10">
                <Crown className="w-8 h-8 sm:w-10 sm:h-10 text-amber-300" />
              </div>

              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-500/10 border border-amber-400/30 text-[10px] font-mono font-bold text-amber-300 uppercase tracking-widest mb-1.5">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span>Sanctuary Customer Tier I</span>
                </div>
                <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-white tracking-wide">
                  {user ? user.name || 'Customer' : 'Customer Account'}
                </h1>
                <p className="text-xs sm:text-sm text-neutral-400 font-mono mt-1">
                  {user ? user.email : 'Sign in to access your consecrated orders & provenance vault'}
                </p>
              </div>
            </div>

            {user ? (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    logout();
                    router.push('/');
                  }}
                  className="px-5 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/30 border border-red-500/40 hover:border-red-500/60 text-red-200 text-xs font-mono font-bold transition flex items-center gap-2 shadow-lg hover:shadow-red-500/20"
                  title="Sign Out of Sanctuary"
                >
                  <LogOut className="w-4 h-4 text-red-400" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => openAuthModal('login')}
                className="btn-pill-primary px-6 py-3 rounded-full text-xs font-mono font-bold uppercase tracking-wider shadow-xl flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-black" />
                <span>Sign In to Sanctuary</span>
              </button>
            )}
          </div>
        </div>

        {/* Not Logged In Prompt */}
        {!user && (
          <div className="my-12 text-center py-16 px-6 rounded-3xl bg-[#0c0915] border border-amber-500/20 shadow-2xl max-w-2xl mx-auto space-y-6">
            <div className="w-16 h-16 mx-auto rounded-full bg-amber-500/10 border border-amber-400/30 flex items-center justify-center">
              <Shield className="w-8 h-8 text-amber-300" />
            </div>
            <div className="space-y-2">
              <h2 className="font-serif text-2xl font-bold text-white">Private Sanctuary Vault</h2>
              <p className="text-xs sm:text-sm text-neutral-400 font-mono max-w-md mx-auto leading-relaxed">
                Connect your customer account to review your consecrated crystals, live Shiprocket tracking, official Vedic certificates, and invoices.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                onClick={() => openAuthModal('login')}
                className="btn-pill-primary w-full sm:w-auto px-8 py-3 rounded-full text-xs font-mono font-bold uppercase tracking-wider"
              >
                Sign In
              </button>
              <button
                onClick={() => openAuthModal('register')}
                className="btn-pill-secondary w-full sm:w-auto px-8 py-3 rounded-full text-xs font-mono font-bold uppercase tracking-wider"
              >
                Create Account
              </button>
            </div>
          </div>
        )}

        {/* Authenticated Dashboard Content */}
        {user && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar Navigation */}
            <aside className="lg:col-span-1 space-y-2">
              <div className="bg-[#0e0a19] rounded-2xl border border-amber-500/20 p-2 space-y-1 shadow-xl">
                <button
                  onClick={() => setActiveTab('overview')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-mono font-bold transition cursor-pointer ${
                    activeTab === 'overview'
                      ? 'bg-gradient-to-r from-amber-500/20 to-amber-600/10 text-amber-300 border border-amber-500/30'
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <LayoutDashboard className="w-4 h-4" />
                    <span>Overview</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-500" />
                </button>

                <button
                  onClick={() => setActiveTab('orders')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-mono font-bold transition cursor-pointer ${
                    activeTab === 'orders'
                      ? 'bg-gradient-to-r from-amber-500/20 to-amber-600/10 text-amber-300 border border-amber-500/30'
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Package className="w-4 h-4" />
                    <span>My Orders</span>
                  </div>
                  {orders.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px]">
                      {orders.length}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('tracking')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-mono font-bold transition cursor-pointer ${
                    activeTab === 'tracking'
                      ? 'bg-gradient-to-r from-amber-500/20 to-amber-600/10 text-amber-300 border border-amber-500/30'
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Truck className="w-4 h-4" />
                    <span>Order Tracking</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-500" />
                </button>

                <button
                  onClick={() => setActiveTab('profile')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-mono font-bold transition cursor-pointer ${
                    activeTab === 'profile'
                      ? 'bg-gradient-to-r from-amber-500/20 to-amber-600/10 text-amber-300 border border-amber-500/30'
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <User className="w-4 h-4" />
                    <span>Personal Details</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-500" />
                </button>

                <button
                  onClick={() => setActiveTab('wishlist')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-mono font-bold transition cursor-pointer ${
                    activeTab === 'wishlist'
                      ? 'bg-gradient-to-r from-amber-500/20 to-amber-600/10 text-amber-300 border border-amber-500/30'
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Heart className="w-4 h-4" />
                    <span>Wishlist</span>
                  </div>
                  {wishlist.length > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px]">
                      {wishlist.length}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('addresses')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-mono font-bold transition cursor-pointer ${
                    activeTab === 'addresses'
                      ? 'bg-gradient-to-r from-amber-500/20 to-amber-600/10 text-amber-300 border border-amber-500/30'
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <MapPin className="w-4 h-4" />
                    <span>Addresses</span>
                  </div>
                  {addresses.length > 0 ? (
                    <span className="px-2 py-0.5 rounded-full bg-white/10 text-neutral-200 text-[10px]">
                      {addresses.length}
                    </span>
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-neutral-500" />
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('notifications')}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-mono font-bold transition ${
                    activeTab === 'notifications'
                      ? 'bg-gradient-to-r from-amber-500/20 to-amber-600/10 text-amber-300 border border-amber-500/30'
                      : 'text-neutral-400 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Bell className="w-4 h-4" />
                    <span>Notifications &amp; Vedic Alerts</span>
                  </div>
                  <ChevronRight className="w-3.5 h-3.5 text-neutral-500" />
                </button>

                {/* Prominent Sidebar Sign Out Option */}
                <div className="pt-2 border-t border-white/10">
                  <button
                    onClick={() => {
                      logout();
                      router.push('/');
                    }}
                    className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-mono font-bold text-red-300 hover:text-red-200 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 transition shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <LogOut className="w-4 h-4 text-red-400" />
                      <span>Sign Out</span>
                    </div>
                    <span className="text-[10px] text-red-400/80 font-mono">Exit Vault</span>
                  </button>
                </div>
              </div>

              {/* Founder Spiritual Note */}
              <div className="p-5 rounded-2xl bg-[#0b0814] border border-amber-500/15 space-y-2.5">
                <div className="flex items-center gap-2 text-amber-300 text-xs font-serif font-bold">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span>Consecration Guarantee</span>
                </div>
                <p className="text-[11px] text-neutral-400 font-mono leading-relaxed">
                  Every specimen is individually attuned with 432Hz Sound Bowls and Vedic sacred mantras before dispatch.
                </p>
                <div className="pt-1 text-[10px] text-amber-400/80 font-mono italic">
                  — Soumya Naveen, Founder &amp; Healer
                </div>
              </div>
            </aside>

            {/* Main Content Pane */}
            <div className="lg:col-span-3 space-y-6">
              {/* ============================================================== */}
              {/* TAB 0: OVERVIEW (LIVE DATABASE METRICS)                        */}
              {/* ============================================================== */}
              {activeTab === 'overview' && (() => {
                const activeInTransitCount = orders.filter((o) =>
                  ['confirmed', 'processing', 'shipped', 'in transit', 'out for delivery'].includes(
                    String(o.order_status || o.status || '').toLowerCase()
                  )
                ).length;

                return (
                  <div className="space-y-6">
                    <div>
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                        Customer Overview
                      </h2>
                      <p className="text-xs text-neutral-400 font-mono mt-0.5">
                        Live summary of your verified orders, wishlist items, and saved delivery addresses.
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <button
                        type="button"
                        onClick={() => setActiveTab('orders')}
                        className="p-5 rounded-2xl bg-[#0e0a19] border border-amber-500/20 text-left hover:border-amber-400/50 transition cursor-pointer"
                      >
                        <p className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">Verified Orders</p>
                        <p className="text-2xl font-bold font-mono text-amber-300 mt-1">{orders.length}</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('tracking')}
                        className="p-5 rounded-2xl bg-[#0e0a19] border border-cyan-500/20 text-left hover:border-cyan-400/50 transition cursor-pointer"
                      >
                        <p className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">Active / In-Transit</p>
                        <p className="text-2xl font-bold font-mono text-cyan-300 mt-1">{activeInTransitCount}</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('wishlist')}
                        className="p-5 rounded-2xl bg-[#0e0a19] border border-rose-500/20 text-left hover:border-rose-400/50 transition cursor-pointer"
                      >
                        <p className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">Wishlist Items</p>
                        <p className="text-2xl font-bold font-mono text-rose-300 mt-1">{wishlist.length}</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('addresses')}
                        className="p-5 rounded-2xl bg-[#0e0a19] border border-emerald-500/20 text-left hover:border-emerald-400/50 transition cursor-pointer"
                      >
                        <p className="text-[10px] font-mono uppercase tracking-wider text-neutral-400">Saved Addresses</p>
                        <p className="text-2xl font-bold font-mono text-emerald-300 mt-1">{addresses.length}</p>
                      </button>
                    </div>

                    <div className="p-6 rounded-3xl bg-[#0e0a19] border border-white/10 space-y-4">
                      <div className="flex items-center justify-between border-b border-white/10 pb-3">
                        <h3 className="font-serif text-lg font-bold text-white">Recent Orders</h3>
                        {orders.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setActiveTab('orders')}
                            className="text-xs font-mono text-amber-300 hover:underline cursor-pointer"
                          >
                            View All Orders &rarr;
                          </button>
                        )}
                      </div>

                      {orders.length === 0 ? (
                        <div className="py-8 text-center space-y-3">
                          <p className="text-sm font-serif text-white">No orders placed yet</p>
                          <Link
                            href="/shop"
                            className="btn-pill-primary inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-mono font-bold uppercase tracking-wider"
                          >
                            <ShoppingBag className="w-3.5 h-3.5 text-black" />
                            <span>Browse Shop</span>
                          </Link>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {orders.slice(0, 3).map((ord) => (
                            <div
                              key={ord.id || ord.order_number}
                              className="p-4 rounded-2xl bg-[#090712] border border-white/10 flex items-center justify-between gap-4"
                            >
                              <div>
                                <p className="font-mono text-xs font-bold text-white">
                                  {ord.order_number || ord.orderNumber}
                                </p>
                                <p className="text-[11px] font-mono text-neutral-400 mt-0.5">
                                  Status: <span className="text-amber-300 font-bold">{ord.order_status || 'Confirmed'}</span>
                                  {ord.courier_name ? ` • ${ord.courier_name}` : ''}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="font-mono text-sm font-bold text-amber-300">
                                  ₹{Number(ord.total_amount ?? ord.total ?? 0).toLocaleString('en-IN')}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setActiveTab('tracking')}
                                  className="text-[10px] font-mono text-cyan-300 hover:underline cursor-pointer"
                                >
                                  Track Shipment
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* ============================================================== */}
              {/* TAB: ORDER TRACKING (LIVE REALTIME SYNC)                       */}
              {/* ============================================================== */}
              {activeTab === 'tracking' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                      Live Order Tracking
                    </h2>
                    <p className="text-xs text-neutral-400 font-mono mt-0.5">
                      Real-time fulfillment status, courier partner, and tracking updates synced from Admin.
                    </p>
                  </div>

                  {orders.length === 0 ? (
                    <div className="py-16 text-center rounded-3xl bg-[#0e0a19] border border-white/10 p-8 space-y-4">
                      <Truck className="w-12 h-12 text-neutral-600 mx-auto" />
                      <p className="font-serif text-lg font-bold text-white">No orders placed yet</p>
                      <Link
                        href="/shop"
                        className="btn-pill-primary inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-mono font-bold uppercase tracking-wider"
                      >
                        <ShoppingBag className="w-4 h-4 text-black" />
                        <span>Explore Shop</span>
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {orders.map((order, idx) => {
                        const orderNum = order.order_number || order.orderNumber || order.razorpay_order_id;
                        const statusRaw = order.order_status || order.status || 'Confirmed';
                        const statusLower = String(statusRaw).toLowerCase();
                        const steps = [
                          { label: 'Order Confirmed', completed: true },
                          { label: 'Processing / Consecration', completed: ['processing', 'shipped', 'in transit', 'out for delivery', 'delivered'].includes(statusLower) },
                          { label: 'Shipped / In Transit', completed: ['shipped', 'in transit', 'out for delivery', 'delivered'].includes(statusLower) },
                          { label: 'Out for Delivery', completed: ['out for delivery', 'delivered'].includes(statusLower) },
                          { label: 'Delivered', completed: statusLower === 'delivered' },
                        ];
                        const updatedAt = order.status_updated_at || order.updated_at || order.created_at;

                        return (
                          <div key={order.id || idx} className="p-6 rounded-3xl bg-[#0e0a19] border border-amber-500/20 space-y-5">
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                              <div>
                                <p className="font-mono text-sm font-bold text-white">{orderNum}</p>
                                <p className="text-[11px] font-mono text-neutral-400 mt-0.5">
                                  Updated: {updatedAt ? new Date(updatedAt).toLocaleString('en-IN') : 'Just now'}
                                </p>
                              </div>
                              <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-mono font-bold">
                                {statusRaw}
                              </span>
                            </div>

                            <div className="grid grid-cols-5 gap-2 text-center">
                              {steps.map((s, sIdx) => (
                                <div key={sIdx} className="space-y-1.5">
                                  <div className={`h-2 rounded-full ${s.completed ? 'bg-gradient-to-r from-amber-400 to-emerald-400' : 'bg-white/10'}`} />
                                  <p className={`text-[10px] font-mono ${s.completed ? 'text-amber-300 font-bold' : 'text-neutral-500'}`}>
                                    {s.label}
                                  </p>
                                </div>
                              ))}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10 text-xs font-mono">
                              <div className="text-neutral-300">
                                Courier Partner: <strong className="text-white">{order.courier_name || 'Awaiting dispatch assignment'}</strong>
                              </div>
                              <div className="flex items-center gap-2 text-neutral-300">
                                <span>Tracking ID: <strong className="text-cyan-300">{order.tracking_number || 'Awaiting dispatch assignment'}</strong></span>
                                {order.tracking_number && (
                                  <button
                                    type="button"
                                    onClick={() => handleCopyAwb(order.tracking_number)}
                                    className="p-1 text-neutral-400 hover:text-white cursor-pointer"
                                    title="Copy Tracking ID"
                                  >
                                    {copiedAwb === order.tracking_number ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ============================================================== */}
              {/* TAB 1: ORDERS & TRACKING                                        */}
              {/* ============================================================== */}
              {activeTab === 'orders' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                        Your Consecrated Orders
                      </h2>
                      <p className="text-xs text-neutral-400 font-mono mt-0.5">
                        Track live courier progress, download tax invoices, and view attunement certificates.
                      </p>
                    </div>

                    <Link
                      href="/shop"
                      className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono text-amber-300 hover:text-white transition"
                    >
                      <span>Explore Catalog</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  {loadingOrders ? (
                    <div className="py-20 text-center space-y-3">
                      <div className="w-8 h-8 mx-auto border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
                      <p className="text-xs font-mono text-neutral-400">Loading your sacred vault records...</p>
                    </div>
                  ) : orders.length === 0 ? (
                    <div className="py-16 text-center rounded-3xl bg-[#0e0a19] border border-white/10 p-8 space-y-4">
                      <Package className="w-12 h-12 text-neutral-600 mx-auto" />
                      <div className="space-y-1">
                        <p className="font-serif text-lg font-bold text-white">No orders placed yet</p>
                        <p className="text-xs font-mono text-neutral-400 max-w-sm mx-auto">
                          Visit the shop to place your first order.
                        </p>
                      </div>
                      <Link
                        href="/shop"
                        className="btn-pill-primary inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-mono font-bold uppercase tracking-wider"
                      >
                        <ShoppingBag className="w-4 h-4 text-black" />
                        <span>Visit Sacred Store</span>
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {orders.map((order, idx) => {
                        const orderNum = order.orderNumber || order.order_number || order.razorpay_order_id || 'Order number unavailable';
                        const orderDate = order.createdAt || order.created_at
                          ? new Date(order.createdAt || order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                          : 'Date unavailable';
                        const items = order.items || [];
                        const status = String(order.order_status || order.status || 'Confirmed').toLowerCase();
                        const awbNumber = order.tracking_number || order.awbNumber || order.shipping?.awb_code;
                        const courierName = order.courier_name || 'Awaiting dispatch assignment';
                        const totalAmount = Number(order.total_amount ?? order.total ?? 0);
                        const steps = [
                          { label: 'Order Confirmed', completed: true },
                          { label: 'Processing', completed: ['processing','shipped','in transit','out for delivery','delivered'].includes(status) },
                          { label: 'Shipped', completed: ['shipped','in transit','out for delivery','delivered'].includes(status) },
                          { label: 'Out for Delivery', completed: ['out for delivery','delivered'].includes(status) },
                          { label: 'Delivered', completed: status === 'delivered' },
                        ];

                        return (
                          <div
                            key={order._id || order.id || idx}
                            className="bg-[#0e0a19] rounded-3xl border border-amber-500/20 overflow-hidden shadow-2xl transition hover:border-amber-500/40"
                          >
                            {/* Card Header */}
                            <div className="p-5 sm:p-6 bg-gradient-to-r from-white/[0.03] to-transparent border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-sm sm:text-base font-bold text-white">
                                    {orderNum}
                                  </span>
                                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                                    status === 'delivered'
                                      ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                                      : status === 'shipped'
                                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                                      : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                  }`}>
                                    {status}
                                  </span>
                                </div>
                                <p className="text-[11px] text-neutral-400 font-mono">
                                  Placed on {orderDate} • Total: <span className="text-amber-300 font-bold">₹{totalAmount.toLocaleString('en-IN')}</span>
                                </p>
                              </div>

                              <div className="flex items-center gap-2 sm:gap-3">
                                <button
                                  onClick={() => {
                                    setSelectedInvoiceOrder(order);
                                    setIsInvoiceOpen(true);
                                  }}
                                  className="px-3.5 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold transition flex items-center gap-1.5"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  <span>Invoice &amp; Certificate</span>
                                </button>
                              </div>
                            </div>

                            {/* Tracking Timeline Bar */}
                            <div className="p-5 sm:p-6 bg-[#090712] border-b border-white/5">
                              <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-2 text-xs font-mono text-neutral-300">
                                  <Truck className="w-4 h-4 text-cyan-400" />
                                  <span>Courier Logistics (Shiprocket Verified)</span>
                                </div>
                                {awbNumber ? (
                                  <div className="flex items-center gap-2 text-[11px] font-mono">
                                    <span className="text-neutral-400">AWB:</span>
                                    <span className="text-cyan-300 font-bold">{awbNumber}</span>
                                    <button
                                      onClick={() => handleCopyAwb(awbNumber)}
                                      className="p-1 text-neutral-400 hover:text-white"
                                      title="Copy AWB Tracking Code"
                                    >
                                      {copiedAwb === awbNumber ? (
                                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                  </div>
                                ) : (
                                  <div className="text-xs font-mono text-neutral-500">
                                    {courierName}
                                  </div>
                                )}
                              </div>

                              {/* Progress Stepper */}
                              <div className="grid grid-cols-5 gap-2 text-center">
                                {steps.map((step, sIdx) => (
                                  <div key={sIdx} className="space-y-1.5">
                                    <div className={`h-1.5 rounded-full ${
                                      step.completed ? 'bg-gradient-to-r from-amber-400 to-amber-500' : 'bg-white/10'
                                    }`} />
                                    <p className={`text-[10px] font-mono leading-tight ${
                                      step.completed ? 'text-amber-300 font-bold' : 'text-neutral-500'
                                    }`}>
                                      {step.label}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Itemized List */}
                            <div className="p-5 sm:p-6 space-y-4">
                              <div className="divide-y divide-white/5">
                                {items.map((item, itIdx) => (
                                  <div key={itIdx} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                                    <div className="flex items-center gap-3">
                                      <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 overflow-hidden relative flex-shrink-0">
                                        {item.image || item.images?.[0] ? (
                                          <Image
                                            src={item.image || item.images?.[0]}
                                            alt={item.name || 'Crystal'}
                                            fill
                                            className="object-cover"
                                          />
                                        ) : (
                                          <div className="w-full h-full flex items-center justify-center text-xs">💎</div>
                                        )}
                                      </div>

                                      <div>
                                        <h4 className="font-serif text-sm font-bold text-white">
                                          {item.name || 'Product name unavailable'}
                                        </h4>
                                        <div className="flex items-center gap-2 text-[11px] font-mono text-neutral-400 mt-0.5">
                                          <span>Qty: {item.quantity || 1}</span>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-3 text-right">
                                      <div className="font-mono">
                                        <span className="text-sm font-bold text-amber-300">
                                          ₹{Number(item.price || item.selling_price || item.sellingPrice || 0).toLocaleString('en-IN')}
                                        </span>
                                      </div>

                                      {status === 'delivered' ? (
                                        item.is_reviewed ? (
                                          <button
                                            disabled
                                            className="flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] font-mono font-bold bg-emerald-950/60 text-emerald-300 border border-emerald-500/30 cursor-default opacity-80"
                                          >
                                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                            <span>Review Submitted</span>
                                          </button>
                                        ) : (
                                          <button
                                            onClick={() => {
                                              setSelectedReviewItem({
                                                id: item.id || item._id,
                                                product_id: item.product_id,
                                                product_name: item.name,
                                                product_image: item.image,
                                                price: item.price || 0,
                                              });
                                              setSelectedReviewOrderId(order.id);
                                              setIsReviewModalOpen(true);
                                            }}
                                            className="flex items-center gap-1.5 px-3 py-1 rounded-xl text-[11px] font-mono font-bold bg-gradient-to-r from-amber-400 to-amber-300 text-black hover:brightness-110 active:scale-95 transition shadow-sm"
                                          >
                                            <Star className="w-3 h-3 fill-black" />
                                            <span>Write Review &amp; Upload Photo</span>
                                          </button>
                                        )
                                      ) : (
                                        <span className="text-[10px] font-mono text-neutral-500">Review available after delivery</span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ============================================================== */}
              {/* TAB 2: PERSONAL DETAILS                                         */}
              {/* ============================================================== */}
              {activeTab === 'profile' && (
                <div className="bg-[#0e0a19] rounded-2xl border border-amber-500/20 p-6 sm:p-8 space-y-6 shadow-2xl">
                  <div className="flex items-center justify-between border-b border-white/10 pb-5">
                    <div>
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                        Personal Details
                      </h2>
                      <p className="text-xs text-neutral-400 font-mono mt-0.5">
                        Manage your account identity and contact number used across checkout.
                      </p>
                    </div>

                    {!isEditingProfile && (
                      <button
                        onClick={() => setIsEditingProfile(true)}
                        className="px-4 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold transition flex items-center gap-1.5"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Profile</span>
                      </button>
                    )}
                  </div>

                  {profileMessage && (
                    <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/30 text-amber-300 text-xs font-mono font-bold">
                      {profileMessage}
                    </div>
                  )}

                  <form onSubmit={handleSaveProfile} className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="space-y-1.5">
                        <label className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider">
                          Full Name
                        </label>
                        <input
                          type="text"
                          disabled={!isEditingProfile}
                          value={profileData.name}
                          onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl bg-[#090712] border border-white/15 text-xs text-white font-mono disabled:opacity-60 focus:outline-none focus:border-amber-400"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider">
                          Email Address
                        </label>
                        <input
                          type="email"
                          disabled
                          value={profileData.email}
                          className="w-full px-4 py-2.5 rounded-xl bg-[#090712] border border-white/15 text-xs text-neutral-400 font-mono opacity-60 cursor-not-allowed"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider">
                          Phone Number (for WhatsApp Dispatch)
                        </label>
                        <input
                          type="tel"
                          disabled={!isEditingProfile}
                          value={profileData.phone}
                          onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                          placeholder="+91 9876543210"
                          className="w-full px-4 py-2.5 rounded-xl bg-[#090712] border border-white/15 text-xs text-white font-mono disabled:opacity-60 focus:outline-none focus:border-amber-400"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider">
                          Zodiac Sign / Moon Rashi
                        </label>
                        <select
                          disabled={!isEditingProfile}
                          value={profileData.zodiac}
                          onChange={(e) => setProfileData({ ...profileData, zodiac: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl bg-[#090712] border border-white/15 text-xs text-white font-mono disabled:opacity-60 focus:outline-none focus:border-amber-400"
                        >
                          {['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'].map((z) => (
                            <option key={z} value={z}>{z}</option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2 space-y-1.5">
                        <label className="text-[11px] font-mono text-neutral-400 uppercase tracking-wider">
                          Primary Spiritual Intention
                        </label>
                        <select
                          disabled={!isEditingProfile}
                          value={profileData.spiritualIntent}
                          onChange={(e) => setProfileData({ ...profileData, spiritualIntent: e.target.value })}
                          className="w-full px-4 py-2.5 rounded-xl bg-[#090712] border border-white/15 text-xs text-white font-mono disabled:opacity-60 focus:outline-none focus:border-amber-400"
                        >
                          <option value="Wealth & Abundance">Wealth &amp; Abundance (Kuber &amp; Lakshmi Attunement)</option>
                          <option value="Protection & Evil Eye">Shielding &amp; Evil Eye Removal (Black Tourmaline &amp; Obsidian)</option>
                          <option value="Healing & Peace">Deep Healing &amp; Stress Relief (Amethyst &amp; Clear Quartz)</option>
                          <option value="Love & Relationships">Love, Compassion &amp; Harmony (Rose Quartz)</option>
                          <option value="Spiritual Intuition & Focus">Third Eye Awakening &amp; Clarity (Lapis Lazuli &amp; Sodalite)</option>
                        </select>
                      </div>
                    </div>

                    {isEditingProfile && (
                      <div className="flex items-center gap-3 justify-end pt-4 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => setIsEditingProfile(false)}
                          className="px-5 py-2.5 rounded-xl bg-white/5 text-xs font-mono text-neutral-400 hover:text-white transition"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={savingProfile}
                          className="btn-pill-primary px-6 py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2"
                        >
                          <Save className="w-4 h-4 text-black" />
                          <span>{savingProfile ? 'Preserving...' : 'Save Sanctuary Profile'}</span>
                        </button>
                      </div>
                    )}

                    {!isEditingProfile && (
                      <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <p className="text-xs font-mono text-neutral-300 font-bold">Session &amp; Security</p>
                          <p className="text-[11px] text-neutral-500 font-mono mt-0.5">
                            Signed in as {user.email}. Disconnecting will preserve your sacred order vault securely.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            logout();
                            router.push('/');
                          }}
                          className="px-5 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/30 border border-red-500/40 text-red-300 text-xs font-mono font-bold transition flex items-center justify-center gap-2"
                        >
                          <LogOut className="w-4 h-4 text-red-400" />
                          <span>Sign Out of Sanctuary</span>
                        </button>
                      </div>
                    )}
                  </form>
                </div>
              )}

              {/* ============================================================== */}
              {/* TAB 3: SACRED WISHLIST                                          */}
              {/* ============================================================== */}
              {activeTab === 'wishlist' && (
                <div className="bg-[#0e0a19] rounded-2xl border border-amber-500/20 p-6 sm:p-8 space-y-6 shadow-2xl">
                  <div className="border-b border-white/10 pb-5">
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                      Sacred Wishlist
                    </h2>
                    <p className="text-xs text-neutral-400 font-mono mt-0.5">
                      Specimens saved for future consecration and personal meditation.
                    </p>
                  </div>

                  {wishlist.length === 0 ? (
                    <div className="py-16 text-center space-y-4">
                      <Heart className="w-12 h-12 text-neutral-600 mx-auto" />
                      <div className="space-y-1">
                        <p className="font-serif text-lg font-bold text-white">Your Wishlist is Empty</p>
                        <p className="text-xs font-mono text-neutral-400 max-w-sm mx-auto">
                          Tap the heart icon on any crystal specimen in our catalog to save it here.
                        </p>
                      </div>
                      <Link
                        href="/shop"
                        className="btn-pill-primary inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xs font-mono font-bold uppercase tracking-wider"
                      >
                        <span>Explore Specimen Vault</span>
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {wishlist.map((item) => (
                        <div
                          key={item.id || item._id}
                          className="p-4 rounded-2xl bg-[#090712] border border-white/10 flex items-center gap-4 group"
                        >
                          <div className="w-20 h-20 rounded-xl bg-white/5 border border-white/10 relative overflow-hidden flex-shrink-0">
                            {(item.images?.[0] || item.hero_image) ? (
                              <Image
                                src={item.images?.[0] || item.hero_image}
                                alt={item.name}
                                fill
                                className="object-cover group-hover:scale-105 transition duration-300"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-sm">💎</div>
                            )}
                          </div>

                          <div className="flex-1 min-w-0 space-y-1">
                            <h4 className="font-serif text-sm font-bold text-white truncate">
                              {item.name}
                            </h4>
                            <p className="text-[11px] text-amber-300 font-mono font-bold">
                              ₹{Number(item.price || item.selling_price || 0).toLocaleString('en-IN')}
                            </p>
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                onClick={() => handleMoveToCart(item)}
                                className="px-3 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-300 text-[10px] font-mono font-bold transition flex items-center gap-1"
                              >
                                <ShoppingBag className="w-3 h-3" />
                                <span>Move to Cart</span>
                              </button>
                              <button
                                onClick={() => handleRemoveFromWishlist(item.id || item._id)}
                                className="px-2 py-1 rounded-lg text-neutral-400 hover:text-red-400 text-[10px] font-mono transition"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ============================================================== */}
              {/* TAB 4: SAVED SANCTUARIES (ADDRESSES)                            */}
              {/* ============================================================== */}
              {activeTab === 'addresses' && (
                <div className="bg-[#0e0a19] rounded-2xl border border-amber-500/20 p-6 sm:p-8 space-y-6 shadow-2xl">
                  <div className="flex items-center justify-between border-b border-white/10 pb-5">
                    <div>
                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                        Saved Sanctuaries &amp; Addresses
                      </h2>
                      <p className="text-xs text-neutral-400 font-mono mt-0.5">
                        Manage delivery addresses for seamless checkout and insured courier dispatch.
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        setEditingAddressIndex(null);
                        setAddressForm({
                          label: 'Home',
                          name: user.name || '',
                          phone: user.phone || '',
                          address: '',
                          addressLine2: '',
                          city: '',
                          state: '',
                          pincode: '',
                          isDefault: addresses.length === 0,
                        });
                        setShowAddressModal(true);
                      }}
                      className="px-4 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold transition flex items-center gap-1.5"
                    >
                      <span>+ Add New Address</span>
                    </button>
                  </div>

                  {addresses.length === 0 ? (
                    <div className="py-12 text-center text-neutral-400 font-mono text-xs space-y-2">
                      <MapPin className="w-8 h-8 text-neutral-600 mx-auto" />
                      <p>No saved addresses yet. Add your address for faster 1-click checkout.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {addresses.map((addr, idx) => (
                        <div
                          key={addr.id || idx}
                          className="p-5 rounded-2xl bg-[#090712] border border-white/10 space-y-2 relative"
                        >
                          {addr.is_default && (
                            <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[9px] font-mono font-bold uppercase">
                              Default Address
                            </span>
                          )}
                          <h4 className="font-serif text-sm font-bold text-white">{addr.label || 'Delivery Address'}</h4>
                          <p className="text-xs font-mono text-neutral-300 font-bold">{addr.full_name} • {addr.phone}</p>
                          <p className="text-xs font-mono text-neutral-400 leading-relaxed">
                            {addr.address_line_1}{addr.address_line_2 ? `, ${addr.address_line_2}` : ''}, {addr.city}, {addr.state} — {addr.pincode}
                          </p>
                          <div className="flex flex-wrap gap-2 pt-2">
                            <button type="button" onClick={() => { setEditingAddressIndex(idx); setAddressForm({ label: addr.label, name: addr.full_name, phone: addr.phone, address: addr.address_line_1, addressLine2: addr.address_line_2 || '', city: addr.city, state: addr.state, pincode: addr.pincode, isDefault: addr.is_default }); setShowAddressModal(true); }} className="px-3 py-1.5 rounded-lg border border-white/15 text-xs">Edit</button>
                            {!addr.is_default && <button type="button" onClick={() => handleSetDefaultAddress(addr.id)} className="px-3 py-1.5 rounded-lg border border-amber-500/30 text-amber-300 text-xs">Set as Default</button>}
                            <button type="button" onClick={() => handleRemoveAddress(addr.id)} className="px-3 py-1.5 rounded-lg border border-red-500/30 text-red-300 text-xs">Remove</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add / Edit Address Modal */}
                  {showAddressModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                      <div className="bg-[#0e0a19] border border-amber-500/30 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-5 shadow-2xl">
                        <h3 className="font-serif text-xl font-bold text-white">
                          {editingAddressIndex !== null ? 'Edit Delivery Address' : 'Add Delivery Address'}
                        </h3>
                        <form onSubmit={handleSaveAddress} className="space-y-4">
                          <input
                            type="text"
                            placeholder="Address Label (e.g. Home, Office)"
                            value={addressForm.label}
                            onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                            required
                            className="w-full px-4 py-2.5 rounded-xl bg-[#090712] border border-white/15 text-xs text-white font-mono focus:border-amber-400"
                          />
                          <div className="grid grid-cols-2 gap-3">
                            <input
                              type="text"
                              placeholder="Recipient Full Name"
                              value={addressForm.name}
                              onChange={(e) => setAddressForm({ ...addressForm, name: e.target.value })}
                              required
                              className="px-4 py-2.5 rounded-xl bg-[#090712] border border-white/15 text-xs text-white font-mono focus:border-amber-400"
                            />
                            <input
                              type="tel"
                              placeholder="10-Digit Mobile Number"
                              value={addressForm.phone}
                              onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                              required
                              className="px-4 py-2.5 rounded-xl bg-[#090712] border border-white/15 text-xs text-white font-mono focus:border-amber-400"
                            />
                          </div>
                          <input
                            type="text"
                            placeholder="Address Line 1 (House / Flat / Street)"
                            value={addressForm.address}
                            onChange={(e) => setAddressForm({ ...addressForm, address: e.target.value })}
                            required
                            className="w-full px-4 py-2.5 rounded-xl bg-[#090712] border border-white/15 text-xs text-white font-mono focus:border-amber-400"
                          />
                          <input
                            type="text"
                            placeholder="Address Line 2 (Area / Landmark - Optional)"
                            value={addressForm.addressLine2 || ''}
                            onChange={(e) => setAddressForm({ ...addressForm, addressLine2: e.target.value })}
                            className="w-full px-4 py-2.5 rounded-xl bg-[#090712] border border-white/15 text-xs text-white font-mono focus:border-amber-400"
                          />
                          <div className="grid grid-cols-3 gap-3">
                            <input
                              type="text"
                              placeholder="City"
                              value={addressForm.city}
                              onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                              required
                              className="px-3 py-2.5 rounded-xl bg-[#090712] border border-white/15 text-xs text-white font-mono focus:border-amber-400"
                            />
                            <input
                              type="text"
                              placeholder="State"
                              value={addressForm.state}
                              onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                              required
                              className="px-3 py-2.5 rounded-xl bg-[#090712] border border-white/15 text-xs text-white font-mono focus:border-amber-400"
                            />
                            <input
                              type="text"
                              placeholder="PIN Code"
                              value={addressForm.pincode}
                              onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })}
                              required
                              maxLength={6}
                              className="px-3 py-2.5 rounded-xl bg-[#090712] border border-white/15 text-xs text-white font-mono focus:border-amber-400"
                            />
                          </div>
                          <label className="flex items-center gap-2 text-xs text-neutral-300 font-mono cursor-pointer">
                            <input
                              type="checkbox"
                              checked={!!addressForm.isDefault}
                              onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                              className="accent-amber-400 rounded"
                            />
                            <span>Set as default delivery address</span>
                          </label>

                          <div className="flex items-center justify-end gap-3 pt-3">
                            <button
                              type="button"
                              onClick={() => setShowAddressModal(false)}
                              className="px-4 py-2 rounded-xl bg-white/5 text-xs font-mono text-neutral-400"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="btn-pill-primary px-6 py-2 rounded-xl text-xs font-mono font-bold uppercase tracking-wider"
                            >
                              Save Address
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ============================================================== */}
              {/* TAB 5: NOTIFICATIONS & VEDIC PREFERENCES                        */}
              {/* ============================================================== */}
              {activeTab === 'notifications' && (
                <div className="bg-[#0e0a19] rounded-2xl border border-amber-500/20 p-6 sm:p-8 space-y-6 shadow-2xl">
                  <div className="border-b border-white/10 pb-5">
                    <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                      Sacred Notifications &amp; Alerts
                    </h2>
                    <p className="text-xs text-neutral-400 font-mono mt-0.5">
                      Configure instant WhatsApp dispatch notifications and Vedic astrology newsletters.
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 rounded-2xl bg-[#090712] border border-white/10">
                      <div>
                        <h4 className="font-serif text-sm font-bold text-white">WhatsApp Shipment &amp; Live AWB Tracking</h4>
                        <p className="text-xs font-mono text-neutral-400">
                          Receive real-time courier updates on WhatsApp when your consecrated crystal is dispatched.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifications.whatsappShipment}
                        onChange={(e) => setNotifications({ ...notifications, whatsappShipment: e.target.checked })}
                        className="w-5 h-5 accent-amber-500 cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 rounded-2xl bg-[#090712] border border-white/10">
                      <div>
                        <h4 className="font-serif text-sm font-bold text-white">Email Tax Invoices &amp; Authenticity Certificates</h4>
                        <p className="text-xs font-mono text-neutral-400">
                          Automatic PDF delivery of official gemological certificates upon order fulfillment.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifications.emailInvoice}
                        onChange={(e) => setNotifications({ ...notifications, emailInvoice: e.target.checked })}
                        className="w-5 h-5 accent-amber-500 cursor-pointer"
                      />
                    </div>

                    <div className="flex items-center justify-between p-4 rounded-2xl bg-[#090712] border border-white/10">
                      <div>
                        <h4 className="font-serif text-sm font-bold text-white">Astrological Transit &amp; Gem Recommendations</h4>
                        <p className="text-xs font-mono text-neutral-400">
                          Weekly celestial energy insights curated by Founder Soumyaa Naveen for your Moon Rashi.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={notifications.emailAstrology}
                        onChange={(e) => setNotifications({ ...notifications, emailAstrology: e.target.checked })}
                        className="w-5 h-5 accent-amber-500 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Official Luxury Tax Invoice Modal */}
      {selectedInvoiceOrder && (
        <LuxuryInvoiceModal
          order={selectedInvoiceOrder}
          isOpen={isInvoiceOpen}
          onClose={() => {
            setIsInvoiceOpen(false);
            setSelectedInvoiceOrder(null);
          }}
        />
      )}

      {/* Verified Product Review Modal */}
      <ProductReviewModal
        isOpen={isReviewModalOpen}
        onClose={() => {
          setIsReviewModalOpen(false);
          setSelectedReviewItem(null);
          setSelectedReviewOrderId(null);
        }}
        productItem={selectedReviewItem}
        orderId={selectedReviewOrderId}
        userId={user?.id || user?._id}
        onReviewSuccess={(orderItemId, reviewData) => {
          setOrders((prev) =>
            prev.map((ord) => {
              if ((ord.id === selectedReviewOrderId) || (ord._id === selectedReviewOrderId)) {
                return {
                  ...ord,
                  items: (ord.items || []).map((it) =>
                    (it.id === orderItemId || it._id === orderItemId || `${ord._id || ord.id}`.includes(orderItemId))
                      ? { ...it, is_reviewed: true }
                      : it
                  ),
                };
              }
              return ord;
            })
          );
        }}
      />
    </div>
  );
}
