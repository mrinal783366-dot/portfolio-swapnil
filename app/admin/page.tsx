'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AdminShell } from '@/components/admin-shell';
import { AdminAnalyticsCharts } from '@/components/admin-analytics-charts';
import { useAuth } from '@/components/providers';
import { AnalyticsSummary } from '@/lib/portfolio-logic';

interface OverviewResponse {
  kpis: {
    totalApps: number;
    totalProjects: number;
    totalDownloads: number;
    totalReviews: number;
    averageRating: number;
    totalMessages: number;
    unreadMessages: number;
    activeSubscribers: number;
    totalBlogPosts: number;
    totalSocials: number;
    pageViews: number;
    uniqueVisitors: number;
  };
  analytics: AnalyticsSummary;
  popularApps: Array<{ appId: number; name: string; views: number; downloads: number }>;
  popularSocials: Array<{ socialId: number; platform: string; title: string; clicks: number }>;
  recentAudit: Array<{
    id: number;
    actorEmail: string;
    action: string;
    entityType: string;
    details: string;
    createdAt: string;
  }>;
}

export default function AdminOverviewPage() {
  const { idToken, sessionUser } = useAuth();
  const [days, setDays] = useState(14);
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!idToken || sessionUser?.role !== 'admin') return;
    let active = true;
    fetch(`/api/admin/overview?days=${days}`, {
      headers: { Authorization: `Bearer ${idToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active && json) setData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [idToken, sessionUser?.role, days]);

  return (
    <AdminShell title="Overview">
      {loading || !data ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-24 rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                Platform Overview
              </h2>
              <p className="text-xs text-[#475569] dark:text-[#9CA3AF] mt-0.5">
                Live operational metrics from PostgreSQL.
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              {[
                { label: 'Today', val: 1 },
                { label: '7d', val: 7 },
                { label: '14d', val: 14 },
                { label: '30d', val: 30 },
                { label: '90d', val: 90 },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => {
                    setLoading(true);
                    setDays(opt.val);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                    days === opt.val
                      ? 'bg-[#0F172A] text-white dark:bg-[#F1F5F9] dark:text-[#181A1F]'
                      : 'bg-white dark:bg-[#22252B] border border-[#C7DCF2] dark:border-[#343944] text-[#475569] dark:text-[#9CA3AF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* KPI Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Published Apps & Projects', val: data.kpis.totalProjects, href: '/admin/apps' },
              { label: 'Page Views', val: data.kpis.pageViews, href: '/admin/analytics' },
              { label: 'Unique Visitors', val: data.kpis.uniqueVisitors, href: '/admin/analytics' },
              { label: 'Download Clicks', val: data.kpis.totalDownloads, href: '/admin/analytics' },
              {
                label: 'Unread / Total Messages',
                val: `${data.kpis.unreadMessages} / ${data.kpis.totalMessages}`,
                href: '/admin/messages',
              },
              {
                label: 'Reviews (Avg Rating)',
                val: `${data.kpis.totalReviews} (${data.kpis.averageRating.toFixed(1)})`,
                href: '/admin/reviews',
              },
              { label: 'Active Subscribers', val: data.kpis.activeSubscribers, href: '/admin/newsletter' },
              { label: 'Blog Posts', val: data.kpis.totalBlogPosts, href: '/admin/blog' },
            ].map((kpi) => (
              <Link
                key={kpi.label}
                href={kpi.href}
                className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-5 hover:border-[#38BDF8] transition-colors"
              >
                <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                  {kpi.label}
                </p>
                <p className="mt-2 text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  {kpi.val}
                </p>
              </Link>
            ))}
          </div>

          <AdminAnalyticsCharts
            analytics={data.analytics}
            popularApps={data.popularApps}
            popularSocials={data.popularSocials}
          />

          {/* Recent Admin Audit Log */}
          <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Recent Administrative Activity
            </h3>
            {data.recentAudit.length === 0 ? (
              <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                No administrative mutations logged yet.
              </p>
            ) : (
              <div className="divide-y divide-[#C7DCF2] dark:divide-[#343944] text-xs">
                {data.recentAudit.map((entry) => (
                  <div
                    key={entry.id}
                    className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-mono font-semibold text-[#0284C7] dark:text-[#7DD3FC]">
                        {entry.action}
                      </span>{' '}
                      <span className="text-[#0F172A] dark:text-[#F1F5F9]">
                        {entry.details || entry.entityType}
                      </span>
                    </div>
                    <span className="text-[#475569] dark:text-[#9CA3AF] tabular-nums">
                      {entry.actorEmail} ·{' '}
                      {new Date(entry.createdAt).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
