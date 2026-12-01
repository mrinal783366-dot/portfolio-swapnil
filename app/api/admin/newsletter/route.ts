import { NextRequest, NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/src/db/index.ts';
import { newsletterSubscribers } from '@/src/db/schema.ts';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';
import { isEmailProviderConfigured, sendTransactionalEmail } from '@/lib/email';

export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const rows = await db
      .select({
        id: newsletterSubscribers.id,
        email: newsletterSubscribers.email,
        name: newsletterSubscribers.name,
        status: newsletterSubscribers.status,
        subscribedAt: newsletterSubscribers.subscribedAt,
        unsubscribedAt: newsletterSubscribers.unsubscribedAt,
      })
      .from(newsletterSubscribers)
      .orderBy(desc(newsletterSubscribers.subscribedAt));

    if (req.nextUrl.searchParams.get('format') === 'csv') {
      const header = 'email,name,status,subscribed_at';
      const lines = rows.map(
        (r) =>
          `"${r.email.replace(/"/g, '""')}","${(r.name ?? '').replace(/"/g, '""')}","${r.status}","${r.subscribedAt.toISOString()}"`
      );
      return new NextResponse([header, ...lines].join('\n'), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="subscribers.csv"',
        },
      });
    }

    return NextResponse.json({
      subscribers: rows,
      emailProviderConfigured: isEmailProviderConfigured(),
    });
  } catch (err) {
    console.error('Admin newsletter fetch failed:', err);
    return NextResponse.json({ error: 'Failed to load subscribers' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const body = await req.json();
    const id = Number(body.id);
    const status = String(body.status ?? '');
    if (!Number.isInteger(id) || id <= 0 || !['active', 'unsubscribed'].includes(status)) {
      return NextResponse.json({ error: 'Invalid subscriber update' }, { status: 400 });
    }

    const [updated] = await db
      .update(newsletterSubscribers)
      .set({
        status,
        unsubscribedAt: status === 'unsubscribed' ? new Date() : null,
      })
      .where(eq(newsletterSubscribers.id, id))
      .returning();

    return NextResponse.json({ ok: true, subscriber: updated });
  } catch (err) {
    console.error('Subscriber update failed:', err);
    return NextResponse.json({ error: 'Failed to update subscriber' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  if (!isEmailProviderConfigured()) {
    return NextResponse.json(
      {
        error:
          'Email delivery is not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL in server environment secrets before sending campaigns.',
      },
      { status: 400 }
    );
  }

  try {
    const body = await req.json();
    const subject = String(body.subject ?? '').trim();
    const message = String(body.message ?? '').trim();
    if (subject.length < 3 || message.length < 10) {
      return NextResponse.json(
        { error: 'Campaign subject and message are required.' },
        { status: 400 }
      );
    }

    const activeSubs = await db
      .select({ email: newsletterSubscribers.email })
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.status, 'active'));

    if (activeSubs.length === 0) {
      return NextResponse.json(
        { error: 'There are no active subscribers to email.' },
        { status: 400 }
      );
    }

    let sentCount = 0;
    for (const sub of activeSubs) {
      const res = await sendTransactionalEmail({
        to: sub.email,
        subject,
        text: message,
      });
      if (res.sent) sentCount += 1;
    }

    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'SEND_CAMPAIGN',
      entityType: 'newsletter',
      details: `Sent "${subject}" to ${sentCount}/${activeSubs.length} subscribers`,
    });

    return NextResponse.json({ ok: true, sentCount, total: activeSubs.length });
  } catch (err) {
    console.error('Campaign send failed:', err);
    return NextResponse.json({ error: 'Campaign send failed' }, { status: 500 });
  }
}
