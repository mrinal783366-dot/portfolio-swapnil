import { NextRequest, NextResponse } from 'next/server';
import {
  APPWRITE_COLLECTIONS,
  cmsDeleteByNumericId,
  cmsFindOne,
  cmsUpdateByNumericId,
} from '@/src/db/cms-store';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';
import { blogPostSchema, slugify } from '@/lib/validation';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  const { id } = await context.params;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId <= 0) {
    return NextResponse.json({ error: 'Invalid post ID' }, { status: 400 });
  }

  try {
    const post = await cmsFindOne(APPWRITE_COLLECTIONS.blogPosts, 'id', postId);
    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }
    return NextResponse.json({ post });
  } catch (err) {
    console.error('Load blog post failed:', err);
    return NextResponse.json({ error: 'Failed to load post' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  const { id } = await context.params;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId <= 0) {
    return NextResponse.json({ error: 'Invalid post ID' }, { status: 400 });
  }

  try {
    const body = await req.json();

    if (body._quickStatus && ['draft', 'published'].includes(body.status)) {
      const quickUpdated = await cmsUpdateByNumericId(
        APPWRITE_COLLECTIONS.blogPosts,
        postId,
        {
          status: body.status,
          publishedAt: body.status === 'published' ? new Date().toISOString() : null,
        }
      );
      if (!quickUpdated) {
        return NextResponse.json({ error: 'Post not found' }, { status: 404 });
      }
      return NextResponse.json({ ok: true, post: quickUpdated });
    }

    const normalized = {
      ...body,
      slug: body.slug ? slugify(body.slug) : slugify(body.title ?? ''),
    };
    const parsed = blogPostSchema.safeParse(normalized);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid blog post fields' },
        { status: 400 }
      );
    }

    const existing = await cmsFindOne(APPWRITE_COLLECTIONS.blogPosts, 'id', postId);
    if (!existing) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const d = parsed.data;
    const updated = await cmsUpdateByNumericId(
      APPWRITE_COLLECTIONS.blogPosts,
      postId,
      {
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
        publishedAt:
          d.status === 'published'
            ? existing.publishedAt
              ? new Date(existing.publishedAt).toISOString()
              : new Date().toISOString()
            : null,
        seoTitle: d.seoTitle ?? '',
        seoDescription: d.seoDescription ?? '',
      }
    );

    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'UPDATE_POST',
      entityType: 'blog_post',
      entityId: postId,
      details: `Updated post "${updated?.title ?? postId}"`,
    });

    return NextResponse.json({ ok: true, post: updated });
  } catch (err) {
    console.error('Update blog post failed:', err);
    return NextResponse.json({ error: 'Failed to update post' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  const { id } = await context.params;
  const postId = Number(id);
  if (!Number.isInteger(postId) || postId <= 0) {
    return NextResponse.json({ error: 'Invalid post ID' }, { status: 400 });
  }

  try {
    const deleted = await cmsFindOne(APPWRITE_COLLECTIONS.blogPosts, 'id', postId);
    if (!deleted) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }
    await cmsDeleteByNumericId(APPWRITE_COLLECTIONS.blogPosts, postId);

    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'DELETE_POST',
      entityType: 'blog_post',
      entityId: postId,
      details: `Deleted post "${deleted.title}"`,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Delete blog post failed:', err);
    return NextResponse.json({ error: 'Failed to delete post' }, { status: 500 });
  }
}
