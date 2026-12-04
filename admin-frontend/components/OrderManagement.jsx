'use client';

import React, { useState, useMemo } from 'react';
import {
  ShoppingBag,
  Search,
  Filter,
  Calendar,
  Clock,
  ArrowUpDown,
  Download,
  Eye,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  Truck,
  CreditCard,
  User,
  Copy,
  Check,
} from 'lucide-react';
import { generateDateWiseReportPDF, generateAllOrdersReportPDF } from '../lib/pdfReportEngine';

// Helper to get start and end timestamps in IST (Asia/Kolkata), independent of browser timezone
function getISTDateString(dateObj) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(dateObj);
}

function getISTDateRange(preset, customStart, customEnd) {
  const now = new Date();
  const todayIST = getISTDateString(now);
  const [y, m, d] = todayIST.split('-').map(Number);

  const makeISTStart = (dateStr) => new Date(`${dateStr}T00:00:00+05:30`);
  const makeISTEnd = (dateStr) => new Date(`${dateStr}T23:59:59.999+05:30`);
  const shiftDaysIST = (deltaDays) => {
    const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
    return dt.toISOString().slice(0, 10);
  };

  if (preset === 'today') {
    return { start: makeISTStart(todayIST), end: makeISTEnd(todayIST), label: 'Today' };
  }

  if (preset === 'yesterday') {
    const yestStr = shiftDaysIST(-1);
    return { start: makeISTStart(yestStr), end: makeISTEnd(yestStr), label: 'Yesterday' };
  }

  if (preset === 'last7') {
    const startStr = shiftDaysIST(-6);
    return { start: makeISTStart(startStr), end: makeISTEnd(todayIST), label: 'Last 7 Days' };
  }

  if (preset === 'last30') {
    const startStr = shiftDaysIST(-29);
    return { start: makeISTStart(startStr), end: makeISTEnd(todayIST), label: 'Last 30 Days' };
  }

  if (preset === 'thisMonth') {
    const startStr = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-01`;
    return { start: makeISTStart(startStr), end: makeISTEnd(todayIST), label: 'This Month' };
  }

  if (preset === 'prevMonth') {
    const firstPrev = new Date(Date.UTC(y, m - 2, 1));
    const lastPrev = new Date(Date.UTC(y, m - 1, 0));
    return {
      start: makeISTStart(firstPrev.toISOString().slice(0, 10)),
      end: makeISTEnd(lastPrev.toISOString().slice(0, 10)),
      label: 'Previous Month',
    };
  }

  if (preset === 'custom' && customStart && customEnd) {
    return {
      start: makeISTStart(customStart),
      end: makeISTEnd(customEnd),
      label: `${customStart} to ${customEnd}`,
    };
  }

  return { start: null, end: null, label: 'All Time' };
}

export default function OrderManagement({
  orders = [],
  onRefresh,
  onOpenOrderStatus,
}) {
  // Filter States
  const [datePreset, setDatePreset] = useState('all'); // 'today' | 'yesterday' | 'last7' | 'last30' | 'thisMonth' | 'prevMonth' | 'custom' | 'all'
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [appliedCustomStart, setAppliedCustomStart] = useState('');
  const [appliedCustomEnd, setAppliedCustomEnd] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'highest' | 'lowest'

  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const handleCopy = (text, id) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleApplyCustomRange = (e) => {
    e.preventDefault();
    if (customStartDate && customEndDate) {
      setAppliedCustomStart(customStartDate);
      setAppliedCustomEnd(customEndDate);
      setDatePreset('custom');
    }
  };

  // Filter and sort orders
  const { filteredOrders, summaryMetrics, activeDateRange } = useMemo(() => {
    const range = getISTDateRange(datePreset, appliedCustomStart, appliedCustomEnd);

    let list = [...orders];

    // 1. Date Filtering
    if (range.start && range.end) {
      list = list.filter((o) => {
        const rawDate = o.created_at || o.createdAt;
        if (!rawDate) return false;
        const d = new Date(rawDate);
        return d >= range.start && d <= range.end;
      });
    }

    // 2. Search Query (Customer Name, Email, Phone, Order ID)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((o) => {
        const orderNum = (o.order_number || o.orderId || o.id || '').toLowerCase();
        const buyerName = (o.buyer_name || o.buyerName || '').toLowerCase();
        const buyerEmail = (o.buyer_email || o.buyerEmail || '').toLowerCase();
        const buyerPhone = (o.buyer_phone || o.buyerPhone || '').replace(/\D/g, '');
        return (
          orderNum.includes(q) ||
          buyerName.includes(q) ||
          buyerEmail.includes(q) ||
          buyerPhone.includes(q)
        );
      });
    }

    // 3. Payment Status Filter
    if (paymentStatusFilter !== 'all') {
      list = list.filter((o) => {
        const ps = (o.payment_status || 'pending').toLowerCase();
        return ps === paymentStatusFilter.toLowerCase();
      });
    }

    // 4. Order Status Filter
    if (orderStatusFilter !== 'all') {
      list = list.filter((o) => {
        const os = (o.order_status || o.status || 'pending').toLowerCase();
        return os === orderStatusFilter.toLowerCase();
      });
    }

    // 5. Payment Method Filter
    if (paymentMethodFilter !== 'all') {
      list = list.filter((o) => {
        const pm = (o.payment_method || 'razorpay').toLowerCase();
        return pm === paymentMethodFilter.toLowerCase();
      });
    }

    // 6. Sorting
    list.sort((a, b) => {
      const dateA = new Date(a.created_at || a.createdAt || 0);
      const dateB = new Date(b.created_at || b.createdAt || 0);
      const amtA = Number(a.total || a.total_amount || a.subtotal || 0);
      const amtB = Number(b.total || b.total_amount || b.subtotal || 0);

      if (sortBy === 'newest') return dateB - dateA;
      if (sortBy === 'oldest') return dateA - dateB;
      if (sortBy === 'highest') return amtB - amtA;
      if (sortBy === 'lowest') return amtA - amtB;
      return dateB - dateA;
    });

    // Compute Summary Statistics (without double counting)
    let totalRevenue = 0;
    let successfulPayments = 0;
    let pendingPayments = 0;
    let cancelledOrders = 0;

    list.forEach((o) => {
      const pStatus = (o.payment_status || '').toLowerCase();
      const oStatus = (o.order_status || o.status || '').toLowerCase();
      const amt = Number(o.total || o.total_amount || o.subtotal || 0);

      if (pStatus === 'paid' || oStatus === 'delivered' || oStatus === 'confirmed') {
        totalRevenue += amt;
        successfulPayments++;
      } else if (['cancelled', 'failed', 'refunded'].includes(oStatus) || pStatus === 'failed') {
        cancelledOrders++;
      } else {
        pendingPayments++;
      }
    });

    return {
      filteredOrders: list,
      summaryMetrics: {
        totalOrders: list.length,
        totalRevenue,
        successfulPayments,
        pendingPayments,
        cancelledOrders,
      },
      activeDateRange: range,
    };
  }, [
    orders,
    datePreset,
    appliedCustomStart,
    appliedCustomEnd,
    searchQuery,
    paymentStatusFilter,
    orderStatusFilter,
    paymentMethodFilter,
    sortBy,
  ]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-amber-600" />
            Order Management &amp; Fulfillment
          </h2>
          <p className="text-xs text-slate-500">
            Real-time orders ledger, date-wise audit filters, and one-click PDF reconciliation reports.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-amber-400 text-slate-700 hover:text-amber-700 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Orders</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              generateDateWiseReportPDF(filteredOrders, {
                startDate: activeDateRange.start,
                endDate: activeDateRange.end,
                datePreset: activeDateRange.label,
              })
            }
            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Date-Wise Report</span>
          </button>

          <button
            type="button"
            onClick={() => generateAllOrdersReportPDF(orders)}
            className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download All Orders</span>
          </button>
        </div>
      </div>

      {/* Date Filter Presets Strip */}
      <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-amber-600" />
            <span>Date Range Presets</span>
          </div>

          <span className="text-[11px] font-mono font-medium text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
            Active: {activeDateRange.label} ({filteredOrders.length} orders)
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {[
            { id: 'all', label: 'All Time' },
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: 'last7', label: 'Last 7 Days' },
            { id: 'last30', label: 'Last 30 Days' },
            { id: 'thisMonth', label: 'This Month' },
            { id: 'prevMonth', label: 'Previous Month' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => {
                setDatePreset(pill.id);
                setAppliedCustomStart('');
                setAppliedCustomEnd('');
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                datePreset === pill.id
                  ? 'bg-amber-600 text-white font-bold shadow-xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Custom Date Range Picker */}
        <form
          onSubmit={handleApplyCustomRange}
          className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3 text-xs"
        >
          <span className="font-semibold text-slate-600 whitespace-nowrap">Custom Date Range:</span>
          <div className="flex items-center gap-2 flex-wrap flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 text-[11px]">From:</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-amber-500 text-slate-900 text-xs font-mono"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 text-[11px]">To:</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-amber-500 text-slate-900 text-xs font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={!customStartDate || !customEndDate}
              className="px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-amber-600 disabled:opacity-40 text-white font-semibold text-xs transition-colors cursor-pointer"
            >
              Apply Filter
            </button>
            {appliedCustomStart && (
              <button
                type="button"
                onClick={() => {
                  setDatePreset('all');
                  setCustomStartDate('');
                  setCustomEndDate('');
                  setAppliedCustomStart('');
                  setAppliedCustomEnd('');
                }}
                className="text-xs text-rose-600 hover:underline cursor-pointer"
              >
                Clear Range
              </button>
            )}
          </div>
        </form>
      </div>

      {/* SUMMARY METRICS STRIP (Calculated dynamically without double-counting) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Filtered Orders</div>
          <div className="text-xl font-bold font-mono text-slate-900 mt-0.5">{summaryMetrics.totalOrders}</div>
        </div>
        <div className="p-4 rounded-2xl bg-amber-50/50 border border-amber-200 shadow-sm">
          <div className="text-[10px] font-semibold text-amber-800 uppercase tracking-wider">Total Revenue</div>
          <div className="text-xl font-bold font-mono text-amber-900 mt-0.5">
            ₹{summaryMetrics.totalRevenue.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wider">Successful Paid</div>
          <div className="text-xl font-bold font-mono text-emerald-700 mt-0.5">{summaryMetrics.successfulPayments}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="text-[10px] font-semibold text-amber-600 uppercase tracking-wider">Pending Orders</div>
          <div className="text-xl font-bold font-mono text-amber-600 mt-0.5">{summaryMetrics.pendingPayments}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm col-span-2 sm:col-span-1">
          <div className="text-[10px] font-semibold text-rose-600 uppercase tracking-wider">Cancelled / Failed</div>
          <div className="text-xl font-bold font-mono text-rose-600 mt-0.5">{summaryMetrics.cancelledOrders}</div>
        </div>
      </div>

      {/* Search & Multi-Filters Toolbar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer name, email, phone number, or order ID..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:border-amber-500 transition-colors text-slate-900"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Payment Status Dropdown */}
          <select
            value={paymentStatusFilter}
            onChange={(e) => setPaymentStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:border-amber-500 cursor-pointer"
          >
            <option value="all">Payment: All</option>
            <option value="paid">Payment: Paid</option>
            <option value="pending">Payment: Pending</option>
            <option value="failed">Payment: Failed</option>
          </select>

          {/* Order Status Dropdown */}
          <select
            value={orderStatusFilter}
            onChange={(e) => setOrderStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:border-amber-500 cursor-pointer"
          >
            <option value="all">Fulfillment: All</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="packed">Packed</option>
            <option value="dispatched">Dispatched</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>

          {/* Payment Method Dropdown */}
          <select
            value={paymentMethodFilter}
            onChange={(e) => setPaymentMethodFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:border-amber-500 cursor-pointer"
          >
            <option value="all">Method: All</option>
            <option value="razorpay">Razorpay</option>
            <option value="cod">Cash on Delivery</option>
            <option value="upi">Direct UPI</option>
          </select>

          {/* Sorting Dropdown */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-700 focus:outline-none focus:border-amber-500 cursor-pointer"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="oldest">Sort: Oldest First</option>
            <option value="highest">Sort: Highest Amount</option>
            <option value="lowest">Sort: Lowest Amount</option>
          </select>
        </div>
      </div>

      {/* Orders Table */}
      <div className="border border-slate-200 rounded-3xl overflow-hidden bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px]">
                <th className="py-3.5 px-4">Order ID &amp; Date</th>
                <th className="py-3.5 px-4">Customer Details</th>
                <th className="py-3.5 px-4">Items Summary</th>
                <th className="py-3.5 px-4">Payment</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <ShoppingBag className="w-10 h-10 mx-auto mb-2 opacity-30 text-slate-400" />
                    No orders match your selected filters.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((ord, idx) => {
                  const isExpanded = expandedOrderId === ord.id;
                  const orderNum = ord.order_number || ord.orderId || `ORD-${idx + 1}`;
                  const dateStr = ord.created_at
                    ? new Date(ord.created_at).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true,
                      })
                    : 'Recent';

                  const status = (ord.order_status || ord.status || 'pending').toLowerCase();
                  const paymentStatus = (ord.payment_status || 'pending').toLowerCase();
                  const items = Array.isArray(ord.items) ? ord.items : [];
                  const total = Number(ord.total || ord.total_amount || ord.subtotal || 0);

                  return (
                    <React.Fragment key={ord.id || orderNum || idx}>
                      <tr className="hover:bg-slate-50/70 transition-colors group">
                        {/* Order ID & Date */}
                        <td className="py-3.5 px-4 font-mono">
                          <div className="flex items-center gap-1.5 font-bold text-slate-900">
                            <span>#{orderNum}</span>
                            <button
                              type="button"
                              onClick={() => handleCopy(orderNum, ord.id)}
                              className="text-slate-400 hover:text-amber-600 cursor-pointer"
                              title="Copy order number"
                            >
                              {copiedId === ord.id ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                          <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3 text-slate-400" /> {dateStr}
                          </div>
                        </td>

                        {/* Customer Details */}
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">
                            {ord.buyer_name || ord.buyerName || 'Valued Customer'}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-xs">
                            {ord.buyer_email || ord.buyerEmail}
                          </div>
                          {ord.buyer_phone && (
                            <div className="text-[10px] text-slate-400 font-mono">{ord.buyer_phone}</div>
                          )}
                        </td>

                        {/* Items Summary */}
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => setExpandedOrderId(isExpanded ? null : ord.id)}
                            className="text-left font-medium text-slate-700 hover:text-amber-700 flex items-center gap-1 cursor-pointer"
                          >
                            <span>
                              {items.length > 0
                                ? `${items[0]?.name || items[0]?.product_name || 'Specimen'}${
                                    items.length > 1 ? ` +${items.length - 1} more` : ''
                                  }`
                                : '1 Crystal Specimen'}
                            </span>
                            {isExpanded ? (
                              <ChevronDown className="w-3 h-3 text-slate-400" />
                            ) : (
                              <ChevronRight className="w-3 h-3 text-slate-400" />
                            )}
                          </button>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {items.length} item{items.length === 1 ? '' : 's'}
                          </div>
                        </td>

                        {/* Payment Status & Method */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider ${
                              paymentStatus === 'paid'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : paymentStatus === 'failed'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {paymentStatus}
                          </span>
                          <div className="text-[10px] text-slate-400 uppercase font-mono mt-0.5">
                            {ord.payment_method || 'Razorpay'}
                          </div>
                        </td>

                        {/* Total Amount */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="font-bold text-amber-700 font-mono text-sm">
                            ₹{total.toLocaleString('en-IN')}
                          </div>
                        </td>

                        {/* Fulfillment Status */}
                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider ${
                              status === 'delivered'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : ['processing', 'paid', 'confirmed', 'packed'].includes(status)
                                ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                : ['cancelled', 'refunded'].includes(status)
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {ord.order_status || ord.status || 'Pending'}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setExpandedOrderId(isExpanded ? null : ord.id)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors cursor-pointer"
                              title="Toggle Items View"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {onOpenOrderStatus && (
                              <button
                                type="button"
                                onClick={() => onOpenOrderStatus(ord)}
                                className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-amber-600 hover:text-white text-slate-700 font-semibold text-xs border border-slate-200 hover:border-amber-600 transition-all cursor-pointer shadow-xs"
                              >
                                Update Status
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Expandable Order Details Row */}
                      {isExpanded && (
                        <tr className="bg-slate-50/80">
                          <td colSpan={7} className="p-4 border-b border-slate-200">
                            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                <span className="font-bold text-xs uppercase tracking-wider text-slate-800">
                                  Order Item Details &amp; Logistics Tracking
                                </span>
                                <span className="font-mono text-xs text-slate-500">
                                  Ref: #{orderNum}
                                </span>
                              </div>

                              {/* Items list */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                {items.map((item, itemIdx) => (
                                  <div
                                    key={itemIdx}
                                    className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center gap-3"
                                  >
                                    {item.image && (
                                      <img
                                        src={item.image}
                                        alt={item.name}
                                        className="w-12 h-12 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                                      />
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <div className="font-semibold text-slate-900 truncate">
                                        {item.name || item.product_name || 'Specimen'}
                                      </div>
                                      <div className="text-[10px] text-slate-500">
                                        Qty: {item.quantity || 1} • {item.variantLabel || 'Standard'}
                                      </div>
                                      <div className="font-mono font-bold text-amber-700 text-xs mt-0.5">
                                        ₹{Number(item.unitPrice || item.price || 0).toLocaleString('en-IN')}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {/* Shipping address & payment identifiers */}
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-[11px]">
                                <div>
                                  <span className="text-[10px] uppercase font-mono text-slate-400 block">Shipping Address</span>
                                  <div className="text-slate-700 mt-0.5">
                                    {typeof ord.shipping_address === 'string'
                                      ? ord.shipping_address
                                      : ord.shipping_address
                                      ? Object.values(ord.shipping_address).filter(Boolean).join(', ')
                                      : 'No address recorded'}
                                  </div>
                                </div>
                                <div>
                                  <span className="text-[10px] uppercase font-mono text-slate-400 block">Payment Gateway</span>
                                  <div className="text-slate-700 font-mono mt-0.5">
                                    Method: {ord.payment_method || 'Razorpay'}<br/>
                                    Order ID: {ord.razorpay_order_id || 'N/A'}<br/>
                                    Payment ID: {ord.razorpay_payment_id || 'N/A'}
                                  </div>
                                </div>
                                <div>
                                  <span className="text-[10px] uppercase font-mono text-slate-400 block">Logistics Partner</span>
                                  <div className="text-slate-700 font-mono mt-0.5">
                                    Carrier: {ord.carrier || ord.delivery_partner_name || 'Vedic Insured Logistics'}<br/>
                                    AWB: {ord.tracking_number || ord.awb_code || 'Pending Dispatch'}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

