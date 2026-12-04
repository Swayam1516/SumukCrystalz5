'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  FileText,
  Download,
  Users,
  Calendar,
  ShoppingBag,
  TrendingUp,
  Search,
  CheckCircle2,
  Clock,
  Printer,
  Sparkles,
} from 'lucide-react';
import {
  generateCustomerReportPDF,
  generateDateWiseReportPDF,
  generateAllOrdersReportPDF,
} from '../lib/pdfReportEngine';

export default function CustomerReports({
  customers = [],
  orders = [],
}) {
  // Merge registered customers with any guest/checkout buyers from orders so reports always cover everyone
  const effectiveCustomers = useMemo(() => {
    const map = new Map();
    (customers || []).forEach((c, i) => {
      const key = (c.email || c.phone || c.id || `c-${i}`).toLowerCase();
      map.set(key, c);
    });
    (orders || []).forEach((o, i) => {
      const email = (o.buyer_email || o.buyerEmail || '').toLowerCase().trim();
      const phone = (o.buyer_phone || o.buyerPhone || '').trim();
      const key = email || phone || (o.user_id ? String(o.user_id) : `ord-cust-${i}`);
      if (!map.has(key)) {
        map.set(key, {
          id: o.user_id || key,
          full_name: o.buyer_name || o.buyerName || 'Customer',
          email: o.buyer_email || o.buyerEmail || '',
          phone: o.buyer_phone || o.buyerPhone || '',
          shipping_address: o.shipping_address || o.shippingAddress || {},
          created_at: o.created_at || o.createdAt,
        });
      }
    });
    return Array.from(map.values());
  }, [customers, orders]);

  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [reportStartDate, setReportStartDate] = useState('');
  const [reportEndDate, setReportEndDate] = useState('');
  const [reportPreset, setReportPreset] = useState('thisMonth');

  useEffect(() => {
    if (!selectedCustomerId && effectiveCustomers.length > 0) {
      setSelectedCustomerId(effectiveCustomers[0].id);
    }
  }, [effectiveCustomers, selectedCustomerId]);

  const selectedCustomer =
    effectiveCustomers.find((c) => String(c.id) === String(selectedCustomerId)) ||
    effectiveCustomers[0] ||
    null;

  // Find orders for selected customer
  const customerOrders = orders.filter((o) => {
    if (!selectedCustomer) return false;
    const cId = selectedCustomer.id;
    const cEmail = (selectedCustomer.email || '').toLowerCase().trim();
    const cPhone = (selectedCustomer.phone || '').replace(/\D/g, '');

    const oUserId = o.user_id;
    const oEmail = (o.buyer_email || o.buyerEmail || '').toLowerCase().trim();
    const oPhone = (o.buyer_phone || o.buyerPhone || '').replace(/\D/g, '');

    if (cId && oUserId && String(cId) === String(oUserId)) return true;
    if (cEmail && oEmail && cEmail === oEmail) return true;
    if (cPhone && oPhone && cPhone === oPhone) return true;
    return false;
  });

  const handleDownloadCustomerReport = () => {
    if (selectedCustomer) {
      generateCustomerReportPDF(selectedCustomer, customerOrders);
    }
  };

  const handleDownloadDateWiseReport = () => {
    if (reportPreset === 'custom' && reportStartDate && reportEndDate) {
      const start = new Date(reportStartDate + 'T00:00:00+05:30');
      const end = new Date(reportEndDate + 'T23:59:59.999+05:30');
      const filtered = orders.filter((o) => {
        const d = new Date(o.created_at || o.createdAt);
        return d >= start && d <= end;
      });
      generateDateWiseReportPDF(filtered, {
        startDate: start,
        endDate: end,
        datePreset: `${reportStartDate} to ${reportEndDate}`,
      });
    } else {
      // Calculate timezone-independent IST preset range
      const now = new Date();
      const todayIST = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(now);
      const [y, m, d] = todayIST.split('-').map(Number);
      const shiftDaysIST = (delta) => new Date(Date.UTC(y, m - 1, d + delta)).toISOString().slice(0, 10);

      let start = null;
      const end = new Date(`${todayIST}T23:59:59.999+05:30`);
      let label = 'All Time';

      if (reportPreset === 'today') {
        start = new Date(`${todayIST}T00:00:00+05:30`);
        label = 'Today';
      } else if (reportPreset === 'last7') {
        start = new Date(`${shiftDaysIST(-6)}T00:00:00+05:30`);
        label = 'Last 7 Days';
      } else if (reportPreset === 'last30') {
        start = new Date(`${shiftDaysIST(-29)}T00:00:00+05:30`);
        label = 'Last 30 Days';
      } else if (reportPreset === 'thisMonth') {
        const firstDay = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-01`;
        start = new Date(`${firstDay}T00:00:00+05:30`);
        label = 'This Month';
      }

      const filtered = start
        ? orders.filter((o) => {
            const d = new Date(o.created_at || o.createdAt);
            return d >= start && d <= end;
          })
        : orders;

      generateDateWiseReportPDF(filtered, {
        startDate: start,
        endDate: end,
        datePreset: label,
      });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div>
        <h2 className="text-xl font-serif font-bold text-slate-900 flex items-center gap-2">
          <FileText className="w-5 h-5 text-amber-600" />
          Customer Reports &amp; Financial Dossiers
        </h2>
        <p className="text-xs text-slate-500">
          Export official business reports, customer order histories, and periodic date-wise audit PDFs.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* CARD 1: INDIVIDUAL CUSTOMER DOSSIER */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-slate-900">
                1. Individual Customer Report
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Generate an official customer dossier including contact information, lifetime spending, and complete order history.
              </p>
            </div>

            <div className="pt-2">
              <label className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider block mb-1">
                Select Customer
              </label>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:border-amber-500"
              >
                {effectiveCustomers.length === 0 ? (
                  <option value="">No customers found</option>
                ) : (
                  effectiveCustomers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.full_name || c.fullName || 'Customer'} — {c.email || c.phone || String(c.id || '').slice(0, 8)}
                    </option>
                  ))
                )}
              </select>
            </div>

            {selectedCustomer && (
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-1">
                <div className="font-semibold text-slate-900 truncate">
                  {selectedCustomer.full_name || selectedCustomer.fullName}
                </div>
                <div className="text-[11px] text-slate-500 truncate">{selectedCustomer.email}</div>
                <div className="text-[11px] font-mono text-amber-700 font-bold">
                  {customerOrders.length} order{customerOrders.length === 1 ? '' : 's'} on record
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleDownloadCustomerReport}
            disabled={!selectedCustomer}
            className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Customer Report (PDF)</span>
          </button>
        </div>

        {/* CARD 2: DATE-WISE ORDERS REPORT */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shadow-xs">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-slate-900">
                2. Date-Wise Order Report
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Generate an audit ledger of all orders placed during a specific date or custom date range with total revenue reconciliation.
              </p>
            </div>

            <div className="pt-2 space-y-2">
              <label className="text-[11px] font-semibold text-slate-700 uppercase tracking-wider block">
                Select Timeframe
              </label>
              <select
                value={reportPreset}
                onChange={(e) => setReportPreset(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-none focus:border-amber-500"
              >
                <option value="today">Today</option>
                <option value="last7">Last 7 Days</option>
                <option value="last30">Last 30 Days</option>
                <option value="thisMonth">This Month</option>
                <option value="custom">Custom Date Range</option>
              </select>

              {reportPreset === 'custom' && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-mono">From Date</span>
                    <input
                      type="date"
                      value={reportStartDate}
                      onChange={(e) => setReportStartDate(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-mono">To Date</span>
                    <input
                      type="date"
                      value={reportEndDate}
                      onChange={(e) => setReportEndDate(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-mono"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadDateWiseReport}
            className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Date-Wise Report (PDF)</span>
          </button>
        </div>

        {/* CARD 3: MASTER ALL-ORDERS REPORT */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shadow-xs">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-slate-900">
                3. All Orders Master Ledger
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Download the complete lifetime ledger of all customer orders in the database for comprehensive business audits.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Total Lifetime Orders:</span>
                <span className="font-bold font-mono text-slate-900">{orders.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Gross Vault Value:</span>
                <span className="font-bold font-mono text-amber-700">
                  ₹{orders.reduce((sum, o) => sum + Number(o.total || o.total_amount || o.subtotal || 0), 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="text-[10px] text-slate-400 font-mono pt-1 border-t border-slate-200">
                Includes all historical orders from live Supabase database.
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => generateAllOrdersReportPDF(orders)}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download All Orders Report (PDF)</span>
          </button>
        </div>
      </div>
    </div>
  );
}

