'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Star, Trash2 } from 'lucide-react';
import { AdminShell } from '@/components/admin-shell';
import { useAuth, useToast } from '@/components/providers';

interface AdminReviewRow {
  id: number;
  appId: number;
  appName: string;
  authorName: string;
  rating: number;
  title: string;
  content: string;
  status: string;
  createdAt: string;
  reports: Array<{ id: number; reason: string; status: string }>;
}

export default function AdminReviewsPage() {
  const { idToken, sessionUser } = useAuth();
  const { toast } = useToast();
  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);
  const [apps, setApps] = useState<Array<{ id: number; name: string }>>([]);
  const [appFilter, setAppFilter] = useState('all');
  const [ratingFilter, setRatingFilter] = useState('all');

  const loadReviews = useCallback(async () => {
    if (!idToken) return;
    const res = await fetch('/api/admin/reviews', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      setReviews(data.reviews ?? []);
      setApps(data.apps ?? []);
    }
  }, [idToken]);

  useEffect(() => {
    if (!idToken || sessionUser?.role !== 'admin') return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadReviews();
    });
    return () => {
      active = false;
    };
  }, [idToken, sessionUser?.role, loadReviews]);

  const setStatus = async (reviewId: number, status: string) => {
    if (!idToken) return;
    const res = await fetch('/api/admin/reviews', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ reviewId, status }),
    });
    if (res.ok) {
      setReviews((prev) =>
        prev.map((r) => (r.id === reviewId ? { ...r, status } : r))
      );
      toast(`Review marked ${status}.`);
    }
  };

  const deleteReview = async (reviewId: number) => {
    if (!idToken) return;
    if (!window.confirm('Permanently delete this review?')) return;
    const res = await fetch(`/api/admin/reviews?id=${reviewId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (res.ok) {
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      toast('Review deleted.');
    }
  };

  const filtered = reviews.filter((r) => {
    if (appFilter !== 'all' && String(r.appId) !== appFilter) return false;
    if (ratingFilter !== 'all' && String(r.rating) !== ratingFilter) return false;
    return true;
  });

  return (
    <AdminShell title="Reviews Moderation">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Reviews &amp; Reports</h2>
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              Approve, hide, reject, or inspect reported community reviews.
            </p>
          </div>
          <div className="flex gap-2">
            <select
              value={appFilter}
              onChange={(e) => setAppFilter(e.target.value)}
              aria-label="Filter by application"
              className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3 py-2 text-xs"
            >
              <option value="all">All Apps</option>
              {apps.map((a) => (
                <option key={a.id} value={String(a.id)}>
                  {a.name}
                </option>
              ))}
            </select>
            <select
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value)}
              aria-label="Filter by rating"
              className="rounded-xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3 py-2 text-xs"
            >
              <option value="all">All Ratings</option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={String(n)}>
                  {n} Stars
                </option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-12 text-center">
            <p className="text-sm text-[#475569] dark:text-[#9CA3AF]">
              No reviews match the current filter.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-5 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {rev.authorName}
                    </span>
                    <span>·</span>
                    <span className="text-[#0284C7] dark:text-[#7DD3FC]">{rev.appName}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-[#38BDF8] text-[#38BDF8]" />
                      {rev.rating}/5
                    </span>
                    <span>·</span>
                    <span className="uppercase text-[11px] font-medium">
                      {rev.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setStatus(rev.id, 'approved')}
                      className="rounded-lg border border-[#C7DCF2] dark:border-[#343944] px-2.5 py-1 text-xs hover:border-emerald-500 cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus(rev.id, 'hidden')}
                      className="rounded-lg border border-[#C7DCF2] dark:border-[#343944] px-2.5 py-1 text-xs hover:border-amber-500 cursor-pointer"
                    >
                      Hide
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus(rev.id, 'rejected')}
                      className="rounded-lg border border-[#C7DCF2] dark:border-[#343944] px-2.5 py-1 text-xs hover:border-rose-500 cursor-pointer"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteReview(rev.id)}
                      aria-label="Delete review"
                      className="p-1.5 text-[#475569] hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {rev.title ? <p className="text-sm font-semibold">{rev.title}</p> : null}
                <p className="text-sm text-[#475569] dark:text-[#9CA3AF]">
                  {rev.content}
                </p>

                {rev.reports.length > 0 ? (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 p-3 text-xs text-rose-700 dark:text-rose-300">
                    Reported ({rev.reports.length}):{' '}
                    {rev.reports.map((rep) => rep.reason).join(' | ')}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
