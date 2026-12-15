'use client';

import React, { useEffect, useState, useMemo } from 'react';
import {
  Star,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  Loader2,
  Search,
  ShieldCheck,
  MessageSquare,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  getAdminProductReviews,
  updateAdminProductReviewStatus,
  deleteAdminProductReview,
} from '../lib/supabase';

const STATUS_BADGE_MAP = {
  pending: {
    label: 'Pending Approval',
    cls: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: Clock,
  },
  approved: {
    label: 'Approved',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  rejected: {
    label: 'Rejected',
    cls: 'bg-rose-50 text-rose-700 border-rose-200',
    icon: XCircle,
  },
};

export default function AdminFeedbacksManager({ products = [], orders = [], onToast }) {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [lightboxImage, setLightboxImage] = useState(null);
  const [schemaNotice, setSchemaNotice] = useState('');

  const loadReviews = async () => {
    setLoading(true);
    setSchemaNotice('');
    try {
      const list = await getAdminProductReviews(products, orders);
      setReviews(list);
    } catch (err) {
      setSchemaNotice(
        err?.message ||
          'Unable to load reviews table. Run supabase-indexes-and-sync-fix.sql in Supabase SQL Editor.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, [products?.length, orders?.length]);

  const counts = useMemo(() => {
    return {
      all: reviews.length,
      pending: reviews.filter((r) => r.status === 'pending').length,
      approved: reviews.filter((r) => r.status === 'approved').length,
      rejected: reviews.filter((r) => r.status === 'rejected').length,
    };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          String(r.productName || '').toLowerCase().includes(q) ||
          String(r.productDisplayId || '').toLowerCase().includes(q) ||
          String(r.customerName || '').toLowerCase().includes(q) ||
          String(r.orderDisplayId || '').toLowerCase().includes(q) ||
          String(r.feedbackText || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [reviews, statusFilter, searchQuery]);

  const handleStatusChange = async (review, nextStatus) => {
    setBusyId(review.id);
    try {
      await updateAdminProductReviewStatus(review.id, nextStatus, review._sourceTable || null);
      setReviews((prev) =>
        prev.map((r) => (r.id === review.id ? { ...r, status: nextStatus } : r))
      );
      onToast?.(
        nextStatus === 'approved'
          ? `Approved feedback from "${review.customerName}" — now live on storefront.`
          : `Rejected feedback from "${review.customerName}".`,
        'success'
      );
    } catch (err) {
      onToast?.(err?.message || 'Failed to update review status.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (review) => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(`Permanently delete review from "${review.customerName}"?`)
    ) {
      return;
    }
    setBusyId(review.id);
    try {
      await deleteAdminProductReview(review.id, review._sourceTable || null);
      setReviews((prev) => prev.filter((r) => r.id !== review.id));
      onToast?.('Review deleted.', 'success');
    } catch (err) {
      onToast?.(err?.message || 'Failed to delete review.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header & Filter Bar */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-serif font-bold text-slate-900">
                Feedbacks &amp; Product Reviews Approval
              </h2>
              <p className="text-xs text-slate-500">
                Inspect verified customer feedback &amp; product photos, and approve or reject submissions before they appear live.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadReviews}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Status Filter Tabs + Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: `All (${counts.all})` },
              { id: 'pending', label: `Pending Approval (${counts.pending})` },
              { id: 'approved', label: `Approved (${counts.approved})` },
              { id: 'rejected', label: `Rejected (${counts.rejected})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                  statusFilter === tab.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product, customer, or Order ID..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>
      </div>

      {schemaNotice && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
          {schemaNotice}
        </div>
      )}

      {/* Reviews List */}
      {loading ? (
        <div className="p-12 rounded-3xl bg-white border border-slate-200 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="w-7 h-7 animate-spin text-amber-600" />
          <span className="text-xs font-medium">Loading customer feedbacks...</span>
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white border border-slate-200 text-center space-y-2 text-slate-500">
          <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">No product reviews found</p>
          <p className="text-xs">
            Verified customers with completed/delivered orders can submit product feedback with up to 3 photos from the product page.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredReviews.map((rev) => {
            const statusCfg = STATUS_BADGE_MAP[rev.status] || STATUS_BADGE_MAP.pending;
            const StatusIcon = statusCfg.icon;
            const isBusy = busyId === rev.id;

            return (
              <div
                key={rev.id}
                className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4"
              >
                {/* Top Metadata Row */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-base font-bold text-slate-900">
                        {rev.productName}
                      </h3>
                      <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                        Product ID: {rev.productDisplayId}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                      <span className="font-semibold text-slate-800 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        {rev.customerName}
                      </span>
                      <span className="font-mono text-[11px] bg-purple-50 text-purple-800 px-2 py-0.5 rounded border border-purple-200">
                        Order ID: {rev.orderDisplayId}
                      </span>
                      {rev.created_at && (
                        <span className="text-[11px] text-slate-400">
                          {new Date(rev.created_at).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Current Status Badge */}
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border self-start ${statusCfg.cls}`}
                  >
                    <StatusIcon className="w-3.5 h-3.5" />
                    <span>{statusCfg.label}</span>
                  </span>
                </div>

                {/* Star Rating + Feedback Text */}
                <div className="space-y-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= rev.rating
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-slate-300 fill-transparent'
                        }`}
                      />
                    ))}
                    <span className="text-xs font-mono font-bold text-slate-700 ml-1">
                      {rev.rating}/5
                    </span>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed bg-slate-50 p-3.5 rounded-2xl border border-slate-100">
                    {rev.feedbackText}
                  </p>
                </div>

                {/* Customer Uploaded Image Thumbnails (Click to Enlarge) */}
                {rev.imageUrls && rev.imageUrls.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 font-semibold block">
                      Customer Uploaded Photos ({rev.imageUrls.length})
                    </span>
                    <div className="flex flex-wrap gap-2.5">
                      {rev.imageUrls.map((url, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setLightboxImage(url)}
                          className="relative w-20 h-20 rounded-xl overflow-hidden border border-slate-200 hover:border-amber-500 group cursor-pointer shadow-xs"
                          title="Click to enlarge"
                        >
                          <img
                            src={url}
                            alt={`Customer photo ${idx + 1}`}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                            <ZoomIn className="w-4 h-4" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {rev.status !== 'approved' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(rev, 'approved')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>Approve</span>
                      </button>
                    )}

                    {rev.status !== 'rejected' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(rev, 'rejected')}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        <span>Reject</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(rev)}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox Image Enlarge Modal */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl max-h-[85vh] bg-white rounded-2xl overflow-hidden shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/70 text-white hover:bg-black cursor-pointer"
              aria-label="Close enlarged photo"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxImage}
              alt="Customer review photo enlarged"
              className="max-h-[82vh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}

