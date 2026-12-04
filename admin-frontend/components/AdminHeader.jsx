'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Menu,
  Search,
  Plus,
  RefreshCw,
  Bell,
  Sparkles,
  ShoppingBag,
  Package,
  ExternalLink,
  X,
  AlertCircle,
  Sun,
  Moon,
} from 'lucide-react';

export default function AdminHeader({
  setSidebarOpen,
  onOpenCreateProduct,
  onRefreshData,
  loadingData,
  searchQuery,
  setSearchQuery,
  activeTab,
  setActiveTab,
  metrics = {},
  products = [],
  orders = [],
}) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [isDarkTheme, setIsDarkTheme] = useState(false);
  const notifRef = useRef(null);

  // Initialize theme from HTML class or localStorage
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const isDark = document.documentElement.classList.contains('dark');
      setIsDarkTheme(isDark);
    }
  }, []);

  const toggleTheme = () => {
    if (typeof document === 'undefined') return;
    const html = document.documentElement;
    if (html.classList.contains('dark')) {
      html.classList.remove('dark');
      setIsDarkTheme(false);
      localStorage.setItem('sumuk_theme', 'light');
    } else {
      html.classList.add('dark');
      setIsDarkTheme(true);
      localStorage.setItem('sumuk_theme', 'dark');
    }
  };

  // Close notifications dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard shortcut for search
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        const searchInput = document.getElementById('admin-global-search');
        if (searchInput) searchInput.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const totalAlerts = (metrics.pendingOrders || 0) + (metrics.lowStockCount || 0) + (metrics.outOfStockCount || 0);

  return (
    <>
      <header className="sticky top-0 z-30 h-20 bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 transition-all shadow-sm">
        {/* Left: Mobile Menu & Live Sanctum Badge */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-amber-400 transition-colors"
            aria-label="Open Sidebar Menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-semibold">Supabase Synchronized</span>
          </div>
        </div>

        {/* Center: Global Search Input */}
        <div className="flex-1 max-w-md hidden md:block">
          <div className="relative group">
            <Search className="w-4 h-4 text-slate-400 group-hover:text-amber-600 absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors pointer-events-none" />
            <input
              id="admin-global-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search crystal specimens, SKUs, customers, orders... (Ctrl + K)"
              className="w-full bg-slate-50 hover:bg-white border border-slate-200 focus:border-amber-500 rounded-xl pl-10 pr-12 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all shadow-sm"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-400 bg-slate-200 px-1.5 py-0.5 rounded border border-slate-300 pointer-events-none">
                ⌘K
              </span>
            )}
          </div>
        </div>

        {/* Right: Quick Action, Refresh, Notifications, Storefront Link */}
        <div className="flex items-center gap-2.5">
          {/* Light/Dark Theme Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 transition-all cursor-pointer"
            title={isDarkTheme ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
          >
            {isDarkTheme ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>

          {/* Refresh Data Button */}
          <button
            type="button"
            onClick={onRefreshData}
            disabled={loadingData}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 hover:border-amber-400 text-slate-700 hover:text-amber-700 transition-all disabled:opacity-50 cursor-pointer"
            title="Refresh Real-Time Database"
          >
            <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin text-amber-600' : ''}`} />
          </button>

          {/* Notifications / Action Center Popover */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setShowNotifications(!showNotifications)}
              className={`p-2.5 rounded-xl border transition-all relative cursor-pointer ${
                totalAlerts > 0
                  ? 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'
                  : 'bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-900'
              }`}
              title="Action Center Alerts"
            >
              <Bell className="w-4 h-4" />
              {totalAlerts > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center border-2 border-white animate-pulse">
                  {totalAlerts > 9 ? '9+' : totalAlerts}
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {showNotifications && (
              <div className="absolute right-0 mt-3 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-2xl p-4 space-y-3 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    <span className="text-xs font-serif font-bold text-slate-900">Action Center Alerts</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200 font-semibold">
                    {totalAlerts} Pending
                  </span>
                </div>

                <div className="max-h-72 overflow-y-auto space-y-2">
                  {metrics.pendingOrders > 0 && (
                    <div
                      onClick={() => {
                        setActiveTab('orders');
                        setShowNotifications(false);
                      }}
                      className="p-3 rounded-xl bg-purple-50 border border-purple-200 hover:border-purple-300 cursor-pointer transition-colors space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-purple-900">
                        <span className="flex items-center gap-1.5">
                          <ShoppingBag className="w-3.5 h-3.5 text-purple-700" /> {metrics.pendingOrders} Orders Awaiting Processing
                        </span>
                        <span className="text-[9px] font-mono bg-purple-200 px-1.5 py-0.5 rounded text-purple-800 font-bold">
                          URGENT
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        Customers placed orders waiting for packing, dispatch, or confirmation.
                      </p>
                    </div>
                  )}

                  {metrics.lowStockCount > 0 && (
                    <div
                      onClick={() => {
                        setActiveTab('inventory');
                        setShowNotifications(false);
                      }}
                      className="p-3 rounded-xl bg-amber-50 border border-amber-200 hover:border-amber-300 cursor-pointer transition-colors space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-amber-900">
                        <span className="flex items-center gap-1.5">
                          <Package className="w-3.5 h-3.5 text-amber-700" /> {metrics.lowStockCount} Specimens Low in Stock
                        </span>
                        <span className="text-[9px] font-mono bg-amber-200 px-1.5 py-0.5 rounded text-amber-800 font-bold">
                          RESTOCK
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        Inventory has dropped below threshold (&le; 5 units).
                      </p>
                    </div>
                  )}

                  {metrics.outOfStockCount > 0 && (
                    <div
                      onClick={() => {
                        setActiveTab('inventory');
                        setShowNotifications(false);
                      }}
                      className="p-3 rounded-xl bg-rose-50 border border-rose-200 hover:border-rose-300 cursor-pointer transition-colors space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs font-semibold text-rose-900">
                        <span className="flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5 text-rose-700" /> {metrics.outOfStockCount} Specimens Out of Stock
                        </span>
                        <span className="text-[9px] font-mono bg-rose-200 px-1.5 py-0.5 rounded text-rose-800 font-bold">
                          SOLD OUT
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600">
                        Specimens currently have 0 stock in vault.
                      </p>
                    </div>
                  )}

                  {totalAlerts === 0 && (
                    <div className="py-6 text-center text-xs text-slate-500">
                      All systems operating smoothly. No urgent alerts.
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('action-center');
                      setShowNotifications(false);
                    }}
                    className="text-amber-700 hover:text-amber-800 font-semibold"
                  >
                    Open Action Center &rarr;
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNotifications(false)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Quick Create Specimen Button */}
          <button
            type="button"
            onClick={onOpenCreateProduct}
            className="px-4 py-2 bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white font-semibold text-xs tracking-wider uppercase rounded-xl hover:brightness-105 shadow-md shadow-amber-500/20 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span className="hidden sm:inline">New Specimen</span>
          </button>

          {/* View Live Storefront */}
          <a
            href={process.env.NEXT_PUBLIC_STOREFRONT_URL || 'https://sumukcrystalz.com'}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2.5 rounded-xl bg-slate-100 border border-slate-200 hover:border-amber-400 text-slate-600 hover:text-slate-900 transition-colors"
            title="Open Public Customer Sanctuary"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </header>
    </>
  );
}
