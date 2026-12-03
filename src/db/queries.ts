import {
  APPWRITE_COLLECTIONS,
  cmsFindOne,
  cmsListAll,
  isRemoteCmsEnabled,
  query,
  type CmsRow,
} from './cms-store';
import { isAppwriteConfigured, normalizeDocument } from '../../lib/appwrite/server';
import { calculateRatingSummary } from '../../lib/portfolio-logic';

export interface SiteNotice {
  id: string;
  title: string;
  message: string;
  type: 'notice' | 'update' | 'alert';
  linkUrl?: string;
  linkLabel?: string;
  isActive: boolean;
  createdAt: string;
}

export interface PublicSiteData {
  profile: {
    id: number;
    fullName: string;
    displayName: string;
    avatarUrl: string;
    professionalTitle: string;
    shortIntro: string;
    bio: string;
    location: string;
    contactEmail: string;
    whatsappUrl: string;
    interests: string[];
    futureGoals: string;
  };
  settings: Record<string, string>;
}

const bySort = (a: CmsRow, b: CmsRow) =>
  (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || (a.id ?? 0) - (b.id ?? 0);

const timeOf = (value: unknown): number => {
  if (!value) return 0;
  const time = new Date(value as string | Date).getTime();
  return Number.isNaN(time) ? 0 : time;
};

export function parseNoticesSetting(raw: string | undefined): SiteNotice[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((n) => n && typeof n === 'object' && typeof n.title === 'string')
      .map((n) => ({
        id: String(n.id ?? ''),
        title: String(n.title ?? ''),
        message: String(n.message ?? ''),
        type:
          n.type === 'update' || n.type === 'alert' ? n.type : ('notice' as const),
        linkUrl: typeof n.linkUrl === 'string' ? n.linkUrl : '',
        linkLabel: typeof n.linkLabel === 'string' ? n.linkLabel : '',
        isActive: n.isActive !== false,
        createdAt: String(n.createdAt ?? new Date().toISOString()),
      }));
  } catch {
    return [];
  }
}

export async function getSiteIdentity(): Promise<PublicSiteData> {
  try {
    const [profileRow, settingRows] = await Promise.all([
      cmsFindOne(APPWRITE_COLLECTIONS.profiles, 'isPrimary', true),
      cmsListAll(APPWRITE_COLLECTIONS.websiteSettings),
    ]);
    const profile =
      profileRow ?? (await cmsFindOne(APPWRITE_COLLECTIONS.profiles, 'id', 1));

    const settings: Record<string, string> = {};
    for (const row of settingRows) {
      if (typeof row.settingKey === 'string') {
        settings[row.settingKey] = String(row.settingValue ?? '');
      }
    }

    return {
      profile: {
        id: profile?.id ?? 1,
        fullName: profile?.fullName ?? 'Swapnil Biswas',
        displayName: profile?.displayName ?? 'Swapnil Biswas',
        avatarUrl:
          profile?.avatarUrl ?? '/assets/aistudio/1796146964713_b24d18a7.jpg',
        professionalTitle:
          profile?.professionalTitle ??
          'Full-Stack Engineer & Independent App Creator',
        shortIntro:
          profile?.shortIntro ??
          'Architecting thoughtful software tools and modern digital experiences.',
        bio: profile?.bio ?? '',
        location: profile?.location ?? 'Jhenidah, Bangladesh',
        contactEmail: profile?.contactEmail ?? 'swapnilbiswas282@gmail.com',
        whatsappUrl: profile?.whatsappUrl ?? '',
        interests: Array.isArray(profile?.interests) ? profile.interests : [],
        futureGoals: profile?.futureGoals ?? '',
      },
      settings,
    };
  } catch (err) {
    console.error('[cms] site identity failed:', err);
    return {
      profile: {
        id: 1,
        fullName: 'Swapnil Biswas',
        displayName: 'Swapnil Biswas',
        avatarUrl: '/assets/aistudio/1796146964713_b24d18a7.jpg',
        professionalTitle: 'Full-Stack Engineer & Independent App Creator',
        shortIntro:
          'Architecting thoughtful software tools and modern digital experiences.',
        bio: '',
        location: 'Jhenidah, Bangladesh',
        contactEmail: 'swapnilbiswas282@gmail.com',
        whatsappUrl: '',
        interests: [],
        futureGoals: '',
      },
      settings: {},
    };
  }
}

export async function getSiteNotices(activeOnly = true): Promise<SiteNotice[]> {
  const { settings } = await getSiteIdentity();
  const list = parseNoticesSetting(settings.site_notices);
  const filtered = activeOnly ? list.filter((n) => n.isActive) : list;
  return filtered.sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt));
}

export async function getPublishedAppsWithStats(options?: {
  featuredOnly?: boolean;
  includeProjects?: boolean;
  filter?: 'apps' | 'projects' | 'all';
}) {
  try {
    const [allApps, allCats, approvedReviews, allDownloads] = await Promise.all([
      cmsListAll(APPWRITE_COLLECTIONS.apps, [query.equal('isPublished', true)]),
      cmsListAll(APPWRITE_COLLECTIONS.categories),
      cmsListAll(APPWRITE_COLLECTIONS.reviews, [query.equal('status', 'approved')]),
      cmsListAll(APPWRITE_COLLECTIONS.appDownloads, [query.equal('isActive', true)]),
    ]);

    const catMap = new Map(allCats.map((c) => [c.id, c]));
    const reviewsByApp = new Map<number, Array<{ rating: number }>>();
    for (const r of approvedReviews) {
      const list = reviewsByApp.get(r.appId) ?? [];
      list.push({ rating: Number(r.rating) });
      reviewsByApp.set(r.appId, list);
    }

    const downloadsByApp = new Map<number, CmsRow[]>();
    for (const d of allDownloads.sort(bySort)) {
      const list = downloadsByApp.get(d.appId) ?? [];
      list.push(d);
      downloadsByApp.set(d.appId, list);
    }

    const mapped = allApps
      .filter((a) => (options?.featuredOnly ? a.featured : true))
      .filter((a) => {
        if (options?.filter === 'apps') return !a.isProjectOnly;
        if (options?.filter === 'projects') return a.isProjectOnly;
        if (options?.includeProjects === false) return !a.isProjectOnly;
        return true;
      })
      .sort((a, b) => bySort(a, b) || timeOf(b.createdAt) - timeOf(a.createdAt))
      .map((a) => {
        const cat = a.categoryId ? catMap.get(a.categoryId) : undefined;
        const summary = calculateRatingSummary(reviewsByApp.get(a.id) ?? []);
        return {
          ...a,
          platforms: Array.isArray(a.platforms) ? a.platforms : [],
          categoryName: cat?.name ?? 'General',
          categorySlug: cat?.slug ?? 'general',
          averageRating: summary.averageRating,
          reviewCount: summary.totalReviews,
          downloads: downloadsByApp.get(a.id) ?? [],
        };
      });

    return { apps: mapped, categories: allCats.sort(bySort) };
  } catch (err) {
    console.error('[cms] published applications failed:', err);
    return { apps: [], categories: [] };
  }
}

export async function getAppBySlug(slug: string) {
  try {
    const app = await cmsFindOne(APPWRITE_COLLECTIONS.apps, 'slug', slug);
    if (!app || !app.isPublished) return null;

    const [
      cat,
      features,
      media,
      downloads,
      changelogs,
      approvedReviews,
      relatedRows,
    ] = await Promise.all([
      app.categoryId
        ? cmsFindOne(APPWRITE_COLLECTIONS.categories, 'id', app.categoryId)
        : Promise.resolve(null),
      cmsListAll(APPWRITE_COLLECTIONS.appFeatures, [query.equal('appId', app.id)]),
      cmsListAll(APPWRITE_COLLECTIONS.appMedia, [query.equal('appId', app.id)]),
      cmsListAll(APPWRITE_COLLECTIONS.appDownloads, [query.equal('appId', app.id)]),
      cmsListAll(APPWRITE_COLLECTIONS.appChangelogs, [query.equal('appId', app.id)]),
      cmsListAll(APPWRITE_COLLECTIONS.reviews, [
        query.equal('appId', app.id),
        query.equal('status', 'approved'),
      ]),
      cmsListAll(APPWRITE_COLLECTIONS.apps, [query.equal('isPublished', true)]),
    ]);

    const sortedReviews = approvedReviews.sort(
      (a, b) =>
        (b.helpfulCount ?? 0) - (a.helpfulCount ?? 0) ||
        timeOf(b.createdAt) - timeOf(a.createdAt)
    );

    return {
      app: {
        ...app,
        platforms: Array.isArray(app.platforms) ? app.platforms : [],
        categoryName: cat?.name ?? 'General',
        categorySlug: cat?.slug ?? 'general',
      },
      features: features.sort(bySort),
      media: media.sort(bySort),
      downloads: downloads.filter((d) => d.isActive !== false).sort(bySort),
      changelogs: changelogs.sort((a, b) =>
        String(b.releaseDate).localeCompare(String(a.releaseDate))
      ),
      reviews: sortedReviews,
      ratingSummary: calculateRatingSummary(sortedReviews),
      relatedApps: relatedRows
        .filter((row) => row.id !== app.id)
        .sort(bySort)
        .slice(0, 3),
    };
  } catch (err) {
    console.error('[cms] application detail failed:', err);
    return null;
  }
}

export async function getActiveSocialAccounts(featuredOnly = false) {
  try {
    const rows = await cmsListAll(APPWRITE_COLLECTIONS.socialAccounts, [
      query.equal('isActive', true),
    ]);
    const sorted = rows.sort(bySort);
    return featuredOnly ? sorted.filter((r) => r.featured) : sorted;
  } catch (err) {
    console.error('[cms] social accounts failed:', err);
    return [];
  }
}

export async function getPublishedBlogPosts(limit?: number) {
  try {
    const [categories, rows] = await Promise.all([
      cmsListAll(APPWRITE_COLLECTIONS.blogCategories),
      cmsListAll(APPWRITE_COLLECTIONS.blogPosts, [
        query.equal('status', 'published'),
      ]),
    ]);
    const catMap = new Map(categories.map((c) => [c.id, c]));

    const sorted = rows
      .sort(
        (a, b) =>
          timeOf(b.publishedAt) - timeOf(a.publishedAt) ||
          timeOf(b.createdAt) - timeOf(a.createdAt)
      )
      .map((p) => ({
        ...p,
        tags: Array.isArray(p.tags) ? p.tags : [],
        categoryName: p.categoryId
          ? catMap.get(p.categoryId)?.name ?? 'Updates'
          : 'Updates',
        categorySlug: p.categoryId
          ? catMap.get(p.categoryId)?.slug ?? 'updates'
          : 'updates',
      }));

    return {
      posts: limit ? sorted.slice(0, limit) : sorted,
      categories,
    };
  } catch (err) {
    console.error('[cms] blog posts failed:', err);
    return { posts: [], categories: [] };
  }
}

export async function getBlogPostBySlug(slug: string) {
  try {
    const post = await cmsFindOne(APPWRITE_COLLECTIONS.blogPosts, 'slug', slug);
    if (!post || post.status !== 'published') return null;

    const cat = post.categoryId
      ? await cmsFindOne(
          APPWRITE_COLLECTIONS.blogCategories,
          'id',
          post.categoryId
        )
      : null;

    return {
      ...post,
      tags: Array.isArray(post.tags) ? post.tags : [],
      categoryName: cat?.name ?? 'Updates',
      categorySlug: cat?.slug ?? 'updates',
    };
  } catch (err) {
    console.error('[cms] blog post failed:', err);
    return null;
  }
}

export async function getAboutData() {
  try {
    const [identity, skillRows, expRows] = await Promise.all([
      getSiteIdentity(),
      cmsListAll(APPWRITE_COLLECTIONS.skills),
      cmsListAll(APPWRITE_COLLECTIONS.experiences),
    ]);
    return {
      ...identity,
      skills: skillRows.sort(bySort),
      experiences: expRows.sort(bySort),
    };
  } catch (err) {
    console.error('[cms] about data failed:', err);
    return {
      ...(await getSiteIdentity()),
      skills: [],
      experiences: [],
    };
  }
}

export async function getHomeStats() {
  try {
    const [
      publishedApps,
      activeSocials,
      publishedPosts,
      approvedReviews,
      downloadClicks,
    ] = await Promise.all([
      cmsListAll(APPWRITE_COLLECTIONS.apps, [query.equal('isPublished', true)]),
      cmsListAll(APPWRITE_COLLECTIONS.socialAccounts, [
        query.equal('isActive', true),
      ]),
      cmsListAll(APPWRITE_COLLECTIONS.blogPosts, [
        query.equal('status', 'published'),
      ]),
      cmsListAll(APPWRITE_COLLECTIONS.reviews, [
        query.equal('status', 'approved'),
      ]),
      cmsListAll(APPWRITE_COLLECTIONS.analyticsEvents, [
        query.equal('eventName', 'download_click'),
      ]),
    ]);

    return {
      appCount: publishedApps.length,
      socialCount: activeSocials.length,
      postCount: publishedPosts.length,
      reviewCount: approvedReviews.length,
      downloadClickCount: downloadClicks.length,
    };
  } catch (err) {
    console.error('[cms] home stats failed:', err);
    return {
      appCount: 0,
      socialCount: 0,
      postCount: 0,
      reviewCount: 0,
      downloadClickCount: 0,
    };
  }
}

export async function getRecentApprovedReviews(limit = 4) {
  try {
    const [rows, apps] = await Promise.all([
      cmsListAll(APPWRITE_COLLECTIONS.reviews, [
        query.equal('status', 'approved'),
      ]),
      cmsListAll(APPWRITE_COLLECTIONS.apps, [query.equal('isPublished', true)]),
    ]);
    const appMap = new Map(apps.map((a) => [a.id, a]));
    return rows
      .filter((row) => row.appId && appMap.has(row.appId))
      .sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt))
      .slice(0, limit)
      .map((row) => {
        const app = appMap.get(row.appId);
        return {
          id: row.id,
          rating: row.rating,
          title: row.title,
          content: row.content,
          authorName: row.authorName,
          createdAt: row.createdAt,
          appName: app?.name ?? 'Application',
          appSlug: app?.slug ?? '',
        };
      });
  } catch (err) {
    console.error('[cms] recent reviews failed:', err);
    return [];
  }
}

/** Used by the sitemap: published slugs only. */
export async function getPublishedSlugs() {
  try {
    const [apps, posts] = await Promise.all([
      cmsListAll(APPWRITE_COLLECTIONS.apps, [query.equal('isPublished', true)]),
      cmsListAll(APPWRITE_COLLECTIONS.blogPosts, [
        query.equal('status', 'published'),
      ]),
    ]);
    return {
      apps: apps.map((a) => ({ slug: a.slug, updatedAt: a.updatedAt })),
      posts: posts.map((p) => ({ slug: p.slug, updatedAt: p.updatedAt })),
    };
  } catch (err) {
    console.error('[cms] sitemap slugs failed:', err);
    return { apps: [], posts: [] };
  }
}

export { normalizeDocument, isAppwriteConfigured, isRemoteCmsEnabled };
