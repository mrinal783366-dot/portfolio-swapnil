import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/src/db/index.ts';
import { apps, blogPosts, categories, socialAccounts } from '@/src/db/schema.ts';
import { ensureSeeded } from '@/src/db/seed.ts';

export async function GET(req: NextRequest) {
  await ensureSeeded();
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
      db.select().from(apps).where(eq(apps.isPublished, true)),
      db.select().from(blogPosts).where(eq(blogPosts.status, 'published')),
      db.select().from(socialAccounts).where(eq(socialAccounts.isActive, true)),
      db.select().from(categories),
    ]);

    return NextResponse.json({
      apps: allApps
        .filter(
          (a) =>
            a.name.toLowerCase().includes(q) ||
            a.shortDescription.toLowerCase().includes(q)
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
            p.title.toLowerCase().includes(q) ||
            p.excerpt.toLowerCase().includes(q)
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
            s.title.toLowerCase().includes(q) ||
            s.platform.toLowerCase().includes(q) ||
            s.username.toLowerCase().includes(q)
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
        .filter((c) => c.name.toLowerCase().includes(q))
        .slice(0, 6),
    });
  } catch (err) {
    console.error('Search query failed:', err);
    return NextResponse.json({ error: 'Search failed' }, { status: 500 });
  }
}
