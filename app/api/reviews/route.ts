import { NextRequest, NextResponse } from 'next/server';
import {
  APPWRITE_COLLECTIONS,
  cmsCreateWithNumericId,
  cmsDeleteByNumericId,
  cmsFindOne,
  cmsListAll,
  cmsUpdateByNumericId,
  query,
} from '@/src/db/cms-store';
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

    const targetApp = await cmsFindOne(
      APPWRITE_COLLECTIONS.apps,
      'id',
      parsed.data.appId
    );
    if (!targetApp || !targetApp.isPublished) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    const appReviews = await cmsListAll(APPWRITE_COLLECTIONS.reviews, [
      query.equal('appId', parsed.data.appId),
    ]);
    const existing = appReviews.find((r) => r.userId === gate.auth.userId);

    if (existing) {
      return NextResponse.json(
        {
          error:
            'You have already reviewed this application. You can edit your existing review.',
        },
        { status: 409 }
      );
    }

    const created = await cmsCreateWithNumericId(APPWRITE_COLLECTIONS.reviews, {
      appId: parsed.data.appId,
      userId: gate.auth.userId,
      authorName:
        parsed.data.authorName ||
        gate.auth.displayName ||
        gate.auth.email.split('@')[0],
      authorAvatarUrl: gate.auth.avatarUrl || '',
      rating: parsed.data.rating,
      title: parsed.data.title ?? '',
      content: parsed.data.content,
      status: 'approved',
      helpfulCount: 0,
    });

    await cmsCreateWithNumericId(APPWRITE_COLLECTIONS.analyticsEvents, {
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

    const existing = await cmsFindOne(APPWRITE_COLLECTIONS.reviews, 'id', reviewId);
    if (!existing) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }
    if (existing.userId !== gate.auth.userId && gate.auth.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const updated = await cmsUpdateByNumericId(
      APPWRITE_COLLECTIONS.reviews,
      reviewId,
      {
        rating: parsed.data.rating,
        title: parsed.data.title ?? '',
        content: parsed.data.content,
      }
    );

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

    const existing = await cmsFindOne(APPWRITE_COLLECTIONS.reviews, 'id', reviewId);
    if (!existing) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }
    if (existing.userId !== gate.auth.userId && gate.auth.role !== 'admin') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await cmsDeleteByNumericId(APPWRITE_COLLECTIONS.reviews, reviewId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Delete review failed:', err);
    return NextResponse.json({ error: 'Failed to delete review' }, { status: 500 });
  }
}
