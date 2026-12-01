'use client';

import React, { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { AdminAnalyticsCharts } from '@/components/admin-analytics-charts';
import { useAuth } from '@/components/providers';
import { AnalyticsSummary } from '@/lib/portfolio-logic';

interface AnalyticsOverviewResponse {
  kpis: {
    pageViews: number;
    uniqueVisitors: number;
    totalDownloads: number;
    totalReviews: number;
    activeSubscribers: number;
    totalSocials: number;
  };
  analytics: AnalyticsSummary;
  popularApps: Array<{ appId: number; name: string; views: number; downloads: number }>;
  popularSocials: Array<{ socialId: number; platform: string; title: string; clicks: number }>;
}

export default function AdminAnalyticsPage() {
  const { idToken, sessionUser } = useAuth();
  const [days, setDays] = useState(14);
  const [data, setData] = useState<AnalyticsOverviewResponse | null>(null);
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
    <AdminShell title="Analytics">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Traffic &amp; Engagement Analytics
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF] mt-0.5">
              First-party privacy-respecting telemetry stored in PostgreSQL.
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

        {loading || !data ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-24 rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Page Views', value: data.kpis.pageViews },
                { label: 'Unique Visitors', value: data.kpis.uniqueVisitors },
                { label: 'Download Clicks', value: data.kpis.totalDownloads },
                { label: 'Social Clicks', value: data.analytics.socialClicks },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-5"
                >
                  <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                    {stat.label}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            <AdminAnalyticsCharts
              analytics={data.analytics}
              popularApps={data.popularApps}
              popularSocials={data.popularSocials}
            />
          </>
        )}
      </div>
    </AdminShell>
  );
}
