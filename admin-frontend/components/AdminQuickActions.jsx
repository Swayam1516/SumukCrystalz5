'use client';

import React from 'react';
import {
  Plus,
  Package,
  ShoppingBag,
  Users,
  SlidersHorizontal,
  Truck,
  Megaphone,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

export default function AdminQuickActions({
  onOpenCreateProduct,
  onNavigate,
  onRefreshData,
  loadingData,
}) {
  const actions = [
    {
      id: 'create-product',
      title: 'Add Crystal Specimen',
      description: 'Create masterwork with variants & 3D photos',
      icon: Plus,
      iconColor: 'text-white',
      bgGradient: 'bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 text-white',
      isPrimary: true,
      onClick: onOpenCreateProduct,
    },
    {
      id: 'manage-orders',
      title: 'Fulfill Customer Orders',
      description: 'Inspect status, dispatch & invoices',
      icon: ShoppingBag,
      iconColor: 'text-purple-700',
      iconBg: 'bg-purple-50 border-purple-200',
      onClick: () => onNavigate('orders'),
    },
    {
      id: 'manage-inventory',
      title: 'Restock Inventory',
      description: 'Audit quantities & SKU thresholds',
      icon: Package,
      iconColor: 'text-amber-700',
      iconBg: 'bg-amber-50 border-amber-200',
      onClick: () => onNavigate('inventory'),
    },
    {
      id: 'broadcast-banner',
      title: 'Broadcast Announcement',
      description: 'Publish luxury top marquee ribbon',
      icon: Megaphone,
      iconColor: 'text-amber-700',
      iconBg: 'bg-amber-50 border-amber-200',
      onClick: () => onNavigate('broadcast'),
    },
    {
      id: 'shipping-rules',
      title: 'Adjust Shipping Fees',
      description: 'Pune radial distance tiers & limits',
      icon: Truck,
      iconColor: 'text-blue-700',
      iconBg: 'bg-blue-50 border-blue-200',
      onClick: () => onNavigate('shipping'),
    },
    {
      id: 'dynamic-filters',
      title: 'Store Filter Matrix',
      description: 'Configure bead sizes, chakras & intentions',
      icon: SlidersHorizontal,
      iconColor: 'text-emerald-700',
      iconBg: 'bg-emerald-50 border-emerald-200',
      onClick: () => onNavigate('filters'),
    },
    {
      id: 'modalities-services',
      title: '9 Sacred Modalities',
      description: 'Toggle Reiki, Aura & Tarot availability',
      icon: Sparkles,
      iconColor: 'text-pink-700',
      iconBg: 'bg-pink-50 border-pink-200',
      onClick: () => onNavigate('services'),
    },
    {
      id: 'view-customers',
      title: 'Customer Directory',
      description: 'View registered customer directory',
      icon: Users,
      iconColor: 'text-indigo-700',
      iconBg: 'bg-indigo-50 border-indigo-200',
      onClick: () => onNavigate('customers'),
    },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-serif font-bold text-slate-800 uppercase tracking-wider">
          Founder Quick Command Shortcuts
        </h2>
        <span className="text-[11px] font-mono text-slate-400">
          Instant Operations
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        {actions.map((act) => {
          const Icon = act.icon;

          if (act.isPrimary) {
            return (
              <div
                key={act.id}
                onClick={act.onClick}
                className={`p-5 rounded-2xl ${act.bgGradient} shadow-md shadow-amber-500/20 hover:brightness-105 transition-all duration-300 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between`}
              >
                <div className="flex items-center justify-between">
                  <div className="p-2.5 rounded-xl bg-white/20 backdrop-blur-md">
                    <Icon className="w-5 h-5 text-white stroke-[2.5]" />
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/20 font-bold">
                    Primary
                  </span>
                </div>
                <div className="mt-4 space-y-1">
                  <h3 className="font-serif font-bold text-sm tracking-wide">
                    {act.title}
                  </h3>
                  <p className="text-xs text-white/90 font-medium">
                    {act.description}
                  </p>
                </div>
              </div>
            );
          }

          return (
            <div
              key={act.id}
              onClick={act.onClick}
              className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm hover:border-amber-300 hover:shadow-md transition-all duration-300 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <div className={`p-2.5 rounded-xl border ${act.iconBg || 'bg-slate-50 border-slate-200'}`}>
                  <Icon className={`w-5 h-5 ${act.iconColor}`} />
                </div>
                <span className="text-[10px] font-mono text-slate-400 font-semibold">&rarr;</span>
              </div>
              <div className="mt-4 space-y-1">
                <h3 className="font-serif font-bold text-sm text-slate-900">
                  {act.title}
                </h3>
                <p className="text-xs text-slate-500">
                  {act.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
