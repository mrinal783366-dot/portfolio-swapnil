export interface RatingInput {
  rating: number;
}

export interface RatingDistributionItem {
  stars: number;
  count: number;
  percentage: number;
}

export interface RatingSummary {
  averageRating: number;
  totalReviews: number;
  distribution: RatingDistributionItem[];
}

export function calculateRatingSummary(reviews: RatingInput[]): RatingSummary {
  const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  let validCount = 0;

  for (const r of reviews) {
    if (r.rating >= 1 && r.rating <= 5 && Number.isInteger(r.rating)) {
      counts[r.rating] += 1;
      sum += r.rating;
      validCount += 1;
    }
  }

  const averageRating =
    validCount === 0 ? 0 : Math.round((sum / validCount) * 10) / 10;

  const distribution: RatingDistributionItem[] = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: counts[stars],
    percentage:
      validCount === 0 ? 0 : Math.round((counts[stars] / validCount) * 100),
  }));

  return {
    averageRating,
    totalReviews: validCount,
    distribution,
  };
}

export interface FilterableApp {
  id: number;
  name: string;
  shortDescription: string;
  categorySlug: string | null;
  platforms: string[];
  featured: boolean;
  sortOrder: number;
  createdAt: string | Date;
  reviewCount: number;
  averageRating: number;
}

export interface AppFilterOptions {
  query?: string;
  categorySlug?: string;
  platform?: string;
  sort?: 'featured' | 'latest' | 'popular';
}

export function filterAndSortApps<T extends FilterableApp>(
  items: T[],
  options: AppFilterOptions
): T[] {
  const q = (options.query ?? '').trim().toLowerCase();
  const cat = (options.categorySlug ?? '').trim().toLowerCase();
  const plat = (options.platform ?? '').trim().toLowerCase();
  const sort = options.sort ?? 'featured';

  const filtered = items.filter((item) => {
    if (q) {
      const matchesQuery =
        item.name.toLowerCase().includes(q) ||
        item.shortDescription.toLowerCase().includes(q);
      if (!matchesQuery) return false;
    }
    if (cat && cat !== 'all') {
      if ((item.categorySlug ?? '').toLowerCase() !== cat) return false;
    }
    if (plat && plat !== 'all') {
      const hasPlat = item.platforms.some((p) => p.toLowerCase() === plat);
      if (!hasPlat) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (sort === 'latest') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (sort === 'popular') {
      if (b.reviewCount !== a.reviewCount) return b.reviewCount - a.reviewCount;
      return b.averageRating - a.averageRating;
    }
    // featured default
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.id - b.id;
  });
}

export interface AnalyticsEventRecord {
  eventName: string;
  pagePath: string;
  appId?: number | null;
  socialId?: number | null;
  sessionIdentifier?: string | null;
  deviceCategory?: string | null;
  createdAt: Date | string;
}

export interface DailyMetricPoint {
  date: string;
  pageViews: number;
  downloads: number;
  socialClicks: number;
}

export interface AnalyticsSummary {
  totalPageViews: number;
  uniqueVisitors: number;
  downloadClicks: number;
  socialClicks: number;
  contactSubmissions: number;
  newsletterSubscriptions: number;
  dailySeries: DailyMetricPoint[];
  topPages: Array<{ path: string; views: number }>;
  deviceBreakdown: Array<{ device: string; count: number; percentage: number }>;
}

export function aggregateAnalytics(
  events: AnalyticsEventRecord[],
  days = 14,
  now: Date = new Date()
): AnalyticsSummary {
  const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const dailyMap = new Map<string, DailyMetricPoint>();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, { date: key, pageViews: 0, downloads: 0, socialClicks: 0 });
  }

  let totalPageViews = 0;
  let downloadClicks = 0;
  let socialClicks = 0;
  let contactSubmissions = 0;
  let newsletterSubscriptions = 0;
  const sessions = new Set<string>();
  const pageCounts = new Map<string, number>();
  const deviceCounts = new Map<string, number>();

  for (const ev of events) {
    const dt = new Date(ev.createdAt);
    if (Number.isNaN(dt.getTime()) || dt < cutoff) continue;

    if (ev.sessionIdentifier) {
      sessions.add(ev.sessionIdentifier);
    }

    const dayKey = dt.toISOString().slice(0, 10);
    const bucket = dailyMap.get(dayKey);

    if (ev.eventName === 'page_view' || ev.eventName === 'app_view') {
      totalPageViews += 1;
      if (bucket) bucket.pageViews += 1;
      const path = ev.pagePath || '/';
      pageCounts.set(path, (pageCounts.get(path) ?? 0) + 1);
      const dev = ev.deviceCategory || 'desktop';
      deviceCounts.set(dev, (deviceCounts.get(dev) ?? 0) + 1);
    } else if (ev.eventName === 'download_click') {
      downloadClicks += 1;
      if (bucket) bucket.downloads += 1;
    } else if (ev.eventName === 'social_click') {
      socialClicks += 1;
      if (bucket) bucket.socialClicks += 1;
    } else if (ev.eventName === 'contact_submit') {
      contactSubmissions += 1;
    } else if (ev.eventName === 'newsletter_subscribe') {
      newsletterSubscriptions += 1;
    }
  }

  const topPages = Array.from(pageCounts.entries())
    .map(([path, views]) => ({ path, views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 8);

  const totalDeviceEvents = Array.from(deviceCounts.values()).reduce(
    (acc, n) => acc + n,
    0
  );
  const deviceBreakdown = ['desktop', 'mobile', 'tablet'].map((device) => {
    const count = deviceCounts.get(device) ?? 0;
    return {
      device,
      count,
      percentage:
        totalDeviceEvents === 0
          ? 0
          : Math.round((count / totalDeviceEvents) * 100),
    };
  });

  return {
    totalPageViews,
    uniqueVisitors: sessions.size,
    downloadClicks,
    socialClicks,
    contactSubmissions,
    newsletterSubscriptions,
    dailySeries: Array.from(dailyMap.values()),
    topPages,
    deviceBreakdown,
  };
}

export function isAdminEmailAllowed(
  email: string | undefined | null,
  configuredEnv: string | undefined
): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  const configured = (configuredEnv ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (configured.length > 0) {
    return configured.includes(normalized);
  }
  // Fallback default owner email for initial workspace bootstrap
  return normalized === 'mrinal783366@gmail.com';
}
