import type { MetadataRoute } from 'next';
import { getPublishedAppsWithStats, getPublishedBlogPosts } from '@/src/db/queries.ts';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');

  const staticRoutes = [
    '',
    '/apps',
    '/projects',
    '/socials',
    '/about',
    '/blog',
    '/contact',
    '/privacy',
    '/terms',
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
  }));

  try {
    const [{ apps }, { posts }] = await Promise.all([
      getPublishedAppsWithStats(),
      getPublishedBlogPosts(),
    ]);

    const appRoutes = apps.map((app) => ({
      url: `${baseUrl}/apps/${app.slug}`,
      lastModified: new Date(app.updatedAt),
    }));

    const postRoutes = posts.map((post) => ({
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: new Date(post.updatedAt),
    }));

    return [...staticRoutes, ...appRoutes, ...postRoutes];
  } catch {
    return staticRoutes;
  }
}
