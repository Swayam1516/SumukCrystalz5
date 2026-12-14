'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Sparkles,
  Clock,
  Star,
  MessageCircle,
  ShieldCheck,
  Calendar,
  Truck,
} from 'lucide-react';
import CoverFlowMediaImage from './CoverFlowMediaImage';
import { getSupabaseDeliverySettings, getSupabaseTestimonials } from '../../lib/supabase';
import { useAuthStore } from '../../store/useAuth';

function parseTierNumericPrice(tier, fallbackPrice) {
  if (tier?.numericPrice && !isNaN(Number(tier.numericPrice))) return Number(tier.numericPrice);
  const raw = String(tier?.price || '');
  const match = raw.replace(/,/g, '').match(/\d+/);
  if (match) return Number(match[0]);
  return fallbackPrice !== null && fallbackPrice !== undefined && !isNaN(Number(fallbackPrice))
    ? Number(fallbackPrice)
    : 0;
}

/**
 * Interactive Service Booking Drawer (Framer Motion shared-layout slide-over)
 * Syncs live store_settings, customer testimonials, and WhatsApp consultation booking.
 */
export default function ServiceBookingDrawer({ service, onClose }) {
  const { user } = useAuthStore();
  const [selectedTierIndex, setSelectedTierIndex] = useState(0);
  const [storeSettings, setStoreSettings] = useState(null);
  const [testimonials, setTestimonials] = useState([]);
  const [bookingForm, setBookingForm] = useState({
    name: '',
    email: '',
    contact: '',
    preferredDate: '',
    sessionType: 'Online Video / WhatsApp Consultation',
    notes: '',
  });

  useEffect(() => {
    if (!service) return;
    setSelectedTierIndex(0);

    if (user) {
      setBookingForm((prev) => ({
        ...prev,
        name: prev.name || user.fullName || user.name || '',
        email: prev.email || user.email || '',
        contact: prev.contact || user.phone || '',
      }));
    }

    let mounted = true;
    Promise.all([
      getSupabaseDeliverySettings().catch(() => null),
      getSupabaseTestimonials().catch(() => []),
    ]).then(([settings, tList]) => {
      if (!mounted) return;
      if (settings) setStoreSettings(settings);
      if (Array.isArray(tList)) {
        const lowerTitle = (service.title || service.name || '').toLowerCase();
        const matching = tList.filter((t) => {
          const cat = (t.category || '').toLowerCase();
          const desc = (t.description || '').toLowerCase();
          return (
            cat.includes('service') ||
            cat.includes('consultation') ||
            (lowerTitle && desc.includes(lowerTitle.split(' ')[0]))
          );
        });
        setTestimonials((matching.length > 0 ? matching : tList).slice(0, 3));
      }
    });

    return () => {
      mounted = false;
    };
  }, [service, user]);

  useEffect(() => {
    if (!service) return;
    const onEsc = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [service, onClose]);

  if (!service) return null;

  const tiers = Array.isArray(service.pricingTiers) ? service.pricingTiers : [];
  const activeTier = tiers[selectedTierIndex] || null;
  const sessionAmount = parseTierNumericPrice(activeTier, service.price);
  const isContactPricing =
    (service.price === null || service.price === undefined) && sessionAmount <= 0;

  const whatsAppHref = (() => {
    const msg = encodeURIComponent(
      `*Service Consultation Request* ✨\n\n*Service:* ${service.title || service.name}\n*Option:* ${
        activeTier?.name || service.duration || 'Standard'
      } (${activeTier?.price || service.priceDisplay || 'Contact for Pricing'})\n*Customer Name:* ${
        bookingForm.name || 'Customer'
      }\n*Contact:* ${bookingForm.contact || 'Provided in chat'}\n*Preferred Date:* ${
        bookingForm.preferredDate || 'Flexible'
      }\n*Session Mode:* ${bookingForm.sessionType}\n*Notes:* ${bookingForm.notes || 'None'}`
    );
    return `https://wa.me/919111716355?text=${msg}`;
  })();

  return (
    <AnimatePresence>
      <motion.div
        key="service-drawer-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex justify-end select-text"
      >
        <motion.aside
          key="service-drawer-panel"
          layoutId={`service-drawer-${service.id}`}
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', stiffness: 280, damping: 30 }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-2xl h-full overflow-y-auto bg-[#FDFBF7] border-l border-[#D4AF37]/40 shadow-2xl p-5 sm:p-8 space-y-6"
        >
          {/* Close Header */}
          <div className="flex items-center justify-between border-b border-[#EAE3D5] pb-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-mono font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Holistic Consultation Booking</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-stone-100 hover:bg-stone-200 text-stone-700 flex items-center justify-center transition cursor-pointer"
              aria-label="Close service drawer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Service Hero Info */}
          <div className="flex flex-col sm:flex-row gap-5 items-start">
            <div className="w-full sm:w-44 h-44 rounded-2xl overflow-hidden border border-[#EAE3D5] flex-shrink-0">
              <CoverFlowMediaImage
                src={service.image_url || service.image}
                fallbackSrc="/assets/services/crystal-therapy.png"
                alt={service.title || service.name}
              />
            </div>

            <div className="space-y-2.5 flex-1">
              <h3 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1F1A15] leading-snug">
                {service.title || service.name}
              </h3>
              <p className="text-xs sm:text-sm text-[#5C5245] leading-relaxed">
                {service.description}
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-mono font-bold">
                  {isContactPricing
                    ? 'Contact for Pricing'
                    : service.priceDisplay || `₹${sessionAmount.toLocaleString('en-IN')}`}
                </span>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white border border-stone-200 text-stone-700 text-xs font-mono">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  <span>{service.duration || '45 mins • Online/In-Person'}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Dynamic Store Settings Status */}
          <div className="p-3.5 rounded-2xl bg-white border border-[#EAE3D5] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-emerald-800 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Online Session Delivery Fee: ₹0 (Zero Logistics Charge)</span>
            </div>
            {storeSettings && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-700 text-[10px] font-mono font-semibold">
                <Truck className="w-3 h-3 text-amber-600" />
                {storeSettings.delivery_charges_enabled === false
                  ? 'Free Storewide Delivery Active'
                  : `Store Kit Delivery: ₹${Number(storeSettings.delivery_charge_amount ?? 80)}`}
              </span>
            )}
          </div>

          {/* Pricing Tiers (if any) */}
          {tiers.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-stone-700">
                Select Consultation Option
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {tiers.map((tier, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedTierIndex(idx)}
                    className={`p-3.5 rounded-2xl border text-left transition cursor-pointer space-y-1 ${
                      selectedTierIndex === idx
                        ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/30'
                        : 'bg-white border-stone-200 hover:border-amber-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif font-bold text-sm text-stone-900">{tier.name}</span>
                      <span className="font-mono text-xs font-bold text-amber-800">{tier.price}</span>
                    </div>
                    {tier.details && <p className="text-[11px] text-stone-600">{tier.details}</p>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Customer Testimonials for Service */}
          {testimonials.length > 0 && (
            <div className="space-y-2.5">
              <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-stone-700">
                Verified Customer Feedback
              </h4>
              <div className="grid grid-cols-1 gap-2.5">
                {testimonials.map((t, i) => (
                  <div
                    key={t.id || i}
                    className="p-3.5 rounded-2xl bg-white border border-[#EAE3D5] flex items-start gap-3"
                  >
                    {t.photo_url ? (
                      <img
                        src={t.photo_url}
                        alt={t.customer_name}
                        className="w-10 h-10 rounded-full object-cover border border-amber-200 flex-shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-800 font-serif font-bold text-sm flex items-center justify-center flex-shrink-0">
                        {(t.customer_name || 'C').slice(0, 1)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-stone-900">{t.customer_name}</span>
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: Number(t.rating || 5) }).map((_, sIdx) => (
                            <Star key={sIdx} className="w-3 h-3 text-amber-500 fill-amber-500" />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-stone-600 leading-relaxed line-clamp-3">
                        &ldquo;{t.description}&rdquo;
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* WhatsApp Consultation Inquiry Flow */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              window.open(whatsAppHref, '_blank', 'noopener,noreferrer');
            }}
            className="p-5 rounded-3xl bg-white border border-[#EAE3D5] space-y-3.5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-stone-900 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-amber-600" />
                <span>Book Session</span>
              </span>
              <span className="text-xs font-mono font-bold text-amber-800">
                {sessionAmount > 0 ? `₹${sessionAmount.toLocaleString('en-IN')}` : 'Custom Quote'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                placeholder="Customer Full Name"
                value={bookingForm.name}
                onChange={(e) => setBookingForm((f) => ({ ...f, name: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-amber-500"
              />
              <input
                type="email"
                placeholder="Customer Email"
                value={bookingForm.email}
                onChange={(e) => setBookingForm((f) => ({ ...f, email: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-amber-500"
              />
              <input
                type="tel"
                placeholder="WhatsApp / Phone Number"
                value={bookingForm.contact}
                onChange={(e) => setBookingForm((f) => ({ ...f, contact: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-amber-500"
              />
              <input
                type="date"
                value={bookingForm.preferredDate}
                onChange={(e) => setBookingForm((f) => ({ ...f, preferredDate: e.target.value }))}
                className="px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-amber-500"
              />
            </div>

            <select
              value={bookingForm.sessionType}
              onChange={(e) => setBookingForm((f) => ({ ...f, sessionType: e.target.value }))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-xs text-stone-900 bg-white focus:outline-none focus:border-amber-500"
            >
              <option value="Online Video / WhatsApp Consultation">Online Video / WhatsApp Consultation</option>
              <option value="In-Person Pune Sanctuary Visit">In-Person Pune Sanctuary Visit</option>
              <option value="Remote Energy Healing & Voice Note">Remote Energy Healing &amp; Voice Note</option>
            </select>

            <textarea
              rows={2}
              placeholder="Share your intention, birth details (if numerology), or questions..."
              value={bookingForm.notes}
              onChange={(e) => setBookingForm((f) => ({ ...f, notes: e.target.value }))}
              className="w-full px-3.5 py-2 rounded-xl border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-amber-500 resize-none"
            />

            <div className="pt-1">
              <a
                href={whatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Inquiry</span>
              </a>
            </div>
          </form>
        </motion.aside>
      </motion.div>
    </AnimatePresence>
  );
}

