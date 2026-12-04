'use client';

import React, { useState } from 'react';
import { X, ShoppingBag, Truck, Check, AlertCircle, Save, Clock, Package } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuthStore, hasValidBackendJwt } from '../store/useAuth';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || '';

export default function OrderStatusModal({
  order = null,
  onClose,
  onSaveSuccess,
}) {
  if (!order) return null;

  const { token } = useAuthStore();
  const [status, setStatus] = useState(order.order_status || order.status || 'pending');
  const [carrier, setCarrier] = useState(order.carrier || order.delivery_partner_name || '');
  const [trackingNumber, setTrackingNumber] = useState(order.tracking_number || order.awb_code || order.trackingNumber || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const items = Array.isArray(order.items) ? order.items : [];
  const totalAmount = Number(order.total || order.total_amount || order.subtotal || 0);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const orderId = order.id || order._id;
      const nowIso = new Date().toISOString();

      // 1. Update Supabase directly (using valid orders table columns)
      if (orderId) {
        const { error: updErr } = await supabase
          .from('orders')
          .update({
            status,
            order_status: status,
            carrier: carrier.trim() || null,
            delivery_partner_name: carrier.trim() || null,
            tracking_number: trackingNumber.trim() || null,
            awb_code: trackingNumber.trim() || null,
            updated_at: nowIso,
            ...(status === 'confirmed' ? { confirmed_at: nowIso } : {}),
            ...(status === 'delivered' ? { delivered_at: nowIso } : {}),
            ...(status === 'shipped' || status === 'dispatched' ? { dispatched_at: nowIso } : {}),
            ...(status === 'cancelled' ? { cancelled_at: nowIso } : {}),
          })
          .eq('id', orderId);

        if (updErr) {
          throw new Error(updErr.message || 'Failed to update order status in Supabase.');
        }
      }

      // 2. Also sync backend API only when a valid backend JWT is present
      if (API_BASE && orderId && hasValidBackendJwt(token)) {
        try {
          await fetch(`${API_BASE}/api/admin/orders/${orderId}/status`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ status, carrier: carrier.trim(), trackingNumber: trackingNumber.trim() }),
          }).catch(() => {});
        } catch (_) {}
      }

      const updated = {
        ...order,
        status,
        order_status: status,
        carrier: carrier.trim(),
        delivery_partner_name: carrier.trim(),
        tracking_number: trackingNumber.trim(),
        awb_code: trackingNumber.trim(),
      };

      onSaveSuccess(updated);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update order status');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="max-w-xl w-full bg-white border border-slate-200 rounded-3xl p-6 space-y-5 shadow-2xl animate-in fade-in my-auto text-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-purple-50 text-purple-700 border border-purple-200">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-serif font-bold text-slate-900">
                Order #{order.order_number || order.orderId || 'ORD-001'}
              </h3>
              <p className="text-xs text-slate-500">
                {order.buyer_name || order.buyerName || 'Valued Customer'} • {order.buyer_email || order.buyerEmail}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Order Details Breakdown */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="text-slate-500 font-medium">Order Total</span>
            <span className="text-base font-bold text-slate-900">
              ₹{totalAmount.toLocaleString('en-IN')}
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-slate-500 font-medium block">Purchased Specimens:</span>
            {items.length === 0 ? (
              <span className="text-slate-400 italic">Standard Crystal Specimen Masterwork</span>
            ) : (
              items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-slate-700 font-medium">
                  <span>{item.quantity || 1}x {item.name || item.product_name || 'Crystal'}</span>
                  <span>₹{Number(item.price || 0).toLocaleString('en-IN')}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Form Controls */}
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 block">
              Fulfillment Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-amber-500 cursor-pointer"
            >
              <option value="pending">Pending Review</option>
              <option value="confirmed">Payment Confirmed</option>
              <option value="processing">Consecration &amp; Packing (Processing)</option>
              <option value="shipped">Dispatched &amp; In Transit (Shipped)</option>
              <option value="delivered">Delivered to Customer</option>
              <option value="cancelled">Cancelled &amp; Refunded</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Logistics Carrier
              </label>
              <input
                type="text"
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                placeholder="BlueDart, DTDC, Delhivery..."
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 block">
                Airway Bill (AWB) / Tracking #
              </label>
              <input
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="BLUEDART-89472910..."
                className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs shadow-md shadow-amber-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Updating...' : 'Save Fulfillment Status'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
