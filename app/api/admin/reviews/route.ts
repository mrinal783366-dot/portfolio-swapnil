import { NextRequest, NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/src/db/index.ts';
import { apps, reviewReports, reviews } from '@/src/db/schema.ts';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';

export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const [allReviews, allApps, allReports] = await Promise.all([
      db.select().from(reviews).orderBy(desc(reviews.createdAt)),
      db.select({ id: apps.id, name: apps.name, slug: apps.slug }).from(apps),
      db.select().from(reviewReports).orderBy(desc(reviewReports.createdAt)),
    ]);

    const appMap = new Map(allApps.map((a) => [a.id, a]));
    const reportsByReview = new Map<number, typeof allReports>();
    for (const rep of allReports) {
      const list = reportsByReview.get(rep.reviewId) ?? [];
      list.push(rep);
      reportsByReview.set(rep.reviewId, list);
    }

    return NextResponse.json({
      reviews: allReviews.map((r) => ({
        ...r,
        appName: appMap.get(r.appId)?.name ?? `App #${r.appId}`,
        reports: reportsByReview.get(r.id) ?? [],
      })),
      apps: allApps,
    });
  } catch (err) {
    console.error('Admin reviews fetch failed:', err);
    return NextResponse.json({ error: 'Failed to load reviews' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const body = await req.json();
    const reviewId = Number(body.reviewId);
    const status = String(body.status ?? '');
    if (
      !Number.isInteger(reviewId) ||
      reviewId <= 0 ||
      !['approved', 'pending', 'rejected', 'hidden'].includes(status)
    ) {
      return NextResponse.json({ error: 'Invalid review moderation payload' }, { status: 400 });
    }

    const [updated] = await db
      .update(reviews)
      .set({ status, updatedAt: new Date() })
      .where(eq(reviews.id, reviewId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    if (status === 'approved' || status === 'hidden' || status === 'rejected') {
      await db
        .update(reviewReports)
        .set({ status: 'resolved' })
        .where(eq(reviewReports.reviewId, reviewId));
    }

    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'MODERATE_REVIEW',
      entityType: 'review',
      entityId: reviewId,
      details: `Set review #${reviewId} status to ${status}`,
    });

    return NextResponse.json({ ok: true, review: updated });
  } catch (err) {
    console.error('Review moderation failed:', err);
    return NextResponse.json({ error: 'Failed to moderate review' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  const reviewId = Number(req.nextUrl.searchParams.get('id'));
  if (!Number.isInteger(reviewId) || reviewId <= 0) {
    return NextResponse.json({ error: 'Invalid review ID' }, { status: 400 });
  }

  try {
    await db.delete(reviews).where(eq(reviews.id, reviewId));
    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'DELETE_REVIEW',
      entityType: 'review',
      entityId: reviewId,
      details: `Deleted review #${reviewId}`,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Delete review failed:', err);
    return NextResponse.json({ error: 'Failed to delete review' }, { status: 500 });
  }
}
