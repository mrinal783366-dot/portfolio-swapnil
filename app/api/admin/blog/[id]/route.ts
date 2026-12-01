import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/src/db/index.ts';
import { blogPosts } from '@/src/db/schema.ts';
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

  const [post] = await db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.id, postId))
    .limit(1);

  if (!post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }
  return NextResponse.json({ post });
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
      const [quickUpdated] = await db
        .update(blogPosts)
        .set({
          status: body.status,
          publishedAt: body.status === 'published' ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(eq(blogPosts.id, postId))
        .returning();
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

    const [existing] = await db
      .select()
      .from(blogPosts)
      .where(eq(blogPosts.id, postId))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const d = parsed.data;
    const [updated] = await db
      .update(blogPosts)
      .set({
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
            ? existing.publishedAt ?? new Date()
            : existing.publishedAt,
        seoTitle: d.seoTitle ?? '',
        seoDescription: d.seoDescription ?? '',
        updatedAt: new Date(),
      })
      .where(eq(blogPosts.id, postId))
      .returning();

    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'UPDATE_POST',
      entityType: 'blog_post',
      entityId: postId,
      details: `Updated post "${updated.title}"`,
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
    const [deleted] = await db
      .delete(blogPosts)
      .where(eq(blogPosts.id, postId))
      .returning();
    if (!deleted) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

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
