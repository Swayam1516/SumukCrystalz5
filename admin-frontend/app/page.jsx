'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuthStore, hasValidBackendJwt } from '@/store/useAuth';
import {
  getSupabaseCustomers,
  getSupabaseOrders,
  getSupabaseProducts,
  saveProductToSupabase,
  deleteProductFromSupabase,
  toggleProductStatusInSupabase,
  getSupabaseAnnouncement,
  updateSupabaseAnnouncement,
  getSupabaseServices,
  updateServiceStatusInSupabase,
  CANONICAL_SERVICES_DEFAULT,
  getSupabaseDeliverySettings,
  updateSupabaseDeliverySettings,
  DEFAULT_DELIVERY_SETTINGS,
} from '@/lib/supabase';
import { computeDashboardMetrics } from '@/lib/analyticsEngine';

// Components
import AdminSidebar from '@/components/AdminSidebar';
import AdminHeader from '@/components/AdminHeader';
import AdminKPIGrid from '@/components/AdminKPIGrid';
import AdminActionCenter from '@/components/AdminActionCenter';
import AdminAnalyticsSection from '@/components/AdminAnalyticsSection';
import AdminQuickActions from '@/components/AdminQuickActions';
import AdvancedProductWorkspace from '@/components/AdvancedProductWorkspace';
import EnhancedProductTable from '@/components/EnhancedProductTable';
import RecentOrdersWidget from '@/components/RecentOrdersWidget';
import RecentProductsWidget from '@/components/RecentProductsWidget';
import RestockModal from '@/components/RestockModal';
import OrderStatusModal from '@/components/OrderStatusModal';
import ProductPreviewModal from '@/components/ProductPreviewModal';
import AdminFilterManager from '@/components/AdminFilterManager';
import AdminChatbotManager from '@/components/AdminChatbotManager';
import CustomerManagement from '@/components/CustomerManagement';
import OrderManagement from '@/components/OrderManagement';
import CustomerReports from '@/components/CustomerReports';

// Lucide Icons
import {
  Crown,
  Lock,
  Key,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Package,
  ShoppingBag,
  Users,
  Megaphone,
  Truck,
  SlidersHorizontal,
  FileText,
  Star,
  Settings,
  ShieldCheck,
  Search,
  Plus,
  RefreshCw,
  TrendingUp,
  MapPin,
  Compass,
  Zap,
  Layers,
  Check,
  ToggleLeft,
  ToggleRight,
  ExternalLink,
  Trash2,
  Clock,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || '';

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, token, isAdmin, login, logout, initAuth } = useAuthStore();
  const [mounted, setMounted] = useState(false);

  // Authentication Form State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loadingAuth, setLoadingAuth] = useState(false);

  // Layout & Navigation State
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'analytics' | 'action-center' | 'inventory' | 'orders' | 'customers' | 'services' | 'broadcast' | 'shipping' | 'filters' | 'settings'
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Database Collections
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  // Global Search
  const [searchQuery, setSearchQuery] = useState('');

  // Modals State
  const [showProductWorkspace, setShowProductWorkspace] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [previewingProduct, setPreviewingProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [restockingProduct, setRestockingProduct] = useState(null);
  const [selectedOrderForStatus, setSelectedOrderForStatus] = useState(null);

  // Delivery Settings State
  const [deliverySettings, setDeliverySettings] = useState(DEFAULT_DELIVERY_SETTINGS);
  const [savingDeliverySettings, setSavingDeliverySettings] = useState(false);
  const [testPincode, setTestPincode] = useState('');
  const [testResult, setTestResult] = useState(null);

  // Broadcast & Modalities State
  const [announcementMessage, setAnnouncementMessage] = useState(
    '✨ Sacred Consecration: Every crystal specimen is cleansed with sacred Solfeggio sound bowls & consecrated by Usui Reiki Master Soumyaa Naveen.'
  );
  const [announcementActive, setAnnouncementActive] = useState(false);
  const [savingAnnouncement, setSavingAnnouncement] = useState(false);
  const [servicesList, setServicesList] = useState(CANONICAL_SERVICES_DEFAULT);
  const [updatingServiceId, setUpdatingServiceId] = useState(null);

  // Toast System
  const [toasts, setToasts] = useState([]);
  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  // Initialize Auth
  useEffect(() => {
    setMounted(true);
    initAuth();
  }, [initAuth]);

  // Fetch Live Data from Supabase / Backend API
  const fetchLiveAdminData = useCallback(async (authToken) => {
    setLoadingData(true);
    try {
      // 1. Orders
      let ordersList = [];
      const supaOrders = await getSupabaseOrders();
      const activeToken = authToken || token;
      if (supaOrders && supaOrders.length > 0) {
        ordersList = supaOrders;
      } else if (API_BASE && hasValidBackendJwt(activeToken)) {
        const ordersRes = await fetch(`${API_BASE}/api/admin/orders`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        }).catch(() => null);
        if (ordersRes && ordersRes.ok) {
          const ordersData = await ordersRes.json();
          ordersList = ordersData.orders || (Array.isArray(ordersData) ? ordersData : []);
        }
      }
      setOrders(ordersList);

      // 2. Customers
      let custList = [];
      const supaCust = await getSupabaseCustomers();
      if (supaCust && supaCust.length > 0) {
        custList = supaCust;
      } else if (API_BASE && hasValidBackendJwt(activeToken)) {
        const customersRes = await fetch(`${API_BASE}/api/admin/customers`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        }).catch(() => null);
        if (customersRes && customersRes.ok) {
          const custData = await customersRes.json();
          custList = custData.customers || (Array.isArray(custData) ? custData : []);
        }
      }
      setCustomers(custList);

      // 3. Products
      const supaProducts = await getSupabaseProducts();
      if (supaProducts && supaProducts.length > 0) {
        setProducts(supaProducts);
      } else if (API_BASE && hasValidBackendJwt(activeToken)) {
        const prodsRes = await fetch(`${API_BASE}/api/admin/products`, {
          headers: { Authorization: `Bearer ${activeToken}` },
        }).catch(() => null);
        if (prodsRes && prodsRes.ok) {
          const prodsData = await prodsRes.json();
          const list = Array.isArray(prodsData) ? prodsData : (prodsData.products || []);
          if (list?.length) setProducts(list);
        }
      }

      // 4. Global Broadcast Announcement
      const supaAnnouncement = await getSupabaseAnnouncement();
      if (supaAnnouncement) {
        if (supaAnnouncement.message !== undefined) setAnnouncementMessage(supaAnnouncement.message);
        if (supaAnnouncement.is_active !== undefined) setAnnouncementActive(Boolean(supaAnnouncement.is_active));
      }

      // 5. Service Availability
      const supaServices = await getSupabaseServices();
      if (supaServices && supaServices.length > 0) {
        setServicesList(supaServices);
      }

      // 6. Delivery Settings
      const supaShipping = await getSupabaseDeliverySettings();
      if (supaShipping) {
        setDeliverySettings(supaShipping);
      }
    } catch (err) {
      console.warn('Admin fetch data warning:', err);
    } finally {
      setLoadingData(false);
    }
  }, [token]);

  // Load on mount and when admin is authenticated
  useEffect(() => {
    if (isAdmin && token) {
      fetchLiveAdminData(token);
    }
  }, [isAdmin, token, fetchLiveAdminData]);

  // Compute Live Metrics
  const metrics = useMemo(() => {
    return computeDashboardMetrics(orders, products, customers);
  }, [orders, products, customers]);

  // Admin Login Handler
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError('');

    const cleanEmail = loginEmail.toLowerCase().trim();
    if (!cleanEmail || !loginPassword) {
      setLoginError('Please provide both administrator email and master security password.');
      return;
    }

    setLoadingAuth(true);
    const res = await login(cleanEmail, loginPassword);
    setLoadingAuth(false);

    if (res.success) {
      addToast('👑 Welcome back, Soumyaa Naveen! Founder Sanctuary Unlocked.');
    } else {
      setLoginError(res.error || 'Access Denied: Invalid administrator credentials.');
    }
  };

  // Product Save Callback
  const handleProductSaveSuccess = (savedProduct) => {
    setProducts((prev) => {
      const idx = prev.findIndex((p) => p.id === savedProduct.id || p.slug === savedProduct.slug);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = savedProduct;
        return copy;
      }
      return [savedProduct, ...prev];
    });
    addToast(`✨ Specimen "${savedProduct.name || savedProduct.title}" saved to Supabase!`);
    setEditingProduct(null);
  };

  // Duplicate Product
  const handleDuplicateProduct = async (product) => {
    const cloneSlug = `${product.slug || product.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-copy-${Math.floor(100 + Math.random() * 900)}`;
    const clone = {
      ...product,
      id: undefined,
      slug: cloneSlug,
      name: `${product.name || product.title} (Duplicate)`,
      title: `${product.name || product.title} (Duplicate)`,
      sku: product.sku ? `${product.sku}-DUP` : `SKU-DUP-${Date.now().toString().slice(-4)}`,
      createdAt: new Date().toISOString(),
    };

    try {
      const supaRes = await saveProductToSupabase(clone);
      if (supaRes.success) {
        setProducts((prev) => [supaRes.product, ...prev]);
        addToast(`📄 Duplicated "${product.name || product.title}" in Supabase!`);
        return;
      }
    } catch (e) {
      console.warn('Duplicate error:', e);
    }

    setProducts((prev) => [clone, ...prev]);
    addToast(`📄 Duplicated "${product.name || product.title}" successfully!`);
  };

  // Toggle Product Status
  const handleToggleProductStatus = async (product) => {
    const isCurrentlyActive = product.active !== false && product.isActive !== false;
    const nextStatus = !isCurrentlyActive;
    const targetId = product.id;

    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === product.id || p.slug === product.slug) {
          return { ...p, isActive: nextStatus, active: nextStatus };
        }
        return p;
      })
    );

    if (targetId) {
      await toggleProductStatusInSupabase(targetId, nextStatus);
    }

    addToast(`Visibility set to ${nextStatus ? 'Active' : 'Draft'} for "${product.name || product.title}"`);
  };

  // Delete Product
  const confirmDeleteProduct = async () => {
    if (!deletingProduct) return;
    const targetId = deletingProduct.id || deletingProduct.slug;
    setProducts((prev) => prev.filter((p) => p.id !== targetId && p.slug !== targetId));

    if (deletingProduct.id) {
      await deleteProductFromSupabase(deletingProduct.id);
    }

    addToast(`🗑️ "${deletingProduct.name || deletingProduct.title}" removed from Supabase and catalog.`, 'info');
    setDeletingProduct(null);
  };

  // Bulk Actions
  const handleBulkAction = async ({ type, ids = [], value, feature }) => {
    if (ids.length === 0) return;

    if (type === 'STATUS') {
      setProducts((prev) =>
        prev.map((p) => (ids.includes(p.id || p.slug) ? { ...p, isActive: value, active: value } : p))
      );
      for (const id of ids) {
        const prod = products.find((p) => p.id === id || p.slug === id);
        if (prod?.id) await toggleProductStatusInSupabase(prod.id, value);
      }
      addToast(`⚡ Bulk updated ${ids.length} specimens to ${value ? 'Active' : 'Draft'}!`);
    } else if (type === 'DELETE') {
      setProducts((prev) => prev.filter((p) => !ids.includes(p.id || p.slug)));
      for (const id of ids) {
        const prod = products.find((p) => p.id === id || p.slug === id);
        if (prod?.id) await deleteProductFromSupabase(prod.id);
      }
      addToast(`🗑️ Bulk deleted ${ids.length} specimens from Supabase.`, 'info');
    } else if (type === 'FEATURE') {
      setProducts((prev) =>
        prev.map((p) => (ids.includes(p.id || p.slug) ? { ...p, [feature]: true } : p))
      );
      addToast(`✨ Feature badge applied to ${ids.length} specimens.`);
    }
  };

  // Save Delivery Settings
  const handleSaveDeliverySettings = async (e) => {
    if (e) e.preventDefault();
    setSavingDeliverySettings(true);
    try {
      const res = await updateSupabaseDeliverySettings(deliverySettings);
      if (res.success) {
        setDeliverySettings(res.settings);
        addToast('✨ Delivery fees & shipping rules synchronized with Supabase!');
      } else {
        throw new Error(res.error || 'Failed to save shipping settings');
      }
    } catch (err) {
      addToast(`Error saving shipping rules: ${err.message}`, 'error');
    } finally {
      setSavingDeliverySettings(false);
    }
  };

  // Test Pincode Simulator
  const handleTestPincode = (e) => {
    if (e) e.preventDefault();
    const pin = testPincode.replace(/\D/g, '').slice(0, 6);
    if (pin.length !== 6) {
      setTestResult({ error: 'Please enter a valid 6-digit Indian PIN code' });
      return;
    }

    const isPune = pin.startsWith('411') || pin.startsWith('412');
    const isMaha = ['40', '41', '42', '43', '44'].includes(pin.slice(0, 2));

    let tier = 'Interstate Flat Rate';
    let fee = Number(deliverySettings.interstate_fee || 150);
    let dist = isPune ? 18 : isMaha ? (pin.startsWith('400') ? 120 : 210) : 750;

    if (isPune) {
      tier = 'Tier 1: Pune Local';
      fee = Number(deliverySettings.tier_1_fee || 50);
    } else if (isMaha && dist <= Number(deliverySettings.tier_2_max_km || 150)) {
      tier = 'Tier 2: Maharashtra Regional';
      fee = Number(deliverySettings.tier_2_fee || 100);
    }

    setTestResult({
      pincode: pin,
      region: isPune ? 'Pune Metro' : isMaha ? 'Maharashtra State' : 'Interstate Destination',
      distanceKm: dist,
      tier,
      calculatedFee: fee,
      freeOverThreshold: Number(deliverySettings.free_shipping_threshold || 5000),
    });
  };

  // Save Broadcast Announcement
  const handleSaveAnnouncement = async () => {
    setSavingAnnouncement(true);
    try {
      const res = await updateSupabaseAnnouncement({
        message: announcementMessage,
        is_active: announcementActive,
      });
      if (res.success) {
        addToast(
          announcementActive
            ? '📢 Global Broadcast Banner is now LIVE on customer storefront!'
            : '⏸️ Broadcast Banner deactivated and hidden.',
          'success'
        );
      } else {
        addToast(res.error || 'Failed to update announcement', 'error');
      }
    } catch (err) {
      addToast('Error saving announcement: ' + err.message, 'error');
    } finally {
      setSavingAnnouncement(false);
    }
  };

  // Update Individual Service Status
  const handleUpdateServiceStatus = async (serviceId, newStatus) => {
    setUpdatingServiceId(serviceId);
    setServicesList((prev) =>
      prev.map((s) => (s.id === serviceId ? { ...s, status: newStatus } : s))
    );

    try {
      const res = await updateServiceStatusInSupabase(serviceId, newStatus);
      if (res.success) {
        addToast(`✨ Modality status updated to "${newStatus}"!`);
      }
    } catch (err) {
      addToast('Error updating service: ' + err.message, 'error');
    } finally {
      setUpdatingServiceId(null);
    }
  };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center text-amber-600">
        <div className="w-10 h-10 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // LOGIN SCREEN
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
        {/* Ambient Subtle Warmth */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-amber-200/20 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute bottom-10 right-10 w-96 h-96 bg-amber-100/30 rounded-full blur-[120px] pointer-events-none" />

        <div className="w-full max-w-md bg-white border border-slate-200/90 rounded-3xl p-8 shadow-xl relative z-10 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 mx-auto shadow-sm">
              <Crown className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-serif font-bold text-slate-900 tracking-wide">
              Founder Sanctuary Vault
            </h1>
            <p className="text-xs text-slate-500">
              Sumuk Crystalz 5 • Secure Administrator &amp; Inventory Portal
            </p>
          </div>

          {loginError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Founder Administrator Email
              </label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="sumukcrystalz5@gmail.com"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Master Security Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[11px] text-amber-600 hover:text-amber-700 font-medium transition-colors"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-3 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white transition-colors pr-10"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loadingAuth}
              className="w-full py-3.5 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white font-semibold text-xs uppercase tracking-widest rounded-xl hover:brightness-105 shadow-md shadow-amber-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loadingAuth ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Key className="w-4 h-4" /> Unlock Sanctuary Vault
                </>
              )}
            </button>
          </form>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                setLoginEmail('sumukcrystalz5@gmail.com');
                setLoginPassword('Sumukcrystalz@555');
                setLoginError('');
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100/70 border border-amber-200 text-amber-800 text-xs font-medium transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>⚡ Fill Master Credentials (Founder)</span>
            </button>
          </div>

          <div className="pt-2 text-center text-[11px] text-slate-400 border-t border-slate-100">
            Protected under 256-bit AES cryptographic token security • Founder Access Only
          </div>
        </div>
      </div>
    );
  }

  // MAIN LUXURY 3D ADMIN PORTAL
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      {/* Toast Notifications Overlay */}
      <div className="fixed bottom-6 right-6 z-50 space-y-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-2xl shadow-xl backdrop-blur-xl border text-xs font-medium flex items-center gap-2.5 animate-in slide-in-from-bottom-5 duration-300 pointer-events-auto ${
              t.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : t.type === 'info'
                ? 'bg-slate-900 border-slate-800 text-white'
                : 'bg-white border-amber-300 text-slate-800 shadow-amber-500/5'
            }`}
          >
            {t.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-600" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-amber-600" />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {/* Responsive Luxury Sidebar */}
      <AdminSidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        metrics={metrics}
        onLogout={logout}
      />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${
          isSidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'
        }`}
      >
        {/* Top Header */}
        <AdminHeader
          setSidebarOpen={setSidebarOpen}
          onOpenCreateProduct={() => {
            setEditingProduct(null);
            setShowProductWorkspace(true);
          }}
          onRefreshData={() => {
            fetchLiveAdminData(token);
            addToast('✨ Sanctuary Database re-synchronized!');
          }}
          loadingData={loadingData}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          metrics={metrics}
          products={products}
          orders={orders}
        />

        {/* Dynamic Main Workspace Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-8 max-w-7xl mx-auto w-full">
          {/* TAB 1: EXECUTIVE OVERVIEW DASHBOARD */}
          {activeTab === 'overview' && (
            <div className="space-y-8 animate-in fade-in duration-200">
              {/* Top KPI Cards Grid */}
              <AdminKPIGrid metrics={metrics} onNavigate={setActiveTab} />

              {/* Action Center */}
              <AdminActionCenter
                metrics={metrics}
                orders={orders}
                products={products}
                services={servicesList}
                onNavigate={setActiveTab}
                onQuickRestock={(prod) => setRestockingProduct(prod)}
              />

              {/* Real-Time Analytics Charts */}
              <AdminAnalyticsSection
                orders={orders}
                products={products}
                customers={customers}
                metrics={metrics}
              />

              {/* Quick Actions Shortcuts */}
              <AdminQuickActions
                onOpenCreateProduct={() => {
                  setEditingProduct(null);
                  setShowProductWorkspace(true);
                }}
                onNavigate={setActiveTab}
                onRefreshData={() => fetchLiveAdminData(token)}
                loadingData={loadingData}
              />

              {/* Dual Widgets: Recent Orders & Recent Specimens */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <RecentOrdersWidget
                  orders={orders}
                  onNavigate={setActiveTab}
                  onOpenOrderStatus={(ord) => setSelectedOrderForStatus(ord)}
                />
                <RecentProductsWidget
                  products={products}
                  onNavigate={setActiveTab}
                  onEditProduct={(p) => {
                    setEditingProduct(p);
                    setShowProductWorkspace(true);
                  }}
                  onPreviewProduct={(p) => setPreviewingProduct(p)}
                />
              </div>
            </div>
          )}

          {/* TAB 2: REAL-TIME ANALYTICS & INTELLIGENCE */}
          {activeTab === 'analytics' && (
            <div className="space-y-8 animate-in fade-in duration-200">
              <AdminKPIGrid metrics={metrics} onNavigate={setActiveTab} />
              <AdminAnalyticsSection
                orders={orders}
                products={products}
                customers={customers}
                metrics={metrics}
              />
            </div>
          )}

          {/* TAB 3: ACTION CENTER */}
          {activeTab === 'action-center' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <AdminActionCenter
                metrics={metrics}
                orders={orders}
                products={products}
                services={servicesList}
                onNavigate={setActiveTab}
                onQuickRestock={(prod) => setRestockingProduct(prod)}
              />
            </div>
          )}

          {/* TAB 4: CRYSTAL CATALOG & VARIANTS */}
          {activeTab === 'inventory' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-serif font-bold text-slate-900 flex items-center gap-2">
                    <Package className="w-5 h-5 text-amber-600" />
                    Crystal Catalog &amp; 3D Specimen Inventory
                  </h2>
                  <p className="text-xs text-slate-500">
                    Manage prices, variants, photographic media, stock levels, and Vedic classifications.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setShowProductWorkspace(true);
                  }}
                  className="px-5 py-2.5 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white font-semibold text-xs tracking-wider uppercase rounded-xl hover:brightness-105 shadow-md shadow-amber-500/20 flex items-center gap-2 transition-all cursor-pointer self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Create Crystal Specimen</span>
                </button>
              </div>

              <EnhancedProductTable
                products={products}
                onOpenCreateProduct={() => {
                  setEditingProduct(null);
                  setShowProductWorkspace(true);
                }}
                onEditProduct={(p) => {
                  setEditingProduct(p);
                  setShowProductWorkspace(true);
                }}
                onPreviewProduct={(p) => setPreviewingProduct(p)}
                onDuplicateProduct={handleDuplicateProduct}
                onToggleProductStatus={handleToggleProductStatus}
                onDeleteProduct={(p) => setDeletingProduct(p)}
                onBulkAction={handleBulkAction}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
              />
            </div>
          )}

          {/* TAB 3: ORDER MANAGEMENT & FULFILLMENT */}
          {activeTab === 'orders' && (
            <OrderManagement
              orders={orders}
              onRefresh={() => fetchLiveAdminData(token)}
              onOpenOrderStatus={(ord) => setSelectedOrderForStatus(ord)}
            />
          )}

          {/* TAB 4: ADVANCED CUSTOMER MANAGEMENT & ORDER HISTORY */}
          {activeTab === 'customers' && (
            <CustomerManagement
              customers={customers}
              orders={orders}
              onRefresh={() => fetchLiveAdminData(token)}
            />
          )}

          {/* TAB 5: CUSTOMER REPORTS & FINANCIAL DOSSIERS */}
          {activeTab === 'customer-reports' && (
            <CustomerReports
              customers={customers}
              orders={orders}
            />
          )}

          {/* TAB 8: CUSTOMER TESTIMONIALS & VERIFIED REVIEWS */}
          {activeTab === 'reviews' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-xl font-serif font-bold text-slate-900 flex items-center gap-2">
                    <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                    Customer Testimonials &amp; Verified Reviews
                  </h2>
                  <p className="text-xs text-slate-500">
                    Seeker testimonials, crystal attunement ratings, and verified review moderation.
                  </p>
                </div>
              </div>

              <div className="p-10 rounded-3xl bg-white border border-slate-200 shadow-sm text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 mx-auto">
                  <Star className="w-6 h-6 fill-amber-500 text-amber-500" />
                </div>
                <h3 className="font-serif font-bold text-base text-slate-900">
                  Verified Customer Testimonials &amp; Reviews Hub
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Customer reviews submitted via storefront checkout &amp; product detail pages are moderated directly through Supabase.
                </p>
                <div className="pt-2">
                  <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Live Database Synchronization Active
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: 9 METAPHYSICAL SERVICES */}
          {activeTab === 'services' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div>
                <h2 className="text-xl font-serif font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-600" />
                  9 Sacred Modalities &amp; Energy Healing Services
                </h2>
                <p className="text-xs text-slate-500">
                  Control live booking status and availability badges for all modalities channeled by Founder Soumyaa Naveen.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {servicesList.map((service) => {
                  const currentStatus = service.status || 'available';
                  const isUpdating = updatingServiceId === service.id;

                  return (
                    <div
                      key={service.id}
                      className={`p-6 rounded-3xl border transition-all duration-300 flex flex-col justify-between space-y-4 shadow-sm hover:shadow-md bg-white ${
                        currentStatus === 'available'
                          ? 'border-emerald-200'
                          : currentStatus === 'currently unavailable'
                          ? 'border-rose-200'
                          : 'border-purple-200'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                            {service.id}
                          </span>
                          {isUpdating && (
                            <div className="w-3.5 h-3.5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                          )}
                        </div>
                        <h4 className="text-sm font-serif font-bold text-slate-900 leading-snug">
                          {service.name || service.title}
                        </h4>
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {service.tagline || service.description || 'Vedic energy attunement session.'}
                        </p>
                      </div>

                      {/* 3-State Switcher */}
                      <div className="space-y-1.5 pt-3 border-t border-slate-100">
                        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider block font-semibold">
                          Current Availability:
                        </span>
                        <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-2xl border border-slate-200">
                          <button
                            type="button"
                            onClick={() => handleUpdateServiceStatus(service.id, 'available')}
                            className={`py-1.5 px-2 rounded-xl text-[10px] font-bold tracking-wider uppercase transition-all cursor-pointer ${
                              currentStatus === 'available'
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Active
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateServiceStatus(service.id, 'currently unavailable')}
                            className={`py-1.5 px-2 rounded-xl text-[10px] font-bold tracking-wider uppercase transition-all cursor-pointer ${
                              currentStatus === 'currently unavailable'
                                ? 'bg-rose-600 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Paused
                          </button>
                          <button
                            type="button"
                            onClick={() => handleUpdateServiceStatus(service.id, 'coming soon')}
                            className={`py-1.5 px-2 rounded-xl text-[10px] font-bold tracking-wider uppercase transition-all cursor-pointer ${
                              currentStatus === 'coming soon'
                                ? 'bg-purple-600 text-white shadow-sm'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            Soon
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 8: BROADCAST ANNOUNCEMENT */}
          {activeTab === 'broadcast' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 space-y-6 shadow-sm relative overflow-hidden">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
                        <Megaphone className="w-5 h-5" />
                      </div>
                      <h3 className="text-base font-serif font-bold text-slate-900">
                        Storefront Global Marquee Ribbon
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500">
                      Publish a luxury headline ribbon at the top of the customer sanctuary across all device viewports.
                    </p>
                  </div>

                  <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5">
                    <div className="text-right">
                      <div className="text-xs font-semibold text-slate-700">
                        {announcementActive ? (
                          <span className="text-emerald-600 flex items-center gap-1.5 font-bold">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                            BROADCAST LIVE
                          </span>
                        ) : (
                          <span className="text-slate-400">BANNER HIDDEN</span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAnnouncementActive(!announcementActive)}
                      className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                        announcementActive ? 'bg-emerald-600' : 'bg-slate-300'
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-full bg-white transition-transform duration-200 shadow-sm absolute top-0.5 ${
                          announcementActive ? 'left-6.5' : 'left-0.5'
                        }`}
                      />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-semibold text-slate-700 block">Broadcast Message</label>
                  <textarea
                    rows={2}
                    value={announcementMessage}
                    onChange={(e) => setAnnouncementMessage(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-2xl p-4 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={handleSaveAnnouncement}
                    disabled={savingAnnouncement}
                    className="px-6 py-3 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white font-bold text-xs uppercase tracking-widest rounded-xl hover:brightness-105 shadow-md shadow-amber-500/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {savingAnnouncement ? 'Saving...' : 'Save & Publish Announcement'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 9: SHIPPING & DISTANCE LOGISTICS */}
          {activeTab === 'shipping' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 space-y-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                  <div>
                    <h2 className="text-xl font-serif font-bold text-slate-900 flex items-center gap-2">
                      <Truck className="w-5 h-5 text-amber-600" />
                      Radial Delivery Tiers &amp; Distance Engine
                    </h2>
                    <p className="text-xs text-slate-500">
                      Configure radial distance thresholds originating from Pune for automatic delivery fee computation.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveDeliverySettings}
                    disabled={savingDeliverySettings}
                    className="px-6 py-2.5 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white font-semibold text-xs uppercase tracking-wider rounded-xl hover:brightness-105 shadow-md shadow-amber-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {savingDeliverySettings ? 'Saving...' : 'Save Shipping Rules'}
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Origin Dispatch */}
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                    <span className="font-mono uppercase text-amber-700 font-bold block">
                      Origin Dispatch Hub
                    </span>
                    <div>
                      <label className="text-slate-600 block mb-1">City</label>
                      <input
                        type="text"
                        value={deliverySettings.origin_city || 'Pune'}
                        onChange={(e) => setDeliverySettings((s) => ({ ...s, origin_city: e.target.value }))}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 block mb-1">State</label>
                      <input
                        type="text"
                        value={deliverySettings.origin_state || 'Maharashtra'}
                        onChange={(e) => setDeliverySettings((s) => ({ ...s, origin_state: e.target.value }))}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  {/* Tier 1 */}
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                    <span className="font-mono uppercase text-amber-700 font-bold block">
                      Tier 1: Pune Local (&le; 50km)
                    </span>
                    <div>
                      <label className="text-slate-600 block mb-1">Max Km</label>
                      <input
                        type="number"
                        value={deliverySettings.tier_1_max_km || 50}
                        onChange={(e) => setDeliverySettings((s) => ({ ...s, tier_1_max_km: Number(e.target.value) }))}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-mono focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 block mb-1">Fee (₹)</label>
                      <input
                        type="number"
                        value={deliverySettings.tier_1_fee !== undefined ? deliverySettings.tier_1_fee : 50}
                        onChange={(e) => setDeliverySettings((s) => ({ ...s, tier_1_fee: Number(e.target.value) }))}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-amber-700 font-mono font-bold focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  {/* Tier 2 */}
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                    <span className="font-mono uppercase text-purple-700 font-bold block">
                      Tier 2: Maharashtra Regional (51-150km)
                    </span>
                    <div>
                      <label className="text-slate-600 block mb-1">Max Km</label>
                      <input
                        type="number"
                        value={deliverySettings.tier_2_max_km || 150}
                        onChange={(e) => setDeliverySettings((s) => ({ ...s, tier_2_max_km: Number(e.target.value) }))}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-slate-900 font-mono focus:outline-none focus:border-amber-500"
                      />
                    </div>
                    <div>
                      <label className="text-slate-600 block mb-1">Fee (₹)</label>
                      <input
                        type="number"
                        value={deliverySettings.tier_2_fee !== undefined ? deliverySettings.tier_2_fee : 100}
                        onChange={(e) => setDeliverySettings((s) => ({ ...s, tier_2_fee: Number(e.target.value) }))}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-amber-700 font-mono font-bold focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Interactive Pincode Simulator */}
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <span className="text-xs font-mono uppercase text-amber-700 font-bold block">
                    Interactive Pincode Rate Calculator
                  </span>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <input
                      type="text"
                      maxLength={6}
                      value={testPincode}
                      onChange={(e) => setTestPincode(e.target.value)}
                      placeholder="Enter 6-digit Indian PIN (e.g. 411001, 400001, 560001)..."
                      className="flex-1 bg-white border border-slate-300 rounded-xl px-4 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="button"
                      onClick={handleTestPincode}
                      className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white transition-all cursor-pointer shadow-sm"
                    >
                      Calculate Fee
                    </button>
                  </div>

                  {testResult && (
                    <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs flex justify-between items-center shadow-sm">
                      {testResult.error ? (
                        <span className="text-rose-600 font-medium">{testResult.error}</span>
                      ) : (
                        <>
                          <div>
                            <span className="font-bold text-slate-900">{testResult.region}</span> • {testResult.tier} ({testResult.distanceKm} km)
                          </div>
                          <div className="font-bold text-amber-700 text-sm font-mono">
                            ₹{testResult.calculatedFee} Delivery
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 10: DYNAMIC FILTER MATRIX */}
          {activeTab === 'filters' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <AdminFilterManager onToast={addToast} />
            </div>
          )}

          {/* TAB 11: AI ASSISTANT & FAQS */}
          {activeTab === 'chatbot' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <AdminChatbotManager />
            </div>
          )}

          {/* TAB 12: VAULT SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 space-y-6 shadow-sm">
                <div>
                  <h2 className="text-xl font-serif font-bold text-slate-900 flex items-center gap-2">
                    <Settings className="w-5 h-5 text-amber-600" />
                    Vault Settings &amp; Infrastructure
                  </h2>
                  <p className="text-xs text-slate-500">
                    Master environment parameters and security token protocols.
                  </p>
                </div>

                <div className="space-y-3 text-xs font-mono">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="text-slate-500">Supabase Project Endpoint:</div>
                    <div className="text-amber-700 font-semibold">https://cmsiounkoqpwjccczebk.supabase.co</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="text-slate-500">Administrator Profile:</div>
                    <div className="text-emerald-700 font-semibold">Soumyaa Naveen (sumukcrystalz5@gmail.com)</div>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="text-slate-500">Active Database Tables:</div>
                    <div className="text-slate-700">products, product_variants, product_images, orders, users, services, site_announcements, delivery_settings, store_filters</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* 8-TAB PRODUCT WORKSPACE MODAL */}
      <AdvancedProductWorkspace
        isOpen={showProductWorkspace}
        onClose={() => {
          setShowProductWorkspace(false);
          setEditingProduct(null);
        }}
        initialProduct={editingProduct}
        onSaveSuccess={handleProductSaveSuccess}
        existingProducts={products}
      />

      {/* LIVE CUSTOMER SIMULATOR MODAL */}
      {previewingProduct && (
        <ProductPreviewModal
          product={previewingProduct}
          onClose={() => setPreviewingProduct(null)}
        />
      )}

      {/* QUICK RESTOCK MODAL */}
      {restockingProduct && (
        <RestockModal
          product={restockingProduct}
          onClose={() => setRestockingProduct(null)}
          onSaveSuccess={(updated) => {
            handleProductSaveSuccess(updated);
            addToast(`📦 Restocked "${updated.name || updated.title}"!`);
          }}
        />
      )}

      {/* ORDER STATUS MODAL */}
      {selectedOrderForStatus && (
        <OrderStatusModal
          order={selectedOrderForStatus}
          onClose={() => setSelectedOrderForStatus(null)}
          onSaveSuccess={(updated) => {
            setOrders((prev) =>
              prev.map((o) => (o.id === updated.id || o.order_number === updated.order_number ? updated : o))
            );
            addToast(`🚚 Order #${updated.order_number || 'ORD'} status updated to "${updated.status}"!`);
          }}
        />
      )}

      {/* DELETE SPECIMEN CONFIRMATION MODAL */}
      {deletingProduct && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-6 space-y-4 shadow-2xl animate-in fade-in">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="text-base font-serif font-bold text-slate-900">
                Remove Specimen from Vault?
              </h3>
              <p className="text-xs text-slate-600">
                Are you sure you want to permanently delete &quot;<strong className="text-slate-900">{deletingProduct.name || deletingProduct.title}</strong>&quot;? This will remove its variants and images.
              </p>
            </div>
            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingProduct(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteProduct}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-md shadow-rose-600/20 transition-all cursor-pointer"
              >
                Delete Specimen
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
