import { NextRequest, NextResponse } from 'next/server';
import {
  APPWRITE_COLLECTIONS,
  cmsCreateWithNumericId,
  cmsListAll,
} from '@/src/db/cms-store';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';
import { blogPostSchema, slugify } from '@/lib/validation';

export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const [posts, categories] = await Promise.all([
      cmsListAll(APPWRITE_COLLECTIONS.blogPosts),
      cmsListAll(APPWRITE_COLLECTIONS.blogCategories),
    ]);
    posts.sort((a, b) =>
      String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''))
    );
    categories.sort((a, b) => (a.id ?? 0) - (b.id ?? 0));
    return NextResponse.json({ posts, categories });
  } catch (err) {
    console.error('Admin blog fetch failed:', err);
    return NextResponse.json({ error: 'Failed to load blog posts' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const body = await req.json();
    const baseSlug = body.slug ? slugify(body.slug) : slugify(body.title ?? '');
    const existingPosts = await cmsListAll(APPWRITE_COLLECTIONS.blogPosts);
    const existingSlugs = new Set(existingPosts.map((p) => String(p.slug)));
    let uniqueSlug = baseSlug;
    let counter = 2;
    while (existingSlugs.has(uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${counter}`;
      counter += 1;
    }

    const normalized = {
      ...body,
      slug: uniqueSlug,
    };
    const parsed = blogPostSchema.safeParse(normalized);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid blog post data' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const created = await cmsCreateWithNumericId(APPWRITE_COLLECTIONS.blogPosts, {
      title: d.title,
      slug: d.slug,
      excerpt: d.excerpt,
      content: d.content,
      coverImageUrl: d.coverImageUrl ?? '',
      authorName: d.authorName,
      categoryId: d.categoryId ?? null,
      contentType: d.contentType,
      tags: d.tags,
      status: d.status,
      publishedAt: d.status === 'published' ? new Date().toISOString() : null,
      seoTitle: d.seoTitle ?? '',
      seoDescription: d.seoDescription ?? '',
    });

    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'CREATE_POST',
      entityType: 'blog_post',
      entityId: created.id,
      details: `Created post "${created.title}" (${created.status})`,
    });

    return NextResponse.json({ ok: true, post: created }, { status: 201 });
  } catch (err) {
    console.error('Create blog post failed:', err);
    return NextResponse.json(
      { error: 'Failed to create post. Ensure slug is unique.' },
      { status: 500 }
    );
  }
}
