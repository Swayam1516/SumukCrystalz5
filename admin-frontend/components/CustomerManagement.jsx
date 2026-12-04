'use client';

import React, { useState, useMemo } from 'react';
import {
  Users,
  Search,
  Download,
  Eye,
  X,
  Phone,
  Mail,
  Calendar,
  MapPin,
  ShoppingBag,
  Clock,
  Sparkles,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Truck,
  Copy,
  Check,
  Crown,
  ExternalLink,
  Filter,
} from 'lucide-react';
import { generateCustomerReportPDF, generateAllOrdersReportPDF } from '../lib/pdfReportEngine';

export default function CustomerManagement({
  customers = [],
  orders = [],
  onRefresh,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'vip' | 'repeat' | 'recent'
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  // Helper to copy text to clipboard
  const handleCopy = (text, id) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  // Map each customer to their actual orders from the database
  const enrichedCustomers = useMemo(() => {
    return customers.map((c) => {
      const cEmail = (c.email || '').toLowerCase().trim();
      const cPhone = (c.phone || '').replace(/\D/g, '');
      const cId = c.id;

      // Match orders by user_id, email, or phone
      const custOrders = orders.filter((o) => {
        const oUserId = o.user_id;
        const oEmail = (o.buyer_email || o.buyerEmail || '').toLowerCase().trim();
        const oPhone = (o.buyer_phone || o.buyerPhone || '').replace(/\D/g, '');

        if (cId && oUserId && String(cId) === String(oUserId)) return true;
        if (cEmail && oEmail && cEmail === oEmail) return true;
        if (cPhone && oPhone && cPhone === oPhone) return true;
        return false;
      });

      // Sort customer orders newest first
      custOrders.sort((a, b) => {
        const dateA = new Date(a.created_at || a.createdAt || 0);
        const dateB = new Date(b.created_at || b.createdAt || 0);
        return dateB - dateA;
      });

      const totalSpent = custOrders.reduce((sum, o) => {
        const status = (o.status || o.payment_status || '').toLowerCase();
        if (!['cancelled', 'failed'].includes(status)) {
          return sum + Number(o.total || o.total_amount || o.subtotal || 0);
        }
        return sum;
      }, 0);

      const latestOrder = custOrders[0] || null;
      const latestOrderDate = latestOrder ? (latestOrder.created_at || latestOrder.createdAt) : null;
      const isVIP = totalSpent >= 5000 || custOrders.length >= 3;

      return {
        ...c,
        matchedOrders: custOrders,
        computedTotalOrders: custOrders.length > 0 ? custOrders.length : Number(c.total_orders || 0),
        computedTotalSpent: totalSpent > 0 ? totalSpent : Number(c.total_spent || 0),
        latestOrderDate,
        isVIP,
      };
    });
  }, [customers, orders]);

  // Filter and search customers
  const filteredCustomers = useMemo(() => {
    return enrichedCustomers.filter((c) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (c.full_name || c.fullName || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.phone || '').includes(q) ||
        (c.id || '').toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (statusFilter === 'vip') return c.isVIP;
      if (statusFilter === 'repeat') return c.computedTotalOrders >= 2;
      if (statusFilter === 'recent') {
        const d = new Date(c.created_at || c.createdAt);
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        return d >= thirtyDaysAgo;
      }

      return true;
    });
  }, [enrichedCustomers, searchQuery, statusFilter]);

  // Selected customer orders
  const currentCustomerOrders = useMemo(() => {
    if (!selectedCustomer) return [];
    const found = enrichedCustomers.find((c) => c.id === selectedCustomer.id);
    return found ? found.matchedOrders : [];
  }, [selectedCustomer, enrichedCustomers]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-serif font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-amber-600" />
            Customer Management
          </h2>
          <p className="text-xs text-slate-500">
            Registered spiritual seekers, collectors, order histories, and verified dossiers.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-amber-400 text-slate-700 hover:text-amber-700 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
            >
              <span>Refresh Customers</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => generateAllOrdersReportPDF(orders)}
            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download All Orders Report</span>
          </button>
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Total Customers</div>
          <div className="text-xl font-bold font-mono text-slate-900 mt-1">{customers.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">VIP Collectors</div>
          <div className="text-xl font-bold font-mono text-purple-700 mt-1">
            {enrichedCustomers.filter((c) => c.isVIP).length}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Repeat Buyers</div>
          <div className="text-xl font-bold font-mono text-emerald-700 mt-1">
            {enrichedCustomers.filter((c) => c.computedTotalOrders >= 2).length}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Sanctuary Revenue</div>
          <div className="text-xl font-bold font-mono text-amber-700 mt-1">
            ₹{enrichedCustomers.reduce((sum, c) => sum + c.computedTotalSpent, 0).toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Search Bar & Filter Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by customer name, email address, phone number, or ID..."
            className="w-full pl-10 pr-4 py-2 text-xs rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:border-amber-500 transition-colors text-slate-900"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {[
            { id: 'all', label: 'All Customers' },
            { id: 'vip', label: 'VIP Collectors' },
            { id: 'repeat', label: 'Repeat Buyers' },
            { id: 'recent', label: 'New (Last 30 Days)' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setStatusFilter(pill.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === pill.id
                  ? 'bg-amber-100 text-amber-900 font-bold border border-amber-300'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Customers Table */}
      <div className="border border-slate-200 rounded-3xl overflow-hidden bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px]">
                <th className="py-3.5 px-4">Customer Details</th>
                <th className="py-3.5 px-4">Contact Info</th>
                <th className="py-3.5 px-4 text-center">Registration</th>
                <th className="py-3.5 px-4 text-center">Total Orders</th>
                <th className="py-3.5 px-4 text-right">Total Spent</th>
                <th className="py-3.5 px-4 text-center">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <Users className="w-10 h-10 mx-auto mb-2 opacity-30 text-slate-400" />
                    No customers match your search query.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((cust, idx) => {
                  const initials = (cust.full_name || cust.fullName || cust.name || 'C')[0]?.toUpperCase() || 'C';
                  const regDateStr = cust.created_at
                    ? new Date(cust.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
                    : 'N/A';

                  return (
                    <tr
                      key={cust.id || cust.email || idx}
                      className="hover:bg-amber-50/20 transition-colors group"
                    >
                      {/* Customer Details */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-800 font-serif font-bold text-xs flex-shrink-0 shadow-xs">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate flex items-center gap-1.5">
                              <span>{cust.full_name || cust.fullName || 'Valued Customer'}</span>
                              {cust.isVIP && (
                                <Crown className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" title="VIP Collector" />
                              )}
                            </div>
                            <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                              <span>ID: {cust.id?.slice(0, 8)}...</span>
                              <button
                                type="button"
                                onClick={() => handleCopy(cust.id, cust.id)}
                                className="text-slate-400 hover:text-amber-600 cursor-pointer"
                                title="Copy full ID"
                              >
                                {copiedId === cust.id ? <Check className="w-2.5 h-2.5 text-emerald-600" /> : <Copy className="w-2.5 h-2.5" />}
                              </button>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Contact Info */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <div className="text-slate-800 flex items-center gap-1 text-[11px] truncate max-w-xs">
                            <Mail className="w-3 h-3 text-slate-400 flex-shrink-0" />
                            <span className="truncate">{cust.email || 'No email on file'}</span>
                          </div>
                          {cust.phone && (
                            <div className="text-slate-500 font-mono text-[10px] flex items-center gap-1">
                              <Phone className="w-3 h-3 text-slate-400 flex-shrink-0" />
                              <span>{cust.phone}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Registration Date */}
                      <td className="py-3.5 px-4 text-center font-mono text-[11px] text-slate-600">
                        {regDateStr}
                      </td>

                      {/* Total Orders */}
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-slate-100 text-slate-800 border border-slate-200">
                          {cust.computedTotalOrders}
                        </span>
                      </td>

                      {/* Total Spent */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="font-bold text-amber-700 font-mono text-sm">
                          ₹{cust.computedTotalSpent.toLocaleString('en-IN')}
                        </div>
                        {cust.latestOrderDate && (
                          <div className="text-[9.5px] text-slate-400 font-mono">
                            Last: {new Date(cust.latestOrderDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        {cust.isVIP ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200">
                            VIP
                          </span>
                        ) : cust.computedTotalOrders > 0 ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Active
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600 border border-slate-200">
                            Registered
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(cust)}
                          className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-amber-600 hover:text-white text-slate-700 font-semibold text-xs border border-slate-200 hover:border-amber-600 transition-all flex items-center gap-1.5 ml-auto cursor-pointer shadow-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Profile</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* COMPLETE CUSTOMER PROFILE & ORDER HISTORY SLIDE-OVER MODAL           */}
      {/* ==================================================================== */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-end animate-in fade-in duration-200">
          <div className="w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col text-slate-900 overflow-hidden border-l border-slate-200">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-800 font-serif font-bold text-base shadow-sm">
                  {(selectedCustomer.full_name || selectedCustomer.name || 'C')[0]?.toUpperCase()}
                </div>
                <div>
                  <h3 className="font-serif font-bold text-base text-slate-900 flex items-center gap-2">
                    {selectedCustomer.full_name || selectedCustomer.fullName || 'Customer Profile'}
                    {selectedCustomer.isVIP && (
                      <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-mono font-bold">
                        VIP Collector
                      </span>
                    )}
                  </h3>
                  <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1">
                    <span>ID: {selectedCustomer.id}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(selectedCustomer.id, 'modal-id')}
                      className="text-slate-400 hover:text-amber-600 cursor-pointer"
                    >
                      {copiedId === 'modal-id' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => generateCustomerReportPDF(selectedCustomer, currentCustomerOrders)}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
                  title="Download Customer PDF Dossier"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Download Customer Report</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body - Scrollable */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Financial Snapshot */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-amber-50/40 border border-amber-200/60">
                  <div className="text-[10px] font-semibold text-amber-800 uppercase tracking-wider">Total Purchase Value</div>
                  <div className="text-lg font-bold font-mono text-amber-900 mt-0.5">
                    ₹{selectedCustomer.computedTotalSpent.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Total Orders Placed</div>
                  <div className="text-lg font-bold font-mono text-slate-800 mt-0.5">
                    {currentCustomerOrders.length}
                  </div>
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">Registered Since</div>
                  <div className="text-xs font-bold font-mono text-slate-800 mt-1">
                    {selectedCustomer.created_at
                      ? new Date(selectedCustomer.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })
                      : 'N/A'}
                  </div>
                </div>
              </div>

              {/* Customer Contact & Address Details */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
                  Customer Information &amp; Address
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Email</span>
                    <div className="font-semibold text-slate-900 truncate">{selectedCustomer.email || 'N/A'}</div>
                  </div>
                  <div>
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Phone</span>
                    <div className="font-semibold text-slate-900 font-mono">{selectedCustomer.phone || 'N/A'}</div>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Shipping Address</span>
                    <div className="font-medium text-slate-700 mt-0.5 leading-relaxed">
                      {typeof selectedCustomer.shipping_address === 'string'
                        ? selectedCustomer.shipping_address
                        : selectedCustomer.shipping_address
                        ? Object.values(selectedCustomer.shipping_address).filter(Boolean).join(', ')
                        : 'No shipping address recorded on file.'}
                    </div>
                  </div>
                </div>
              </div>

              {/* ========================================================== */}
              {/* CUSTOMER ORDER HISTORY (Priority Section)                  */}
              {/* ========================================================== */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-serif font-bold text-slate-900 flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-amber-600" />
                    Customer Order History ({currentCustomerOrders.length})
                  </h4>
                  <span className="text-[11px] text-slate-500">
                    Fetched from live Supabase orders database
                  </span>
                </div>

                {currentCustomerOrders.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-400 space-y-1">
                    <ShoppingBag className="w-8 h-8 mx-auto text-slate-300 mb-1" />
                    <div className="font-semibold text-slate-600">No Orders Placed Yet</div>
                    <p className="text-[11px] text-slate-400">This registered customer has not finalized any checkout sessions.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {currentCustomerOrders.map((ord, idx) => {
                      const isExpanded = expandedOrderId === ord.id;
                      const orderNum = ord.order_number || ord.orderId || `ORD-${idx + 1}`;
                      const orderDate = ord.created_at
                        ? new Date(ord.created_at).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true,
                          })
                        : 'Recent';

                      const status = (ord.status || ord.order_status || 'pending').toLowerCase();
                      const paymentStatus = (ord.payment_status || 'pending').toLowerCase();
                      const items = Array.isArray(ord.items) ? ord.items : [];
                      const totalAmt = Number(ord.total || ord.total_amount || ord.subtotal || 0);

                      return (
                        <div
                          key={ord.id || idx}
                          className="rounded-2xl border border-slate-200 bg-white hover:border-amber-300 transition-all shadow-xs overflow-hidden"
                        >
                          {/* Order Header Summary */}
                          <div
                            onClick={() => setExpandedOrderId(isExpanded ? null : ord.id)}
                            className="p-4 flex items-center justify-between gap-3 cursor-pointer select-none bg-slate-50/50 hover:bg-slate-50"
                          >
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2 font-mono text-xs">
                                <span className="font-bold text-slate-900">#{orderNum}</span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider ${
                                    paymentStatus === 'paid'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                                  }`}
                                >
                                  {paymentStatus}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wider ${
                                    status === 'delivered'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : 'bg-slate-100 text-slate-700 border border-slate-200'
                                  }`}
                                >
                                  {status}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {orderDate} • {items.length} item{items.length === 1 ? '' : 's'}
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              <div className="text-right">
                                <div className="font-bold font-mono text-sm text-amber-700">
                                  ₹{totalAmt.toLocaleString('en-IN')}
                                </div>
                                <div className="text-[9.5px] text-slate-400 uppercase font-mono">
                                  {ord.payment_method || 'Razorpay'}
                                </div>
                              </div>
                              <div className="text-slate-400">
                                {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                              </div>
                            </div>
                          </div>

                          {/* Expanded Order Breakdown */}
                          {isExpanded && (
                            <div className="p-4 border-t border-slate-200 space-y-4 bg-white text-xs">
                              {/* Items List */}
                              <div className="space-y-2">
                                <div className="font-bold text-[11px] text-slate-700 uppercase tracking-wider">
                                  Purchased Specimens
                                </div>
                                {items.map((item, itemIdx) => (
                                  <div
                                    key={itemIdx}
                                    className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3"
                                  >
                                    <div className="flex items-center gap-3 min-w-0">
                                      {item.image && (
                                        <img
                                          src={item.image}
                                          alt={item.name}
                                          className="w-10 h-10 rounded-lg object-cover border border-slate-200 flex-shrink-0"
                                        />
                                      )}
                                      <div className="min-w-0">
                                        <div className="font-semibold text-slate-900 truncate">
                                          {item.name || item.product_name || 'Sacred Crystal Specimen'}
                                        </div>
                                        <div className="text-[10px] text-slate-500">
                                          Variant: {item.variantLabel || item.variant || 'Standard'} • Qty: {item.quantity || 1}
                                        </div>
                                      </div>
                                    </div>
                                    <div className="text-right font-mono font-bold text-slate-800 flex-shrink-0">
                                      ₹{Number(item.unitPrice || item.price || 0).toLocaleString('en-IN')}
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {/* Order Metadata Strip */}
                              <div className="grid grid-cols-2 gap-2 text-[11px] pt-2 border-t border-slate-100">
                                <div>
                                  <span className="text-slate-400 uppercase text-[9.5px] block font-mono">Gateway Order ID</span>
                                  <span className="font-mono text-slate-700 truncate block">
                                    {ord.razorpay_order_id || 'N/A'}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-400 uppercase text-[9.5px] block font-mono">Razorpay Payment ID</span>
                                  <span className="font-mono text-slate-700 truncate block">
                                    {ord.razorpay_payment_id || 'N/A'}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-400 uppercase text-[9.5px] block font-mono">Tracking / AWB</span>
                                  <span className="font-mono text-slate-700 truncate block">
                                    {ord.tracking_number || ord.awb_code || 'Pending Dispatch'}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-slate-400 uppercase text-[9.5px] block font-mono">Shipping Carrier</span>
                                  <span className="font-mono text-slate-700 truncate block">
                                    {ord.carrier || ord.delivery_partner_name || 'Vedic Insured Logistics'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
