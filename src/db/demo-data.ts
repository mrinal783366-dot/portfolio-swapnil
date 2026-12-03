/**
 * Read-only demo data used only before Appwrite is configured.
 *
 * The content below mirrors `src/db/seed.ts` (see `demo-data.json`). As soon as
 * the Appwrite environment variables are present the public site reads live
 * documents from Appwrite; nothing here is ever written to, and admin/write
 * endpoints require the Appwrite service credentials.
 */
import raw from './demo-data.json';
import { calculateRatingSummary } from '../../lib/portfolio-logic';

const DATE_FIELDS = new Set([
  'createdAt',
  'updatedAt',
  'publishedAt',
  'subscribedAt',
  'confirmedAt',
  'unsubscribedAt',
]);

function revive(row: Record<string, unknown>): any {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(row)) {
    out[key] =
      DATE_FIELDS.has(key) && typeof value === 'string'
        ? new Date(value)
        : value;
  }
  return out;
}

const tables: Record<string, any[]> = {};
for (const [name, rows] of Object.entries(raw) as [string, any[]][]) {
  tables[name] = rows.map(revive);
}

const rowsOf = (name: string): any[] => tables[name] ?? [];
const bySort = (a: any, b: any) =>
  (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || (a.id ?? 0) - (b.id ?? 0);

/** True only when Appwrite is not configured (or demo mode is forced). */
export function isDemoMode(): boolean {
  if (process.env.DEMO_MODE === '1') return true;
  return !(
    process.env.APPWRITE_ENDPOINT &&
    process.env.APPWRITE_PROJECT_ID &&
    (process.env.APPWRITE_API_KEY ||
      (process.env.APPWRITE_SERVICE_EMAIL && process.env.APPWRITE_SERVICE_PASSWORD))
  );
}

const categories = rowsOf('categories');
const catMap = new Map(categories.map((c) => [c.id, c]));
const blogCategories = rowsOf('blogCategories');
const blogCatMap = new Map(blogCategories.map((c) => [c.id, c]));
const allApps = rowsOf('apps');
const allPosts = rowsOf('blogPosts');
const settings: Record<string, string> = Object.fromEntries(
  rowsOf('websiteSettings').map((s) => [s.settingKey, s.settingValue ?? ''])
);

function withCategory(app: any) {
  const cat = app.categoryId ? catMap.get(app.categoryId) : undefined;
  return {
    ...app,
    categoryName: cat?.name ?? 'General',
    categorySlug: cat?.slug ?? 'general',
  };
}

function withBlogCategory(post: any) {
  const cat = post.categoryId ? blogCatMap.get(post.categoryId) : undefined;
  return {
    ...post,
    categoryName: cat?.name ?? 'Updates',
    categorySlug: cat?.slug ?? 'updates',
  };
}

export function demoSiteIdentity() {
  const p = rowsOf('profiles')[0] ?? {};
  return {
    profile: {
      id: p.id ?? 1,
      fullName: p.fullName ?? 'Swapnil Biswas',
      displayName: p.displayName ?? 'Swapnil Biswas',
      avatarUrl: p.avatarUrl ?? '',
      professionalTitle: p.professionalTitle ?? '',
      shortIntro: p.shortIntro ?? '',
      bio: p.bio ?? '',
      location: p.location ?? '',
      contactEmail: p.contactEmail ?? '',
      whatsappUrl: p.whatsappUrl ?? '',
      interests: p.interests ?? [],
      futureGoals: p.futureGoals ?? '',
    },
    settings,
  };
}

export function demoPublishedApps(options?: {
  featuredOnly?: boolean;
  includeProjects?: boolean;
  filter?: 'apps' | 'projects' | 'all';
}) {
  const downloads = rowsOf('appDownloads').filter((d) => d.isActive);
  const apps = allApps
    .filter((a) => a.isPublished)
    .filter((a) => (options?.featuredOnly ? a.featured : true))
    .filter((a) => {
      if (options?.filter === 'apps') return !a.isProjectOnly;
      if (options?.filter === 'projects') return a.isProjectOnly;
      if (options?.includeProjects === false) return !a.isProjectOnly;
      return true;
    })
    .sort(bySort)
    .map((a) => ({
      ...withCategory(a),
      averageRating: 0,
      reviewCount: 0,
      downloads: downloads.filter((d) => d.appId === a.id).sort(bySort),
    }));
  return { apps, categories };
}

export function demoAppBySlug(slug: string) {
  const app = allApps.find((a) => a.slug === slug && a.isPublished);
  if (!app) return null;
  return {
    app: withCategory(app),
    features: rowsOf('appFeatures')
      .filter((f) => f.appId === app.id)
      .sort(bySort),
    media: rowsOf('appMedia').filter((m) => m.appId === app.id).sort(bySort),
    downloads: rowsOf('appDownloads')
      .filter((d) => d.appId === app.id && d.isActive)
      .sort(bySort),
    changelogs: rowsOf('appChangelogs')
      .filter((c) => c.appId === app.id)
      .sort((a, b) => String(b.releaseDate).localeCompare(String(a.releaseDate))),
    reviews: [],
    ratingSummary: calculateRatingSummary([]),
    relatedApps: allApps
      .filter((a) => a.isPublished && a.id !== app.id)
      .sort(bySort)
      .slice(0, 3),
  };
}

export function demoActiveSocialAccounts(featuredOnly = false) {
  return rowsOf('socialAccounts')
    .filter((s) => s.isActive)
    .sort(bySort)
    .filter((s) => (featuredOnly ? s.featured : true));
}

export function demoPublishedBlogPosts(limit?: number) {
  const posts = allPosts
    .filter((p) => p.status === 'published')
    .sort((a, b) => {
      const av = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
      const bv = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
      return bv - av;
    })
    .map(withBlogCategory);
  return { posts: limit ? posts.slice(0, limit) : posts, categories: blogCategories };
}

export function demoBlogPostBySlug(slug: string) {
  const post = allPosts.find(
    (p) => p.slug === slug && p.status === 'published'
  );
  return post ? withBlogCategory(post) : null;
}

export function demoAboutData() {
  return {
    ...demoSiteIdentity(),
    skills: rowsOf('skills').sort(bySort),
    experiences: rowsOf('experiences').sort(bySort),
  };
}

export function demoHomeStats() {
  return {
    appCount: allApps.filter((a) => a.isPublished).length,
    socialCount: rowsOf('socialAccounts').filter((s) => s.isActive).length,
    postCount: allPosts.filter((p) => p.status === 'published').length,
    reviewCount: 0,
    downloadClickCount: 0,
  };
}

export function demoRecentApprovedReviews(_limit = 4) {
  return [];
}
