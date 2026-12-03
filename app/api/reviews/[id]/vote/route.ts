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
    const existingReview = await cmsFindOne(
      APPWRITE_COLLECTIONS.reviews,
      'id',
      reviewId
    );
    if (!existingReview) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    const votes = await cmsListAll('review_votes', [
      query.equal('reviewId', reviewId),
    ]);
    const existingVote = votes.find((v) => v.userId === gate.auth.userId);

    let voted = false;
    if (existingVote) {
      await cmsDeleteByNumericId('review_votes', Number(existingVote.id));
      voted = false;
    } else {
      await cmsCreateWithNumericId('review_votes', {
        reviewId,
        userId: gate.auth.userId,
      });
      voted = true;
    }

    const updatedVotes = await cmsListAll('review_votes', [
      query.equal('reviewId', reviewId),
    ]);
    const helpfulCount = updatedVotes.length;
    await cmsUpdateByNumericId(APPWRITE_COLLECTIONS.reviews, reviewId, {
      helpfulCount,
    });

    return NextResponse.json({ ok: true, voted, helpfulCount });
  } catch (err) {
    console.error('Review vote toggle failed:', err);
    return NextResponse.json({ error: 'Failed to update vote' }, { status: 500 });
  }
}
