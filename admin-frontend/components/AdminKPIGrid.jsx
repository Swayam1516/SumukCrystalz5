'use client';

import React, { useState, useEffect } from 'react';
import {
  Package,
  PackageCheck,
  PackageX,
  AlertTriangle,
  ShoppingBag,
  Clock,
  Truck,
  CheckCircle2,
  XCircle,
  DollarSign,
  TrendingUp,
  Calendar,
  Users,
  Sparkles,
  ArrowUpRight,
  Layers,
} from 'lucide-react';

function AnimatedCounter({ value, prefix = '', suffix = '', isCurrency = false }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    const duration = 700;
    const frameRate = 1000 / 60;
    const totalFrames = Math.round(duration / frameRate);
    let currentFrame = 0;

    const counter = setInterval(() => {
      currentFrame++;
      const progress = currentFrame / totalFrames;
      const easeOut = 1 - (1 - progress) * (1 - progress);
      const current = Math.round(target * easeOut);

      setDisplayValue(current);

      if (currentFrame >= totalFrames) {
        clearInterval(counter);
        setDisplayValue(target);
      }
    }, frameRate);

    return () => clearInterval(counter);
  }, [value]);

  if (isCurrency) {
    return (
      <span>
        {prefix}₹{displayValue.toLocaleString('en-IN')}{suffix}
      </span>
    );
  }

  return (
    <span>
      {prefix}{displayValue.toLocaleString('en-IN')}{suffix}
    </span>
  );
}

export default function AdminKPIGrid({ metrics = {}, onNavigate }) {
  const cards = [
    {
      id: 'total-revenue',
      label: 'Total Revenue',
      value: metrics.totalRevenue || 0,
      isCurrency: true,
      change: '+14.2%',
      isPositive: true,
      icon: DollarSign,
      iconColor: 'text-amber-700',
      iconBg: 'bg-amber-50 border-amber-200',
      tabTarget: 'analytics',
    },
    {
      id: 'month-revenue',
      label: "This Month's Revenue",
      value: metrics.thisMonthRevenue || 0,
      isCurrency: true,
      change: 'Active Month',
      isPositive: true,
      icon: TrendingUp,
      iconColor: 'text-emerald-700',
      iconBg: 'bg-emerald-50 border-emerald-200',
      tabTarget: 'analytics',
    },
    {
      id: 'today-revenue',
      label: "Today's Revenue",
      value: metrics.todayRevenue || 0,
      isCurrency: true,
      change: '24h Window',
      isPositive: true,
      icon: Calendar,
      iconColor: 'text-amber-700',
      iconBg: 'bg-amber-50 border-amber-200',
      tabTarget: 'analytics',
    },
    {
      id: 'total-orders',
      label: 'Total Orders',
      value: metrics.totalOrders || 0,
      isCurrency: false,
      change: 'All Time',
      isPositive: true,
      icon: ShoppingBag,
      iconColor: 'text-purple-700',
      iconBg: 'bg-purple-50 border-purple-200',
      tabTarget: 'orders',
    },
    {
      id: 'pending-orders',
      label: 'Pending Orders',
      value: metrics.pendingOrders || 0,
      isCurrency: false,
      change: 'Awaiting Action',
      isPositive: metrics.pendingOrders === 0,
      icon: Clock,
      iconColor: 'text-amber-700',
      iconBg: 'bg-amber-50 border-amber-200',
      tabTarget: 'orders',
    },
    {
      id: 'processing-orders',
      label: 'Processing Orders',
      value: metrics.processingOrders || 0,
      isCurrency: false,
      change: 'In Progress',
      isPositive: true,
      icon: Layers,
      iconColor: 'text-blue-700',
      iconBg: 'bg-blue-50 border-blue-200',
      tabTarget: 'orders',
    },
    {
      id: 'delivered-orders',
      label: 'Delivered Orders',
      value: metrics.deliveredOrders || 0,
      isCurrency: false,
      change: 'Fulfilled',
      isPositive: true,
      icon: CheckCircle2,
      iconColor: 'text-emerald-700',
      iconBg: 'bg-emerald-50 border-emerald-200',
      tabTarget: 'orders',
    },
    {
      id: 'total-products',
      label: 'Crystal Specimens',
      value: metrics.totalProducts || 0,
      isCurrency: false,
      change: 'In Catalog',
      isPositive: true,
      icon: Package,
      iconColor: 'text-amber-700',
      iconBg: 'bg-amber-50 border-amber-200',
      tabTarget: 'inventory',
    },
    {
      id: 'active-products',
      label: 'Active & Consecrated',
      value: metrics.activeProducts || 0,
      isCurrency: false,
      change: 'Online Store',
      isPositive: true,
      icon: PackageCheck,
      iconColor: 'text-emerald-700',
      iconBg: 'bg-emerald-50 border-emerald-200',
      tabTarget: 'inventory',
    },
    {
      id: 'low-stock',
      label: 'Low Stock Alert',
      value: metrics.lowStockCount || 0,
      isCurrency: false,
      change: '≤ 5 Units',
      isPositive: metrics.lowStockCount === 0,
      icon: AlertTriangle,
      iconColor: 'text-amber-700',
      iconBg: 'bg-amber-50 border-amber-200',
      tabTarget: 'action-center',
    },
    {
      id: 'out-of-stock',
      label: 'Out of Stock',
      value: metrics.outOfStockCount || 0,
      isCurrency: false,
      change: '0 Inventory',
      isPositive: metrics.outOfStockCount === 0,
      icon: PackageX,
      iconColor: 'text-rose-700',
      iconBg: 'bg-rose-50 border-rose-200',
      tabTarget: 'action-center',
    },
    {
      id: 'total-customers',
      label: 'Total Customers',
      value: metrics.totalCustomers || 0,
      isCurrency: false,
      change: 'Registered',
      isPositive: true,
      icon: Users,
      iconColor: 'text-indigo-700',
      iconBg: 'bg-indigo-50 border-indigo-200',
      tabTarget: 'customers',
    },
  ];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
          <h2 className="text-sm font-serif font-bold text-slate-800 uppercase tracking-wider">
            Real-Time Key Performance Indicators
          </h2>
        </div>
        <span className="text-[11px] font-mono text-slate-500">
          Live Synced • 12 Metrics
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;

          return (
            <div
              key={card.id}
              onClick={() => onNavigate && onNavigate(card.tabTarget)}
              className="group p-4 rounded-2xl bg-white border border-slate-200 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md hover:border-amber-300 cursor-pointer flex flex-col justify-between"
            >
              {/* Header: Icon & Trend Pill */}
              <div className="flex items-center justify-between gap-2">
                <div className={`p-2.5 rounded-xl border ${card.iconBg} group-hover:scale-105 transition-transform`}>
                  <Icon className={`w-4 h-4 ${card.iconColor}`} />
                </div>

                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-slate-100 text-slate-600 border border-slate-200 flex items-center gap-1">
                  {card.change}
                  <ArrowUpRight className="w-2.5 h-2.5 opacity-60" />
                </span>
              </div>

              {/* Body: Label & Value */}
              <div className="mt-4 space-y-1">
                <div className="text-[11px] font-medium text-slate-500 truncate">
                  {card.label}
                </div>
                <div className="text-lg sm:text-xl font-serif font-bold text-slate-900 tracking-tight group-hover:text-amber-800 transition-colors">
                  <AnimatedCounter value={card.value} isCurrency={card.isCurrency} />
                </div>
              </div>

              {/* Bottom Subtle Link */}
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] font-mono text-slate-400 group-hover:text-amber-700">
                <span>View Details</span>
                <span>&rarr;</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
