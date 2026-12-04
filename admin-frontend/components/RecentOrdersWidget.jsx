'use client';

import React from 'react';
import { ShoppingBag, Clock, CheckCircle2, AlertCircle } from 'lucide-react';

const ArrowRight = ({ className = "w-3.5 h-3.5", ...props }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

export default function RecentOrdersWidget({
  orders = [],
  onNavigate,
  onOpenOrderStatus,
}) {
  const recentList = orders.slice(0, 6);

  return (
    <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-4 h-4 text-amber-700" />
          <h3 className="text-xs font-serif font-bold text-slate-900 uppercase tracking-wider">
            Recent Customer Orders
          </h3>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="text-xs font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1 transition-colors cursor-pointer"
        >
          <span>View All ({orders.length})</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {recentList.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-400">
          No customer orders recorded in database yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {recentList.map((ord, idx) => {
            const status = (ord.status || 'pending').toLowerCase();
            const dateStr = ord.created_at || ord.createdAt ? new Date(ord.created_at || ord.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recent';
            const amount = Number(ord.total || ord.total_amount || ord.subtotal || 0);

            return (
              <div
                key={ord.id || ord.order_number || idx}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 hover:border-amber-200 hover:bg-amber-50/20 transition-colors flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-slate-900 flex items-center gap-2">
                    <span>#{ord.order_number || ord.orderId || `ORD-${idx + 1}`}</span>
                    <span className="text-[10px] font-mono text-slate-400">• {dateStr}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {ord.buyer_name || ord.buyerName || 'Valued Customer'} ({ord.buyer_email || ord.buyerEmail})
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="font-bold text-slate-900">
                      ₹{amount.toLocaleString('en-IN')}
                    </div>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase tracking-wider ${
                        status === 'delivered'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : ['processing', 'paid', 'confirmed', 'packed'].includes(status)
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : ['cancelled', 'refunded'].includes(status)
                          ? 'bg-rose-50 text-rose-700 border border-rose-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {ord.status || 'Pending'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenOrderStatus(ord)}
                    className="p-2 rounded-xl bg-white hover:bg-amber-100 text-slate-600 hover:text-amber-800 border border-slate-200 hover:border-amber-300 transition-colors cursor-pointer"
                    title="Update Status"
                  >
                    <Clock className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
