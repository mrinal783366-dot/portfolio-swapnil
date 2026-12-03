import { NextRequest, NextResponse } from 'next/server';
import { APPWRITE_COLLECTIONS, cmsListAll, query } from '@/src/db/cms-store';

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get('q') ?? '').trim().toLowerCase();
  if (!q) {
    return NextResponse.json({
      apps: [],
      posts: [],
      socials: [],
      categories: [],
    });
  }

  try {
    const [allApps, allPosts, allSocials, allCategories] = await Promise.all([
      cmsListAll(APPWRITE_COLLECTIONS.apps, [query.equal('isPublished', true)]),
      cmsListAll(APPWRITE_COLLECTIONS.blogPosts, [
        query.equal('status', 'published'),
      ]),
      cmsListAll(APPWRITE_COLLECTIONS.socialAccounts, [
        query.equal('isActive', true),
      ]),
      cmsListAll(APPWRITE_COLLECTIONS.categories),
    ]);

    return NextResponse.json({
      apps: allApps
        .filter(
          (a) =>
            String(a.name ?? '').toLowerCase().includes(q) ||
            String(a.shortDescription ?? '').toLowerCase().includes(q)
        )
        .slice(0, 8)
        .map((a) => ({
          id: a.id,
          name: a.name,
          slug: a.slug,
          shortDescription: a.shortDescription,
          status: a.status,
          version: a.version,
        })),
      posts: allPosts
        .filter(
          (p) =>
            String(p.title ?? '').toLowerCase().includes(q) ||
            String(p.excerpt ?? '').toLowerCase().includes(q)
        )
        .slice(0, 6)
        .map((p) => ({
          id: p.id,
          title: p.title,
          slug: p.slug,
          excerpt: p.excerpt,
          contentType: p.contentType,
        })),
      socials: allSocials
        .filter(
          (s) =>
            String(s.title ?? '').toLowerCase().includes(q) ||
            String(s.platform ?? '').toLowerCase().includes(q) ||
            String(s.username ?? '').toLowerCase().includes(q)
        )
        .slice(0, 6)
        .map((s) => ({
          id: s.id,
          platform: s.platform,
          title: s.title,
          username: s.username,
          profileUrl: s.profileUrl,
        })),
      categories: allCategories
        .filter((c) => String(c.name ?? '').toLowerCase().includes(q))
        .slice(0, 6),
    });
  } catch (err) {
    console.error('Search query failed:', err);
    return NextResponse.json({ error: 'Search failed' }, { status: 500 });
  }
}
