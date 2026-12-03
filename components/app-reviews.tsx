'use client';

import React, { useMemo, useState } from 'react';
import { Flag, Star, ThumbsUp } from 'lucide-react';
import { useToast } from './providers';
import { RatingSummary } from '@/lib/portfolio-logic';

export interface ReviewItem {
  id: number;
  userId?: number | null;
  authorName: string;
  authorAvatarUrl: string | null;
  rating: number;
  title: string | null;
  content: string;
  helpfulCount: number;
  createdAt: string | Date;
}

interface AppReviewsProps {
  appId: number;
  appName: string;
  initialReviews: ReviewItem[];
  initialSummary: RatingSummary;
}

export function AppReviews({
  appId,
  appName,
  initialReviews,
  initialSummary,
}: AppReviewsProps) {
  const { toast } = useToast();

  const [reviewsList, setReviewsList] = useState<ReviewItem[]>(initialReviews);
  const [sortBy, setSortBy] = useState<'helpful' | 'latest'>('helpful');

  // Form state
  const [authorName, setAuthorName] = useState('');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [votedIds, setVotedIds] = useState<number[]>([]);

  // Report modal state
  const [reportingId, setReportingId] = useState<number | null>(null);
  const [reportReason, setReportReason] = useState('');

  const sortedReviews = useMemo(() => {
    return [...reviewsList].sort((a, b) => {
      if (sortBy === 'helpful') {
        if (b.helpfulCount !== a.helpfulCount) return b.helpfulCount - a.helpfulCount;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [reviewsList, sortBy]);

  const computedSummary = useMemo(() => {
    if (reviewsList.length === 0) return initialSummary;
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sum = 0;
    for (const r of reviewsList) {
      counts[r.rating] = (counts[r.rating] ?? 0) + 1;
      sum += r.rating;
    }
    return {
      averageRating: Math.round((sum / reviewsList.length) * 10) / 10,
      totalReviews: reviewsList.length,
      distribution: [5, 4, 3, 2, 1].map((stars) => ({
        stars,
        count: counts[stars],
        percentage: Math.round((counts[stars] / reviewsList.length) * 100),
      })),
    };
  }, [reviewsList, initialSummary]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authorName.trim().length < 2) {
      toast('Please add your name before submitting.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appId, authorName, rating, title, content }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.error || 'Could not save review.', 'error');
      } else {
        setReviewsList((prev) => [data.review, ...prev]);
        toast('Thank you! Your review is now live.');
        setTitle('');
        setContent('');
        setRating(5);
      }
    } catch {
      toast('Network error saving review.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleHelpfulVote = async (reviewId: number) => {
    try {
      const res = await fetch(`/api/reviews/${reviewId}/vote`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        setReviewsList((prev) =>
          prev.map((r) =>
            r.id === reviewId ? { ...r, helpfulCount: data.helpfulCount } : r
          )
        );
        setVotedIds((prev) => [...prev, reviewId]);
      } else if (res.status === 409) {
        setVotedIds((prev) => [...prev, reviewId]);
        toast(data.error || 'You already marked this review as helpful.');
      } else {
        toast(data.error || 'Unable to register vote.', 'error');
      }
    } catch {
      toast('Unable to register vote.', 'error');
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingId) return;
    try {
      const res = await fetch(`/api/reviews/${reportingId}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reportReason }),
      });
      const data = await res.json();
      if (res.ok) {
        toast(data.message);
        setReportingId(null);
        setReportReason('');
      } else {
        toast(data.error || 'Could not submit report.', 'error');
      }
    } catch {
      toast('Network error reporting review.', 'error');
    }
  };

  return (
    <section id="reviews" className="space-y-8 pt-10 border-t border-[#C7DCF2] dark:border-[#343944]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            Ratings &amp; Reviews
          </h2>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#9CA3AF]">
Community feedback for {appName}.
          </p>
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'helpful' | 'latest')}
          aria-label="Sort reviews"
          className="rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]"
        >
          <option value="helpful">Most Helpful</option>
          <option value="latest">Latest Reviews</option>
        </select>
      </div>

      {/* Rating Summary + Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6">
        <div className="md:col-span-4 flex flex-col justify-center">
          <p className="text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
            {computedSummary.totalReviews > 0
              ? computedSummary.averageRating.toFixed(1)
              : '—'}
          </p>
          <div className="mt-2 flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-4 w-4 ${
                  star <= Math.round(computedSummary.averageRating)
                    ? 'fill-[#38BDF8] text-[#38BDF8]'
                    : 'text-[#C7DCF2] dark:text-[#343944]'
                }`}
              />
            ))}
          </div>
          <p className="mt-2 text-xs text-[#475569] dark:text-[#9CA3AF] tabular-nums">
            Based on {computedSummary.totalReviews} verified{' '}
            {computedSummary.totalReviews === 1 ? 'review' : 'reviews'}
          </p>
        </div>

        <div className="md:col-span-8 space-y-2">
          {computedSummary.distribution.map((row) => (
            <div key={row.stars} className="flex items-center gap-3 text-xs">
              <span className="w-10 text-right font-medium text-[#475569] dark:text-[#9CA3AF] tabular-nums">
                {row.stars} star
              </span>
              <div className="flex-1 h-2 rounded-full bg-[#E0EEFC] dark:bg-[#343944] overflow-hidden">
                <div
                  className="h-full bg-[#38BDF8] transition-all"
                  style={{ width: `${row.percentage}%` }}
                />
              </div>
              <span className="w-10 text-right text-[#475569] dark:text-[#9CA3AF] tabular-nums">
                {row.percentage}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Write / Edit Review Form */}
      <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6">
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div>
            <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Share your experience with {appName}
            </h3>
            <p className="text-sm text-[#475569] dark:text-[#9CA3AF] mt-1">
              No account needed. Reviews are public and moderated for spam.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="review-author" className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                Your name
              </label>
              <input
                id="review-author"
                type="text"
                required
                maxLength={160}
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="How should we credit you?"
                className="w-full rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </div>
            <div>
              <label htmlFor="review-title" className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
                Headline (optional)
              </label>
              <input
                id="review-title"
                type="text"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Summarize your impression"
                className="w-full rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#475569] dark:text-[#9CA3AF]">
              Your rating:
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setRating(num)}
                  aria-label={`Rate ${num} stars`}
                  className="p-1 cursor-pointer"
                >
                  <Star
                    className={`h-5 w-5 ${
                      num <= rating
                        ? 'fill-[#38BDF8] text-[#38BDF8]'
                        : 'text-[#C7DCF2] dark:text-[#343944]'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="review-content" className="block text-xs font-medium text-[#475569] dark:text-[#9CA3AF] mb-1">
              Review
            </label>
            <textarea
              id="review-content"
              required
              rows={3}
              maxLength={2000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What works well? How do you use it in your workflow?"
              className="w-full rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] px-3.5 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-3d-blue rounded-lg px-5 py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Saving...' : 'Submit Review'}
          </button>
        </form>
      </div>

      {/* Reviews List */}
      {sortedReviews.length === 0 ? (
        <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#1E2026] p-8 text-center">
          <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
            No reviews yet for {appName}.
          </p>
          <p className="mt-1 text-xs text-[#475569] dark:text-[#9CA3AF]">
            Be the first to share honest feedback — no account needed.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {sortedReviews.map((review) => {
            return (
              <article
                key={review.id}
                className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#475569] dark:text-[#9CA3AF]">
                      <span className="font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                        {review.authorName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <time>
                        {new Date(review.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
                      </time>
                    </div>
                    <div className="mt-1 flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-3.5 w-3.5 ${
                            s <= review.rating
                              ? 'fill-[#38BDF8] text-[#38BDF8]'
                              : 'text-[#C7DCF2] dark:text-[#343944]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleHelpfulVote(review.id)}
                      disabled={votedIds.includes(review.id)}
                      aria-label={`Mark review by ${review.authorName} helpful`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#C7DCF2] dark:border-[#343944] px-2.5 py-1 text-xs text-[#475569] dark:text-[#9CA3AF] hover:border-[#38BDF8] hover:text-[#0F172A] dark:hover:text-white cursor-pointer tabular-nums disabled:opacity-60 disabled:cursor-default"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      Helpful ({review.helpfulCount})
                    </button>

                    <button
                      type="button"
                      onClick={() => setReportingId(review.id)}
                      aria-label={`Report review by ${review.authorName}`}
                      className="p-1.5 text-[#475569] hover:text-rose-500 cursor-pointer"
                    >
                      <Flag className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {review.title ? (
                  <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {review.title}
                  </h4>
                ) : null}
                <p className="text-sm leading-relaxed text-[#475569] dark:text-[#9CA3AF]">
                  {review.content}
                </p>
              </article>
            );
          })}
        </div>
      )}

      {/* Report Modal */}
      {reportingId ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report review"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
        >
          <form
            onSubmit={handleReportSubmit}
            className="w-full max-w-md rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4"
          >
            <h3 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Report review
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              Describe why this review violates community guidelines (spam, abuse, or off-topic).
            </p>
            <textarea
              required
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Reason for reporting..."
              className="w-full rounded-lg border border-[#C7DCF2] dark:border-[#343944] bg-[#EEF6FF] dark:bg-[#181A1F] p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportingId(null)}
                className="rounded-lg border border-[#C7DCF2] dark:border-[#343944] px-4 py-2 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn-3d-blue rounded-lg px-4 py-2 text-xs font-semibold"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}
