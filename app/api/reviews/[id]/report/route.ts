import { NextRequest, NextResponse } from 'next/server';
import {
  APPWRITE_COLLECTIONS,
  cmsCreateWithNumericId,
  cmsFindOne,
} from '@/src/db/cms-store';
import { requireAuth } from '@/lib/auth-server';
import { reviewReportSchema } from '@/lib/validation';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireAuth(req);
  if (!gate.ok) return gate.response;

  const { id } = await context.params;
  const reviewId = Number(id);
  if (!Number.isInteger(reviewId) || reviewId <= 0) {
    return NextResponse.json({ error: 'Invalid review ID' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const parsed = reviewReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid report reason' },
        { status: 400 }
      );
    }

    const existingReview = await cmsFindOne(
      APPWRITE_COLLECTIONS.reviews,
      'id',
      reviewId
    );
    if (!existingReview) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    await cmsCreateWithNumericId(APPWRITE_COLLECTIONS.reviewReports, {
      reviewId,
      reporterUserId: gate.auth.userId,
      reason: parsed.data.reason,
      status: 'open',
    });

    return NextResponse.json({
      ok: true,
      message: 'Review has been flagged for moderator review.',
    });
  } catch (err) {
    console.error('Review report failed:', err);
    return NextResponse.json({ error: 'Failed to submit report' }, { status: 500 });
  }
}
