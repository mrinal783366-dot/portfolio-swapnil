import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { db } from '@/src/db/index.ts';
import { analyticsEvents, apps, reviews } from '@/src/db/schema.ts';
import { requireAuth } from '@/lib/auth-server';
import { reviewCreateSchema, reviewUpdateSchema } from '@/lib/validation';
import { checkRateLimit } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  const gate = await requireAuth(req);
  if (!gate.ok) return gate.response;

  const rl = checkRateLimit(`review:${gate.auth.uid}`, 10, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = reviewCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid review submission' },
        { status: 400 }
      );
    }

    const [targetApp] = await db
      .select()
      .from(apps)
      .where(and(eq(apps.id, parsed.data.appId), eq(apps.isPublished, true)))
      .limit(1);

    if (!targetApp) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    const [existing] = await db
      .select()
      .from(reviews)
      .where(
        and(
          eq(reviews.appId, parsed.data.appId),
          eq(reviews.userId, gate.auth.userId)
        )
      )
      .limit(1);

    if (existing) {
      return NextResponse.json(
        { error: 'You have already reviewed this application. You can edit your existing review.' },
        { status: 409 }
      );
    }

    const [created] = await db
      .insert(reviews)
      .values({
        appId: parsed.data.appId,
        userId: gate.auth.userId,
        authorName: gate.auth.displayName || gate.auth.email.split('@')[0],
        authorAvatarUrl: gate.auth.avatarUrl || '',
        rating: parsed.data.rating,
        title: parsed.data.title ?? '',
        content: parsed.data.content,
        status: 'approved',
      })
      .returning();

    await db.insert(analyticsEvents).values({
      eventName: 'review_submit',
      pagePath: `/apps/${targetApp.slug}`,
      appId: targetApp.id,
    });

    return NextResponse.json({ ok: true, review: created }, { status: 201 });
  } catch (err) {
    console.error('Create review failed:', err);
    return NextResponse.json({ error: 'Failed to submit review' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const gate = await requireAuth(req);
  if (!gate.ok) return gate.response;

  try {
    const body = await req.json();
    const reviewId = Number(body.reviewId);
    if (!Number.isInteger(reviewId) || reviewId <= 0) {
      return NextResponse.json({ error: 'Invalid review ID' }, { status: 400 });
    }

    const parsed = reviewUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid review fields' },
        { status: 400 }
      );
    }

    const [existing] = await db
      .select()
      .from(reviews)
      .where(eq(reviews.id, reviewId))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }
    if (existing.userId !== gate.auth.userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const [updated] = await db
      .update(reviews)
      .set({
        rating: parsed.data.rating,
        title: parsed.data.title ?? '',
        content: parsed.data.content,
        updatedAt: new Date(),
      })
      .where(eq(reviews.id, reviewId))
      .returning();

    return NextResponse.json({ ok: true, review: updated });
  } catch (err) {
    console.error('Update review failed:', err);
    return NextResponse.json({ error: 'Failed to update review' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const gate = await requireAuth(req);
  if (!gate.ok) return gate.response;

  try {
    const reviewId = Number(req.nextUrl.searchParams.get('reviewId'));
    if (!Number.isInteger(reviewId) || reviewId <= 0) {
      return NextResponse.json({ error: 'Invalid review ID' }, { status: 400 });
    }

    const [existing] = await db
      .select()
      .from(reviews)
      .where(eq(reviews.id, reviewId))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }
    if (existing.userId !== gate.auth.userId && gate.auth.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await db.delete(reviews).where(eq(reviews.id, reviewId));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Delete review failed:', err);
    return NextResponse.json({ error: 'Failed to delete review' }, { status: 500 });
  }
}
