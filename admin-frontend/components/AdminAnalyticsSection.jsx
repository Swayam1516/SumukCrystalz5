'use client';

import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  ShoppingBag,
  Package,
  Layers,
  PieChart,
  BarChart3,
  Calendar,
  Sparkles,
  Info,
  DollarSign,
  Users,
  CheckCircle2,
  Clock,
  ArrowUpRight,
} from 'lucide-react';
import {
  computeRevenueTrend,
  computeCategoryPerformance,
  computeOrderStatusDistribution,
} from '../lib/analyticsEngine';

// Modern SVG Interactive Area / Line Chart
function RevenueLineChart({ data = [], range, setRange }) {
  const [hoveredPoint, setHoveredPoint] = useState(null);

  const maxRevenue = useMemo(() => {
    const max = Math.max(...data.map((d) => d.revenue), 1000);
    return Math.ceil(max * 1.15);
  }, [data]);

  const height = 240;
  const width = 600;
  const paddingX = 40;
  const paddingY = 30;

  const pointsString = useMemo(() => {
    if (data.length < 2) return '';
    return data
      .map((d, idx) => {
        const x = paddingX + (idx / (data.length - 1)) * (width - paddingX * 2);
        const y = height - paddingY - (d.revenue / maxRevenue) * (height - paddingY * 2);
        return `${x},${y}`;
      })
      .join(' ');
  }, [data, maxRevenue, width, height, paddingX, paddingY]);

  const areaString = useMemo(() => {
    if (data.length < 2) return '';
    const firstX = paddingX;
    const lastX = width - paddingX;
    const bottomY = height - paddingY;
    return `${firstX},${bottomY} ${pointsString} ${lastX},${bottomY}`;
  }, [data, pointsString, width, height, paddingX, paddingY]);

  return (
    <div className="space-y-4">
      {/* Chart Top Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-serif font-bold text-slate-900 flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-amber-700" />
            Revenue &amp; Sales Velocity Trend
          </div>
          <p className="text-[11px] text-slate-500">
            Real-time aggregate revenue computed across all valid customer transactions.
          </p>
        </div>

        {/* Range Selector */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
          {[
            { id: 'today', label: 'Today' },
            { id: '7d', label: '7D' },
            { id: '30d', label: '30D' },
            { id: '3m', label: '3M' },
            { id: '12m', label: '12M' },
          ].map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-semibold transition-all cursor-pointer ${
                range === r.id
                  ? 'bg-amber-600 text-white shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* SVG Chart Frame */}
      <div className="relative w-full h-[260px] bg-slate-50 rounded-2xl border border-slate-200 p-2 overflow-hidden shadow-xs">
        {/* Y Axis Grid Lines */}
        <div className="absolute inset-x-8 inset-y-6 flex flex-col justify-between pointer-events-none opacity-40">
          <div className="border-b border-slate-300 w-full" />
          <div className="border-b border-slate-300 w-full" />
          <div className="border-b border-slate-300 w-full" />
          <div className="border-b border-slate-300 w-full" />
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-full overflow-visible"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="revenueLightGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Area Fill */}
          {areaString && (
            <polygon points={areaString} fill="url(#revenueLightGradient)" />
          )}

          {/* Path Line */}
          {pointsString && (
            <polyline
              fill="none"
              stroke="#d97706"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={pointsString}
            />
          )}

          {/* Data Points */}
          {data.map((d, idx) => {
            const x = paddingX + (idx / Math.max(data.length - 1, 1)) * (width - paddingX * 2);
            const y = height - paddingY - (d.revenue / maxRevenue) * (height - paddingY * 2);
            const isHovered = hoveredPoint === idx;

            return (
              <g key={d.label || idx}>
                <circle
                  cx={x}
                  cy={y}
                  r={isHovered ? 6 : 4}
                  fill="#d97706"
                  stroke="#ffffff"
                  strokeWidth="2"
                  className="transition-all duration-150 cursor-pointer"
                  onMouseEnter={() => setHoveredPoint(idx)}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip */}
        {hoveredPoint !== null && data[hoveredPoint] && (
          <div className="absolute top-4 left-6 bg-white border border-amber-300 p-2.5 rounded-xl shadow-lg pointer-events-none text-xs space-y-0.5 animate-in fade-in">
            <div className="text-[10px] font-mono text-slate-500 uppercase">
              {data[hoveredPoint].label}
            </div>
            <div className="font-bold text-amber-800 text-sm">
              ₹{Number(data[hoveredPoint].revenue || 0).toLocaleString('en-IN')}
            </div>
            <div className="text-[10px] text-slate-600">
              {data[hoveredPoint].ordersCount || 0} customer orders
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Order Status Horizontal Stack
function OrderStatusHorizontalStack({ distribution = [] }) {
  return (
    <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-serif font-bold text-slate-900 flex items-center gap-1.5">
          <PieChart className="w-4 h-4 text-amber-700" />
          Fulfillment Status Distribution
        </h4>
        <span className="text-[10px] font-mono text-slate-500">
          Live Breakdown
        </span>
      </div>

      <div className="space-y-3">
        {distribution.map((item) => {
          const total = distribution.reduce((sum, i) => sum + i.count, 0) || 1;
          const percent = Math.round((item.count / total) * 100);

          return (
            <div key={item.status} className="space-y-1.5 text-xs">
              <div className="flex justify-between items-center text-[11px]">
                <span className="font-semibold text-slate-700 capitalize flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.status}
                </span>
                <span className="font-mono text-slate-600">
                  {item.count} orders ({percent}%)
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${percent}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Category Performance Widget
function CategoryPerformanceWidget({ categories = [] }) {
  return (
    <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-serif font-bold text-slate-900 flex items-center gap-1.5">
          <BarChart3 className="w-4 h-4 text-amber-700" />
          Category Distribution &amp; Sales
        </h4>
        <span className="text-[10px] font-mono text-slate-500">
          {categories.length} Categories
        </span>
      </div>

      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
        {categories.length === 0 ? (
          <div className="text-xs text-slate-400 text-center py-4">
            No category distribution available.
          </div>
        ) : (
          categories.map((cat) => (
            <div
              key={cat.name}
              className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3 text-xs shadow-xs"
            >
              <div>
                <div className="font-semibold text-slate-900">{cat.name}</div>
                <div className="text-[10px] font-mono text-slate-500">
                  {cat.productCount} specimens • {cat.totalStock} units in vault
                </div>
              </div>

              <div className="text-right">
                <div className="font-bold text-amber-800">
                  ₹{cat.revenue.toLocaleString('en-IN')}
                </div>
                <div className="text-[10px] font-mono text-emerald-700 font-semibold">
                  {cat.salesCount} sold
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// Inventory Health Gauge
function InventoryHealthWidget({ metrics = {} }) {
  const total = metrics.totalProducts || 1;
  const inStock = metrics.activeProducts || 0;
  const lowStock = metrics.lowStockCount || 0;
  const outOfStock = metrics.outOfStockCount || 0;

  const inStockPct = Math.round(((inStock - lowStock - outOfStock) / total) * 100) || 0;
  const lowStockPct = Math.round((lowStock / total) * 100) || 0;
  const outOfStockPct = Math.round((outOfStock / total) * 100) || 0;

  return (
    <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-serif font-bold text-slate-900 flex items-center gap-1.5">
          <Package className="w-4 h-4 text-amber-700" />
          Inventory Health Overview
        </h4>
        <span className="text-[10px] font-mono text-emerald-700 font-semibold">
          {inStockPct}% Optimal
        </span>
      </div>

      {/* Multi-segment Progress Bar */}
      <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden flex gap-0.5 p-0.5 border border-slate-200">
        <div
          style={{ width: `${Math.max(inStockPct, 5)}%` }}
          className="h-full bg-emerald-500 rounded-l-full"
          title={`In Stock: ${inStock - lowStock - outOfStock}`}
        />
        <div
          style={{ width: `${lowStockPct}%` }}
          className="h-full bg-amber-500"
          title={`Low Stock: ${lowStock}`}
        />
        <div
          style={{ width: `${outOfStockPct}%` }}
          className="h-full bg-rose-500 rounded-r-full"
          title={`Out of Stock: ${outOfStock}`}
        />
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
        <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-200">
          <div className="text-[10px] font-mono text-emerald-800 font-semibold">In Stock</div>
          <div className="font-bold text-slate-900">{inStock - lowStock - outOfStock}</div>
        </div>
        <div className="p-2 rounded-xl bg-amber-50 border border-amber-200">
          <div className="text-[10px] font-mono text-amber-800 font-semibold">Low Stock</div>
          <div className="font-bold text-slate-900">{lowStock}</div>
        </div>
        <div className="p-2 rounded-xl bg-rose-50 border border-rose-200">
          <div className="text-[10px] font-mono text-rose-800 font-semibold">Out of Stock</div>
          <div className="font-bold text-slate-900">{outOfStock}</div>
        </div>
      </div>
    </div>
  );
}

export default function AdminAnalyticsSection({
  orders = [],
  products = [],
  customers = [],
  metrics = {},
}) {
  const [revenueRange, setRevenueRange] = useState('30d');

  const revenueTrendData = useMemo(() => {
    return computeRevenueTrend(orders, revenueRange);
  }, [orders, revenueRange]);

  const categoryPerformance = useMemo(() => {
    return computeCategoryPerformance(products, orders);
  }, [products, orders]);

  const statusDistribution = useMemo(() => {
    return computeOrderStatusDistribution(orders);
  }, [orders]);

  return (
    <section className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
      {/* Top Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-serif font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-amber-700" />
            Executive Intelligence &amp; Real-Time Sales Metrics
          </h3>
          <p className="text-xs text-slate-500">
            Computed dynamically from verified customer orders and product catalog inventory.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          <span>Real-Time Engine Active</span>
        </div>
      </div>

      {/* Main Interactive Chart Frame */}
      <RevenueLineChart
        data={revenueTrendData}
        range={revenueRange}
        setRange={setRevenueRange}
      />

      {/* 3-Column Auxiliary Analytics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 pt-2">
        <CategoryPerformanceWidget categories={categoryPerformance} />
        <OrderStatusHorizontalStack distribution={statusDistribution} />
        <InventoryHealthWidget metrics={metrics} />
      </div>
    </section>
  );
}
