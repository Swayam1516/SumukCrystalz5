'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import confetti from 'canvas-confetti';
import LuxuryInvoiceModal from '../../../components/LuxuryInvoiceModal';
import { useAuthStore } from '../../../store/useAuth';
import {
  CheckCircle2,
  ShieldCheck,
  Package,
  Truck,
  Sparkles,
  Award,
  ArrowRight,
  Clock,
  Printer,
  FileText,
  CreditCard,
  MapPin,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';

export default function OrderSuccessPage() {
  const { id } = useParams();
  const { token } = useAuthStore();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);

  const apiBase = process.env.NEXT_PUBLIC_API_BASE || '';

  useEffect(() => {
    try {
      const count = 120;
      const defaults = {
        origin: { y: 0.6 },
        colors: ['#E8C97K', '#D4AF37', '#9333EA', '#10B981', '#FFFFFF'],
      };

      function fire(particleRatio, opts) {
        confetti({
          ...defaults,
          ...opts,
          particleCount: Math.floor(count * particleRatio),
        });
      }

      fire(0.25, { spread: 26, startVelocity: 55 });
      fire(0.2, { spread: 60 });
      fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
      fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
      fire(0.1, { spread: 120, startVelocity: 45 });
    } catch (e) {}

    if (!id) return;
    fetch(`${apiBase}/api/checkout/orders/${id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) setOrder(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load order:', err);
        setLoading(false);
      });
  }, [id, apiBase, token]);

  const shipping = order?.shippingAddress || order?.shipping_address || {};
  const shippingAddress = {
    fullName: shipping.fullName || shipping.full_name || order?.buyer_name || '',
    email: order?.buyer_email || shipping.email || '',
    phone: shipping.phone || order?.buyer_phone || '',
    line1: shipping.line1 || shipping.address_line_1 || '',
    line2: shipping.line2 || shipping.address_line_2 || '',
    city: shipping.city || '',
    state: shipping.state || '',
    postalCode: shipping.postalCode || shipping.pincode || '',
    country: shipping.country || 'India',
  };
  const orderItems = order?.order_items || order?.items || [];
  const subtotal = Number(order?.subtotal ?? 0);
  const deliveryFee = Number(order?.delivery_fee ?? order?.shipping_fee ?? 0);
  const totalPaid = Number(order?.total_amount ?? order?.total ?? subtotal + deliveryFee);
  const paymentVerified = ['paid', 'verified'].includes(String(order?.payment_status || order?.status || '').toLowerCase());

  return (
    <div className="min-h-screen pb-36 bg-[#FAF7F2] text-[#1A1612]">
      {/* Background radial glow */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 space-y-10">
        {/* Celebration Header */}
        <div className="text-center space-y-4">
          <div className="relative inline-block">
            <div className="w-20 h-20 rounded-full bg-emerald-100 border-2 border-emerald-600 text-emerald-700 flex items-center justify-center mx-auto shadow-lg">
              <CheckCircle2 className="w-10 h-10 text-emerald-700" />
            </div>
            <div className="absolute -top-1 -right-1">
              <Sparkles className="w-6 h-6 text-[#8C6208]" />
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#14532D] border border-[#052E16] text-white text-[11px] font-mono uppercase tracking-[0.2em] font-bold shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
            <span>{paymentVerified ? 'PAYMENT VERIFIED • ORDER CONFIRMED' : 'ORDER RECEIPT LOADED'}</span>
          </div>

          <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-[#111827] tracking-wide">
            Your Order Has Been Confirmed!
          </h1>
          <p className="text-sm sm:text-base text-[#3F3A34] font-medium max-w-xl mx-auto leading-relaxed font-sans-ui">
            Thank you for your order. Your purchase has been securely registered and payment has been verified.
          </p>
        </div>

        {/* Order Stepper Card */}
        <div className="p-6 sm:p-8 rounded-[28px] bg-gradient-to-b from-[#140E20] to-[#0A0712] border border-amber-500/25 shadow-2xl space-y-6 text-white">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-white/10 gap-3">
            <div>
              <p className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">Order Number &amp; Date</p>
              <p className="font-mono text-sm font-bold text-amber-300">
                {order?.order_number || id}
                {order?.created_at && (
                  <span className="text-xs font-normal text-neutral-400 ml-2">
                    ({new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })})
                  </span>
                )}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">
                Payment Gateway Reference
              </p>
              <p className="font-mono text-xs font-bold text-emerald-400 flex items-center gap-1.5 sm:justify-end">
                <CreditCard className="w-3.5 h-3.5" />
                <span>{order?.razorpay_payment_id || 'Unavailable'}</span>
              </p>
            </div>
          </div>

          {/* 4-Step Consecration Timeline */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-1.5">
              <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold flex items-center justify-center mx-auto">
                ✓
              </div>
              <p className="font-bold text-xs text-white">Payment Verified</p>
              <p className="text-[10px] text-emerald-400 font-mono">256-Bit Encrypted</p>
            </div>

            <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-center space-y-1.5 shadow-[0_0_20px_rgba(212,175,55,0.15)]">
              <div className="w-7 h-7 rounded-full bg-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-center mx-auto animate-pulse">
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <p className="font-bold text-xs text-amber-200">Sacred Cleansing</p>
              <p className="text-[10px] text-amber-300 font-mono">In Chamber</p>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 text-center space-y-1.5">
              <div className="w-7 h-7 rounded-full bg-white/5 text-neutral-400 text-xs font-bold flex items-center justify-center mx-auto">
                <Package className="w-3.5 h-3.5" />
              </div>
              <p className="font-semibold text-xs text-neutral-300">Armored Packaging</p>
              <p className="text-[10px] text-neutral-500 font-mono">Sealed with Wax</p>
            </div>

            <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/10 text-center space-y-1.5">
              <div className="w-7 h-7 rounded-full bg-white/5 text-neutral-400 text-xs font-bold flex items-center justify-center mx-auto">
                <Truck className="w-3.5 h-3.5" />
              </div>
              <p className="font-semibold text-xs text-neutral-300">Insured Transit</p>
              <p className="text-[10px] text-neutral-500 font-mono">Bluedart Secure</p>
            </div>
          </div>
        </div>

        {/* Specimen Breakdown & Delivery Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Specimen Details */}
          <div className="lg:col-span-7 space-y-4">
            <div className="p-6 sm:p-7 rounded-[28px] bg-[#090812]/90 backdrop-blur-xl border border-amber-500/25 shadow-xl space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-white/10">
                <div className="flex items-center gap-2 text-[#E8C97K]">
                  <Award className="w-5 h-5" />
                  <h3 className="font-serif text-lg font-bold text-white">Purchased Items</h3>
                </div>
                <span className="text-[11px] font-mono text-amber-300 font-bold">
                  {orderItems.length} Item(s)
                </span>
              </div>

              {/* Items */}
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {orderItems.length === 0 ? (
                  <p className="text-xs text-neutral-400 py-4">No purchased items were found on this order.</p>
                ) : orderItems.map((item, idx) => {
                  const itemName = item.product_name || item.name || item.title;
                  const variant = item.variant_label || item.variantLabel || '';
                  const quantity = Number(item.quantity || 1);
                  const unitPrice = Number(item.price || item.unit_price || item.unitPrice || 0);
                  return (
                  <div
                    key={item.id || idx}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white/[0.02] border border-white/10"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-neutral-900 border border-amber-500/20 flex items-center justify-center text-amber-400 flex-shrink-0">
                        <Sparkles className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-xs font-serif font-bold text-white line-clamp-1">{itemName}</p>
                        <p className="text-[10px] font-mono text-amber-300/80">
                          Qty: {quantity}{variant ? ` • ${variant}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-bold text-amber-300">
                      ₹{(unitPrice * quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                  );
                })}
              </div>

              {/* Financial Breakdown */}
              <div className="space-y-2 pt-4 border-t border-white/10 text-xs text-neutral-300">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-mono">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Fee</span>
                  <span className="font-mono text-emerald-400">
                    {deliveryFee === 0 ? 'COMPLIMENTARY (₹0)' : `₹${deliveryFee.toLocaleString('en-IN')}`}
                  </span>
                </div>
                <div className="flex justify-between pt-3 border-t border-white/10 text-sm font-bold text-white">
                  <span className="font-serif">Total Paid</span>
                  <span className="font-mono text-xl text-[#E8C97K]">₹{totalPaid.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Armored Delivery Destination & Invoicing */}
          <div className="lg:col-span-5 space-y-4">
            {/* Delivery Destination */}
            <div className="p-6 rounded-[28px] bg-[#090812]/90 backdrop-blur-xl border border-amber-500/25 shadow-xl space-y-4">
              <div className="flex items-center gap-2 text-amber-400 pb-2 border-b border-white/10">
                <MapPin className="w-4 h-4" />
                <h4 className="font-serif text-sm font-bold text-white">Armored Delivery Destination</h4>
              </div>

              <div className="space-y-1.5 text-xs text-neutral-300 leading-relaxed">
                <p className="font-bold text-white text-sm">{shippingAddress.fullName || 'Customer'}</p>
                <p className="font-mono text-[11px] text-neutral-400">
                  {shippingAddress.email || order?.buyer_email || ''}{shippingAddress.phone ? ` • ${shippingAddress.phone}` : ''}
                </p>
                <p className="text-neutral-400 pt-1">
                  {shippingAddress.line1}{shippingAddress.line2 ? ` ${shippingAddress.line2}` : ''}<br />
                  {shippingAddress.city}, {shippingAddress.state} — {shippingAddress.postalCode}<br />
                  {shippingAddress.country}
                </p>
                <p className="pt-2 text-[11px]">
                  Courier: {order?.courier_name || 'Awaiting dispatch assignment'}<br />
                  Tracking ID: {order?.tracking_number || 'Awaiting dispatch assignment'}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-500/[0.06] border border-amber-500/20 text-[11px] text-neutral-300 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                <span>
                  Armored packaging includes tamper-evident seal and 100% loss/theft transit insurance.
                </span>
              </div>
            </div>

            {/* Quick Action Button: Invoice */}
            <button
              type="button"
              onClick={() => setIsInvoiceOpen(true)}
              className="w-full py-4 px-5 rounded-2xl bg-[#1A1612] hover:bg-[#2C241E] border border-amber-500/50 text-amber-300 font-bold text-xs font-mono uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Download Tax Invoice &amp; Certificate</span>
            </button>
          </div>
        </div>

        {/* Bottom Actions Bar (Cleared above floating Assistant widget) */}
        <div className="relative z-20 flex flex-col sm:flex-row items-center justify-center gap-4 pt-6 pb-8 border-t border-[#1A1612]/10">
          <Link
            href="/account?tab=tracking"
            className="w-full sm:w-auto px-8 py-4 rounded-full bg-[#1A1612] hover:bg-black text-[#F3E5AB] font-bold uppercase tracking-[0.16em] text-xs shadow-xl transition-all flex items-center justify-center gap-2 border border-amber-500/40"
          >
            <Truck className="w-4 h-4 text-amber-300" />
            <span>Track My Order</span>
          </Link>

          <Link
            href="/shop"
            className="w-full sm:w-auto px-8 py-4 rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 text-black font-bold uppercase tracking-[0.16em] text-xs shadow-[0_4px_25px_rgba(212,175,55,0.35)] hover:scale-[1.01] hover:brightness-110 transition-all flex items-center justify-center gap-2"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <button
            type="button"
            onClick={() => setIsInvoiceOpen(true)}
            className="w-full sm:w-auto px-6 py-4 rounded-full bg-white hover:bg-stone-100 border border-[#1A1612]/20 text-[#1A1612] text-xs font-bold font-mono uppercase tracking-wider transition flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          >
            <Printer className="w-4 h-4 text-[#8C6208]" />
            <span>Print Tax Invoice</span>
          </button>
        </div>
      </div>

      {/* Official Tax Invoice & Provenance Certificate Modal */}
      {order && (
        <LuxuryInvoiceModal
          order={order}
          isOpen={isInvoiceOpen}
          onClose={() => setIsInvoiceOpen(false)}
        />
      )}
    </div>
  );
}
