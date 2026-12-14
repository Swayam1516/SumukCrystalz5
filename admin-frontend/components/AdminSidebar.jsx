'use client';

import React from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  TrendingUp,
  AlertTriangle,
  Megaphone,
  Sparkles,
  Truck,
  SlidersHorizontal,
  Settings,
  X,
  Crown,
  ChevronLeft,
  ChevronRight,
  LogOut,
  ShieldCheck,
  Bot,
  FileText,
  Star,
  Image as ImageIcon,
  BookOpen,
} from 'lucide-react';

export default function AdminSidebar({
  activeTab,
  setActiveTab,
  sidebarOpen,
  setSidebarOpen,
  isCollapsed,
  setIsCollapsed,
  metrics = {},
  onLogout,
}) {
  const navItems = [
    {
      id: 'overview',
      label: '1. Dashboard',
      icon: LayoutDashboard,
      badge: null,
      section: 'CORE',
    },
    {
      id: 'inventory',
      label: '2. Product Management',
      icon: Package,
      badge: metrics.totalProducts || null,
      badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
      section: 'CORE',
    },
    {
      id: 'orders',
      label: '3. Order Management',
      icon: ShoppingBag,
      badge: metrics.pendingOrders ? `${metrics.pendingOrders} new` : null,
      badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
      section: 'CORE',
    },
    {
      id: 'customers',
      label: '4. Customer Management',
      icon: Users,
      badge: metrics.totalCustomers || null,
      badgeColor: 'bg-slate-100 text-slate-700 border-slate-200',
      section: 'MANAGEMENT',
    },
    {
      id: 'customer-reports',
      label: '5. Customer Reports',
      icon: FileText,
      badge: 'PDF',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-300',
      section: 'MANAGEMENT',
    },
    {
      id: 'filters',
      label: '6. Categories & Filters',
      icon: SlidersHorizontal,
      badge: null,
      section: 'MANAGEMENT',
    },
    {
      id: 'action-center',
      label: '7. Inventory & Stock Alerts',
      icon: AlertTriangle,
      badge: (metrics.lowStockCount || 0) + (metrics.outOfStockCount || 0) || null,
      badgeColor: 'bg-rose-100 text-rose-800 border-rose-200',
      section: 'MANAGEMENT',
    },
    {
      id: 'banners',
      label: 'Banners / Events',
      icon: ImageIcon,
      badge: 'Hero',
      badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
      section: 'SANCTUARY',
    },
    {
      id: 'reviews',
      label: 'Testimonials',
      icon: Star,
      badge: 'Photo',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      section: 'SANCTUARY',
    },
    {
      id: 'feedbacks',
      label: 'Feedbacks & Reviews',
      icon: Sparkles,
      badge: 'Approval',
      badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
      section: 'SANCTUARY',
    },
    {
      id: 'services',
      label: 'Services Manager',
      icon: Sparkles,
      badge: 'CRUD',
      badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
      section: 'SANCTUARY',
    },
    {
      id: 'brand-story',
      label: 'Brand Story ("Our Story")',
      icon: BookOpen,
      badge: 'Live',
      badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
      section: 'SANCTUARY',
    },
    {
      id: 'analytics',
      label: 'Real-Time Analytics',
      icon: TrendingUp,
      badge: 'LIVE',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      section: 'SANCTUARY',
    },
    {
      id: 'broadcast',
      label: 'Broadcast Marquee',
      icon: Megaphone,
      badge: null,
      section: 'SANCTUARY',
    },
    {
      id: 'shipping',
      label: 'Store Settings & Delivery',
      icon: Truck,
      badge: 'Fee',
      badgeColor: 'bg-amber-50 text-amber-800 border-amber-200',
      section: 'SANCTUARY',
    },
    {
      id: 'chatbot',
      label: 'AI Concierge & FAQs',
      icon: Bot,
      badge: 'Active',
      badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
      section: 'SANCTUARY',
    },
    {
      id: 'settings',
      label: '9. Settings & Security',
      icon: Settings,
      badge: null,
      section: 'SYSTEM',
    },
  ];

  const sections = ['CORE', 'MANAGEMENT', 'SANCTUARY', 'SYSTEM'];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 bg-white border-r border-slate-200/90 flex flex-col transition-all duration-300 ease-in-out shadow-sm ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } ${isCollapsed ? 'w-20' : 'w-72'}`}
      >
        {/* Top Brand Header */}
        <div className="h-20 px-5 flex items-center justify-between border-b border-slate-100 bg-white">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 via-amber-600 to-amber-700 flex items-center justify-center text-white shadow-md shadow-amber-500/20 flex-shrink-0 relative group">
              <Crown className="w-5 h-5" />
            </div>

            {!isCollapsed && (
              <div className="flex flex-col truncate animate-in fade-in duration-200">
                <span className="font-serif font-bold text-sm text-slate-900 tracking-wide flex items-center gap-1.5">
                  Sumuk Crystalz 5
                </span>
                <span className="text-[10px] font-mono text-amber-700 uppercase tracking-widest flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Founder Portal
                </span>
              </div>
            )}
          </div>

          {/* Desktop Collapse Toggle */}
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 border border-slate-200 transition-colors"
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-2 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation List */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {sections.map((sectionName) => {
            const items = navItems.filter((item) => item.section === sectionName);
            if (items.length === 0) return null;

            return (
              <div key={sectionName} className="space-y-1">
                {!isCollapsed && (
                  <div className="px-3 pb-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold">
                    {sectionName}
                  </div>
                )}

                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        if (window.innerWidth < 1024) setSidebarOpen(false);
                      }}
                      className={`w-full group relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-200 cursor-pointer ${
                        isActive
                          ? 'bg-amber-50 text-amber-900 border-l-4 border-amber-600 font-semibold shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                      title={isCollapsed ? item.label : undefined}
                    >
                      <Icon
                        className={`w-4 h-4 flex-shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                          isActive ? 'text-amber-700' : 'text-slate-400 group-hover:text-slate-700'
                        }`}
                      />

                      {!isCollapsed && (
                        <span className="flex-1 text-left truncate">{item.label}</span>
                      )}

                      {!isCollapsed && item.badge !== null && item.badge !== undefined && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${
                            item.badgeColor || 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}

                      {/* Active Indicator Bar */}
                      {isActive && (
                        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-5 bg-amber-600 rounded-l-full" />
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Bottom Founder Profile Card */}
        <div className="p-3 border-t border-slate-100 bg-slate-50/50">
          <div
            className={`p-2.5 rounded-2xl bg-white border border-slate-200 flex items-center justify-between gap-2 shadow-xs ${
              isCollapsed ? 'flex-col justify-center' : ''
            }`}
          >
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 to-amber-500 p-0.5 flex-shrink-0">
                <div className="w-full h-full bg-white rounded-[10px] flex items-center justify-center text-amber-800 font-serif font-bold text-xs">
                  SN
                </div>
              </div>

              {!isCollapsed && (
                <div className="truncate">
                  <div className="text-xs font-semibold text-slate-900 truncate">Soumyaa Naveen</div>
                  <div className="text-[10px] font-mono text-amber-700 flex items-center gap-1 font-semibold">
                    <ShieldCheck className="w-3 h-3 text-emerald-600" />
                    Master Admin
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="p-2 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer"
              title="Sign Out of Founder Vault"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
