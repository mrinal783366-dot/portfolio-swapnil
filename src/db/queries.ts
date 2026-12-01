import { and, asc, desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  analyticsEvents,
  appChangelogs,
  appDownloads,
  appFeatures,
  appMedia,
  apps,
  blogCategories,
  blogPosts,
  categories,
  experiences,
  profiles,
  reviews,
  skills,
  socialAccounts,
  websiteSettings,
} from './schema.ts';
import { ensureSeeded } from './seed.ts';
import { calculateRatingSummary } from '../../lib/portfolio-logic';
import {
  isDemoMode,
  demoSiteIdentity,
  demoPublishedApps,
  demoAppBySlug,
  demoActiveSocialAccounts,
  demoPublishedBlogPosts,
  demoBlogPostBySlug,
  demoAboutData,
  demoHomeStats,
  demoRecentApprovedReviews,
} from './demo-data.ts';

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

export async function getSiteIdentity(): Promise<PublicSiteData> {
  if (isDemoMode()) return demoSiteIdentity() as never;
  await ensureSeeded();
  try {
    const [profileRow] = await db.select().from(profiles).limit(1);
    const settingsRows = await db.select().from(websiteSettings);
    const settings: Record<string, string> = {};
    for (const row of settingsRows) {
      settings[row.settingKey] = row.settingValue;
    }

    return {
      profile: {
        id: profileRow?.id ?? 1,
        fullName: profileRow?.fullName ?? 'Swapnil Biswas',
        displayName: profileRow?.displayName ?? 'Swapnil Biswas',
        avatarUrl:
          profileRow?.avatarUrl ?? '/assets/aistudio/1796146964713_b24d18a7.jpg',
        professionalTitle:
          profileRow?.professionalTitle ??
          'Full-Stack Engineer & Independent App Creator',
        shortIntro:
          profileRow?.shortIntro ??
          'Designing focused software products, creative studios, and interactive digital experiences.',
        bio: profileRow?.bio ?? '',
        location: profileRow?.location ?? 'Jhenidah, Bangladesh',
        contactEmail: profileRow?.contactEmail ?? 'swapnilbiswas282@gmail.com',
        whatsappUrl: profileRow?.whatsappUrl ?? '',
        interests: profileRow?.interests ?? [],
        futureGoals: profileRow?.futureGoals ?? '',
      },
      settings,
    };
  } catch (err) {
    console.error('Failed to load site identity:', err);
    throw new Error('Failed to load site identity', { cause: err });
  }
}

export async function getPublishedAppsWithStats(options?: {
  featuredOnly?: boolean;
  includeProjects?: boolean;
  filter?: 'apps' | 'projects' | 'all';
}) {
  if (isDemoMode()) return demoPublishedApps(options) as never;
  await ensureSeeded();
  try {
    const allApps = await db
      .select()
      .from(apps)
      .where(eq(apps.isPublished, true))
      .orderBy(asc(apps.sortOrder), desc(apps.createdAt));

    const allCats = await db
      .select()
      .from(categories)
      .orderBy(asc(categories.sortOrder));
    const catMap = new Map(allCats.map((c) => [c.id, c]));

    const approvedReviews = await db
      .select({ appId: reviews.appId, rating: reviews.rating })
      .from(reviews)
      .where(eq(reviews.status, 'approved'));

    const allDownloads = await db
      .select()
      .from(appDownloads)
      .where(eq(appDownloads.isActive, true))
      .orderBy(asc(appDownloads.sortOrder));

    const reviewsByApp = new Map<number, Array<{ rating: number }>>();
    for (const r of approvedReviews) {
      const list = reviewsByApp.get(r.appId) ?? [];
      list.push({ rating: r.rating });
      reviewsByApp.set(r.appId, list);
    }

    const downloadsByApp = new Map<number, typeof allDownloads>();
    for (const d of allDownloads) {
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
      .map((a) => {
        const cat = a.categoryId ? catMap.get(a.categoryId) : undefined;
        const summary = calculateRatingSummary(reviewsByApp.get(a.id) ?? []);
        return {
          ...a,
          categoryName: cat?.name ?? 'General',
          categorySlug: cat?.slug ?? 'general',
          averageRating: summary.averageRating,
          reviewCount: summary.totalReviews,
          downloads: downloadsByApp.get(a.id) ?? [],
        };
      });

    return { apps: mapped, categories: allCats };
  } catch (err) {
    console.error('Failed to fetch applications:', err);
    throw new Error('Failed to load applications', { cause: err });
  }
}

export async function getAppBySlug(slug: string) {
  if (isDemoMode()) return demoAppBySlug(slug) as never;
  await ensureSeeded();
  try {
    const [app] = await db
      .select()
      .from(apps)
      .where(and(eq(apps.slug, slug), eq(apps.isPublished, true)))
      .limit(1);

    if (!app) return null;

    const [cat] = app.categoryId
      ? await db.select().from(categories).where(eq(categories.id, app.categoryId)).limit(1)
      : [];

    const features = await db
      .select()
      .from(appFeatures)
      .where(eq(appFeatures.appId, app.id))
      .orderBy(asc(appFeatures.sortOrder));

    const media = await db
      .select()
      .from(appMedia)
      .where(eq(appMedia.appId, app.id))
      .orderBy(asc(appMedia.sortOrder));

    const downloads = await db
      .select()
      .from(appDownloads)
      .where(and(eq(appDownloads.appId, app.id), eq(appDownloads.isActive, true)))
      .orderBy(asc(appDownloads.sortOrder));

    const changelogs = await db
      .select()
      .from(appChangelogs)
      .where(eq(appChangelogs.appId, app.id))
      .orderBy(desc(appChangelogs.releaseDate));

    const approvedReviews = await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.appId, app.id), eq(reviews.status, 'approved')))
      .orderBy(desc(reviews.helpfulCount), desc(reviews.createdAt));

    const ratingSummary = calculateRatingSummary(approvedReviews);

    const relatedRows = await db
      .select()
      .from(apps)
      .where(eq(apps.isPublished, true))
      .orderBy(asc(apps.sortOrder))
      .limit(5);

    const relatedApps = relatedRows.filter((r) => r.id !== app.id).slice(0, 3);

    return {
      app: {
        ...app,
        categoryName: cat?.name ?? 'General',
        categorySlug: cat?.slug ?? 'general',
      },
      features,
      media,
      downloads,
      changelogs,
      reviews: approvedReviews,
      ratingSummary,
      relatedApps,
    };
  } catch (err) {
    console.error('Failed to fetch app detail:', err);
    throw new Error('Failed to load application detail', { cause: err });
  }
}

export async function getActiveSocialAccounts(featuredOnly = false) {
  if (isDemoMode()) return demoActiveSocialAccounts(featuredOnly) as never;
  await ensureSeeded();
  try {
    const rows = await db
      .select()
      .from(socialAccounts)
      .where(eq(socialAccounts.isActive, true))
      .orderBy(asc(socialAccounts.sortOrder), asc(socialAccounts.id));
    return featuredOnly ? rows.filter((r) => r.featured) : rows;
  } catch (err) {
    console.error('Failed to fetch social accounts:', err);
    throw new Error('Failed to load social accounts', { cause: err });
  }
}

export async function getPublishedBlogPosts(limit?: number) {
  if (isDemoMode()) return demoPublishedBlogPosts(limit) as never;
  await ensureSeeded();
  try {
    const cats = await db.select().from(blogCategories);
    const catMap = new Map(cats.map((c) => [c.id, c]));

    const rows = await db
      .select()
      .from(blogPosts)
      .where(eq(blogPosts.status, 'published'))
      .orderBy(desc(blogPosts.publishedAt), desc(blogPosts.createdAt));

    const mapped = rows.map((p) => ({
      ...p,
      categoryName: p.categoryId ? catMap.get(p.categoryId)?.name ?? 'Updates' : 'Updates',
      categorySlug: p.categoryId ? catMap.get(p.categoryId)?.slug ?? 'updates' : 'updates',
    }));

    return {
      posts: limit ? mapped.slice(0, limit) : mapped,
      categories: cats,
    };
  } catch (err) {
    console.error('Failed to fetch blog posts:', err);
    throw new Error('Failed to load blog posts', { cause: err });
  }
}

export async function getBlogPostBySlug(slug: string) {
  if (isDemoMode()) return demoBlogPostBySlug(slug) as never;
  await ensureSeeded();
  try {
    const [post] = await db
      .select()
      .from(blogPosts)
      .where(and(eq(blogPosts.slug, slug), eq(blogPosts.status, 'published')))
      .limit(1);

    if (!post) return null;

    const [cat] = post.categoryId
      ? await db
          .select()
          .from(blogCategories)
          .where(eq(blogCategories.id, post.categoryId))
          .limit(1)
      : [];

    return {
      ...post,
      categoryName: cat?.name ?? 'Updates',
      categorySlug: cat?.slug ?? 'updates',
    };
  } catch (err) {
    console.error('Failed to fetch blog post:', err);
    throw new Error('Failed to load blog post', { cause: err });
  }
}

export async function getAboutData() {
  if (isDemoMode()) return demoAboutData() as never;
  await ensureSeeded();
  try {
    const [identity, skillRows, expRows] = await Promise.all([
      getSiteIdentity(),
      db.select().from(skills).orderBy(asc(skills.sortOrder), asc(skills.id)),
      db.select().from(experiences).orderBy(asc(experiences.sortOrder), asc(experiences.id)),
    ]);
    return {
      ...identity,
      skills: skillRows,
      experiences: expRows,
    };
  } catch (err) {
    console.error('Failed to load about data:', err);
    throw new Error('Failed to load profile information', { cause: err });
  }
}

export async function getHomeStats() {
  if (isDemoMode()) return demoHomeStats() as never;
  await ensureSeeded();
  try {
    const [publishedApps, activeSocials, publishedPosts, approvedReviews, downloadClicks] =
      await Promise.all([
        db.select().from(apps).where(eq(apps.isPublished, true)),
        db.select().from(socialAccounts).where(eq(socialAccounts.isActive, true)),
        db.select().from(blogPosts).where(eq(blogPosts.status, 'published')),
        db.select().from(reviews).where(eq(reviews.status, 'approved')),
        db
          .select()
          .from(analyticsEvents)
          .where(eq(analyticsEvents.eventName, 'download_click')),
      ]);

    return {
      appCount: publishedApps.length,
      socialCount: activeSocials.length,
      postCount: publishedPosts.length,
      reviewCount: approvedReviews.length,
      downloadClickCount: downloadClicks.length,
    };
  } catch (err) {
    console.error('Failed to load home stats:', err);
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
  if (isDemoMode()) return demoRecentApprovedReviews(limit) as never;
  await ensureSeeded();
  try {
    const rows = await db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        title: reviews.title,
        content: reviews.content,
        authorName: reviews.authorName,
        createdAt: reviews.createdAt,
        appName: apps.name,
        appSlug: apps.slug,
      })
      .from(reviews)
      .innerJoin(apps, eq(reviews.appId, apps.id))
      .where(and(eq(reviews.status, 'approved'), eq(apps.isPublished, true)))
      .orderBy(desc(reviews.createdAt))
      .limit(limit);
    return rows;
  } catch (err) {
    console.error('Failed to load recent reviews:', err);
    return [];
  }
}
