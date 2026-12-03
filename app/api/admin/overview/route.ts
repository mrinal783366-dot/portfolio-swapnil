import { NextRequest, NextResponse } from 'next/server';
import { APPWRITE_COLLECTIONS, cmsListAll } from '@/src/db/cms-store';
import { requireAdmin } from '@/lib/auth-server';
import { aggregateAnalytics, calculateRatingSummary } from '@/lib/portfolio-logic';

const timeOf = (value: unknown) => {
  const time = value ? new Date(value as string | Date).getTime() : 0;
  return Number.isNaN(time) ? 0 : time;
};

export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  const daysParam = Number(req.nextUrl.searchParams.get('days') ?? '14');
  const days = [1, 7, 14, 30, 90].includes(daysParam) ? daysParam : 14;

  try {
    const [
      allApps,
      allSocials,
      allReviews,
      allMessages,
      allSubscribers,
      allPosts,
      allEvents,
      recentAudit,
    ] = await Promise.all([
      cmsListAll(APPWRITE_COLLECTIONS.apps),
      cmsListAll(APPWRITE_COLLECTIONS.socialAccounts),
      cmsListAll(APPWRITE_COLLECTIONS.reviews),
      cmsListAll(APPWRITE_COLLECTIONS.contactMessages),
      cmsListAll(APPWRITE_COLLECTIONS.newsletterSubscribers),
      cmsListAll(APPWRITE_COLLECTIONS.blogPosts),
      cmsListAll(APPWRITE_COLLECTIONS.analyticsEvents),
      cmsListAll(APPWRITE_COLLECTIONS.auditLogs),
    ]);

    const approvedReviews = allReviews.filter((r) => r.status === 'approved');
    const ratingSummary = calculateRatingSummary(
      approvedReviews.map((r) => ({ rating: Number(r.rating) }))
    );
    const analytics = aggregateAnalytics(allEvents as never, days);

    const appCounts = new Map<number, { views: number; downloads: number }>();
    for (const ev of allEvents) {
      if (!ev.appId) continue;
      const cur = appCounts.get(ev.appId) ?? { views: 0, downloads: 0 };
      if (ev.eventName === 'app_view') cur.views += 1;
      if (ev.eventName === 'download_click') cur.downloads += 1;
      appCounts.set(ev.appId, cur);
    }

    const appMap = new Map(allApps.map((a) => [a.id, a]));
    const popularApps = Array.from(appCounts.entries())
      .map(([appId, stats]) => ({
        appId,
        name: appMap.get(appId)?.name ?? `App #${appId}`,
        slug: appMap.get(appId)?.slug ?? '',
        views: stats.views,
        downloads: stats.downloads,
      }))
      .sort((a, b) => b.views + b.downloads - (a.views + a.downloads))
      .slice(0, 6);

    const socialCounts = new Map<number, number>();
    for (const ev of allEvents) {
      if (ev.eventName === 'social_click' && ev.socialId) {
        socialCounts.set(ev.socialId, (socialCounts.get(ev.socialId) ?? 0) + 1);
      }
    }
    const socialMap = new Map(allSocials.map((s) => [s.id, s]));
    const popularSocials = Array.from(socialCounts.entries())
      .map(([socialId, clicks]) => ({
        socialId,
        platform: socialMap.get(socialId)?.platform ?? 'Social',
        title: socialMap.get(socialId)?.title ?? '',
        clicks,
      }))
      .sort((a, b) => b.clicks - a.clicks)
      .slice(0, 6);

    return NextResponse.json({
      kpis: {
        totalApps: allApps.filter((a) => !a.isProjectOnly).length,
        totalProjects: allApps.length,
        totalDownloads: analytics.downloadClicks,
        totalReviews: allReviews.length,
        averageRating: ratingSummary.averageRating,
        totalMessages: allMessages.length,
        unreadMessages: allMessages.filter((m) => !m.isRead).length,
        activeSubscribers: allSubscribers.filter((s) => s.status === 'active').length,
        totalBlogPosts: allPosts.length,
        totalSocials: allSocials.length,
        pageViews: analytics.totalPageViews,
        uniqueVisitors: analytics.uniqueVisitors,
      },
      analytics,
      popularApps,
      popularSocials,
      recentAudit: recentAudit
        .sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt))
        .slice(0, 12),
    });
  } catch (err) {
    console.error('Admin overview failed:', err);
    return NextResponse.json({ error: 'Failed to load admin overview' }, { status: 500 });
  }
}
