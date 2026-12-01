import { NextRequest, NextResponse } from 'next/server';
import { and, count, eq } from 'drizzle-orm';
import { db } from '@/src/db/index.ts';
import { reviews, reviewVotes } from '@/src/db/schema.ts';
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
    const [existingReview] = await db
      .select()
      .from(reviews)
      .where(eq(reviews.id, reviewId))
      .limit(1);

    if (!existingReview) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    const [existingVote] = await db
      .select()
      .from(reviewVotes)
      .where(
        and(
          eq(reviewVotes.reviewId, reviewId),
          eq(reviewVotes.userId, gate.auth.userId)
        )
      )
      .limit(1);

    let voted = false;
    if (existingVote) {
      await db.delete(reviewVotes).where(eq(reviewVotes.id, existingVote.id));
      voted = false;
    } else {
      await db.insert(reviewVotes).values({
        reviewId,
        userId: gate.auth.userId,
      });
      voted = true;
    }

    const [{ total }] = await db
      .select({ total: count() })
      .from(reviewVotes)
      .where(eq(reviewVotes.reviewId, reviewId));

    const helpfulCount = Number(total);
    await db
      .update(reviews)
      .set({ helpfulCount })
      .where(eq(reviews.id, reviewId));

    return NextResponse.json({ ok: true, voted, helpfulCount });
  } catch (err) {
    console.error('Review vote toggle failed:', err);
    return NextResponse.json({ error: 'Failed to update vote' }, { status: 500 });
  }
}
