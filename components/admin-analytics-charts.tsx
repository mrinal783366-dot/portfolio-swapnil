'use client';

import React from 'react';
import { AnalyticsSummary } from '@/lib/portfolio-logic';

export function AdminAnalyticsCharts({
  analytics,
  popularApps,
  popularSocials,
}: {
  analytics: AnalyticsSummary;
  popularApps: Array<{ appId: number; name: string; views: number; downloads: number }>;
  popularSocials: Array<{ socialId: number; platform: string; title: string; clicks: number }>;
}) {
  const maxDaily = Math.max(
    1,
    ...analytics.dailySeries.map(
      (d) => d.pageViews + d.downloads + d.socialClicks
    )
  );

  return (
    <div className="space-y-6">
      {/* Daily Activity Bar Chart */}
      <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Traffic &amp; Engagement Timeline
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              Daily page views, download clicks, and social channel clicks.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#475569] dark:text-[#9CA3AF]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#0F172A] dark:bg-[#F1F5F9]" />
              Page Views
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#38BDF8]" />
              Downloads &amp; Socials
            </span>
          </div>
        </div>

        <div className="h-48 flex items-end gap-1.5 pt-4">
          {analytics.dailySeries.map((point) => {
            const viewH = Math.round((point.pageViews / maxDaily) * 100);
            const actionH = Math.round(
              ((point.downloads + point.socialClicks) / maxDaily) * 100
            );
            return (
              <div
                key={point.date}
                title={`${point.date}: ${point.pageViews} views, ${point.downloads} downloads, ${point.socialClicks} social clicks`}
                className="flex-1 flex flex-col items-center justify-end h-full gap-1 min-w-0"
              >
                <div className="w-full max-w-[26px] flex flex-col justify-end h-full gap-0.5">
                  {actionH > 0 ? (
                    <div
                      className="w-full rounded-t-xs bg-[#38BDF8]"
                      style={{ height: `${Math.max(4, actionH)}%` }}
                    />
                  ) : null}
                  <div
                    className="w-full rounded-xs bg-[#0F172A]/80 dark:bg-[#F1F5F9]/80"
                    style={{
                      height: `${point.pageViews > 0 ? Math.max(4, viewH) : 2}%`,
                      opacity: point.pageViews > 0 ? 1 : 0.15,
                    }}
                  />
                </div>
                <span className="text-[10px] text-[#475569] dark:text-[#9CA3AF] tabular-nums truncate w-full text-center">
                  {point.date.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Pages */}
        <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Most Visited Pages
          </h3>
          {analytics.topPages.length === 0 ? (
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              No page views recorded in this window yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {analytics.topPages.map((p) => (
                <div
                  key={p.path}
                  className="flex items-center justify-between text-xs border-b last:border-b-0 border-[#C7DCF2] dark:border-[#343944] pb-2 last:pb-0"
                >
                  <span className="font-mono text-[#0F172A] dark:text-[#F1F5F9] truncate mr-2">
                    {p.path}
                  </span>
                  <span className="tabular-nums text-[#475569] dark:text-[#9CA3AF] shrink-0">
                    {p.views}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Popular Applications */}
        <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-4">
          <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Application Views &amp; Downloads
          </h3>
          {popularApps.length === 0 ? (
            <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
              No application interactions recorded yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {popularApps.map((a) => (
                <div
                  key={a.appId}
                  className="flex items-center justify-between text-xs border-b last:border-b-0 border-[#C7DCF2] dark:border-[#343944] pb-2 last:pb-0"
                >
                  <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9] truncate mr-2">
                    {a.name}
                  </span>
                  <span className="tabular-nums text-[#475569] dark:text-[#9CA3AF] shrink-0">
                    {a.views} views · {a.downloads} dl
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Device Breakdown & Social Clicks */}
        <div className="rounded-2xl border border-[#C7DCF2] dark:border-[#343944] bg-white dark:bg-[#22252B] p-6 space-y-5">
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Device Categories
            </h3>
            <div className="space-y-2">
              {analytics.deviceBreakdown.map((dev) => (
                <div key={dev.device} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="capitalize text-[#475569] dark:text-[#9CA3AF]">
                      {dev.device}
                    </span>
                    <span className="tabular-nums font-medium">
                      {dev.percentage}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#E0EEFC] dark:bg-[#343944] overflow-hidden">
                    <div
                      className="h-full bg-[#38BDF8]"
                      style={{ width: `${dev.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#C7DCF2] dark:border-[#343944] space-y-2">
            <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Social Engagement Clicks
            </h3>
            {popularSocials.length === 0 ? (
              <p className="text-xs text-[#475569] dark:text-[#9CA3AF]">
                No social link clicks recorded yet.
              </p>
            ) : (
              popularSocials.map((s) => (
                <div key={s.socialId} className="flex justify-between text-xs">
                  <span className="truncate mr-2">
                    {s.platform} · {s.title}
                  </span>
                  <span className="tabular-nums text-[#475569] dark:text-[#9CA3AF]">
                    {s.clicks}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
