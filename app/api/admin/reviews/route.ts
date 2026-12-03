import { NextRequest, NextResponse } from 'next/server';
import {
  APPWRITE_COLLECTIONS,
  cmsDeleteByNumericId,
  cmsDeleteWhere,
  cmsListAll,
  cmsUpdateByNumericId,
  query,
  type CmsRow,
} from '@/src/db/cms-store';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';

const timeOf = (value: unknown) => {
  const time = value ? new Date(value as string | Date).getTime() : 0;
  return Number.isNaN(time) ? 0 : time;
};

export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const [allReviews, allApps, allReports] = await Promise.all([
      cmsListAll(APPWRITE_COLLECTIONS.reviews),
      cmsListAll(APPWRITE_COLLECTIONS.apps),
      cmsListAll(APPWRITE_COLLECTIONS.reviewReports),
    ]);

    const appMap = new Map(allApps.map((a) => [a.id, a]));
    const reportsByReview = new Map<number, CmsRow[]>();
    for (const rep of allReports) {
      const list = reportsByReview.get(rep.reviewId) ?? [];
      list.push(rep);
      reportsByReview.set(rep.reviewId, list);
    }

    return NextResponse.json({
      reviews: allReviews
        .sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt))
        .map((r) => ({
          ...r,
          appName: appMap.get(r.appId)?.name ?? `App #${r.appId}`,
          reports: reportsByReview.get(r.id) ?? [],
        })),
      apps: allApps
        .map((a) => ({ id: a.id, name: a.name, slug: a.slug }))
        .sort((a, b) => a.id - b.id),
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

    const updated = await cmsUpdateByNumericId(
      APPWRITE_COLLECTIONS.reviews,
      reviewId,
      { status }
    );

    if (!updated) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    if (status === 'approved' || status === 'hidden' || status === 'rejected') {
      const reports = await cmsListAll(APPWRITE_COLLECTIONS.reviewReports, [
        query.equal('reviewId', reviewId),
      ]);
      await Promise.all(
        reports.map((report) =>
          cmsUpdateByNumericId(APPWRITE_COLLECTIONS.reviewReports, Number(report.id), {
            status: 'resolved',
          }).catch(() => undefined)
        )
      );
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
    await cmsDeleteWhere(APPWRITE_COLLECTIONS.reviewReports, 'reviewId', reviewId);
    await cmsDeleteByNumericId(APPWRITE_COLLECTIONS.reviews, reviewId);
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
