import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/src/db/index.ts';
import { analyticsEvents, newsletterSubscribers } from '@/src/db/schema.ts';
import { newsletterSubscribeSchema } from '@/lib/validation';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { sendTransactionalEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`newsletter:${ip}`, 8, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Please wait ${rl.retryAfterSeconds}s before trying again.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = newsletterSubscribeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid email address' },
        { status: 400 }
      );
    }

    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return NextResponse.json({ ok: true, message: 'Subscribed.' });
    }

    const email = parsed.data.email.toLowerCase();
    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    const [existing] = await db
      .select()
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.email, email))
      .limit(1);

    if (existing) {
      if (existing.status === 'active') {
        return NextResponse.json({
          ok: true,
          alreadySubscribed: true,
          message: 'This email address is already subscribed to updates.',
        });
      }

      await db
        .update(newsletterSubscribers)
        .set({
          name: parsed.data.name || existing.name,
          status: 'active',
          confirmationTokenHash: tokenHash,
          confirmedAt: new Date(),
          unsubscribedAt: null,
        })
        .where(eq(newsletterSubscribers.id, existing.id));

      return NextResponse.json({
        ok: true,
        reactivated: true,
        message: 'Welcome back! Your newsletter subscription is active again.',
      });
    }

    await db.insert(newsletterSubscribers).values({
      email,
      name: parsed.data.name ?? '',
      status: 'active',
      confirmationTokenHash: tokenHash,
      confirmedAt: new Date(),
    });

    await db.insert(analyticsEvents).values({
      eventName: 'newsletter_subscribe',
      pagePath: '/newsletter',
      deviceCategory: 'desktop',
    });

    await sendTransactionalEmail({
      to: email,
      subject: 'Welcome to Developer & App Release Updates',
      text: `Thanks for subscribing! You will receive concise updates when new apps or essays ship.\n\nTo unsubscribe anytime, visit ${process.env.APP_URL ?? ''}/newsletter/unsubscribe?email=${encodeURIComponent(email)}`,
    });

    return NextResponse.json({
      ok: true,
      message: 'You are subscribed! You will receive new app releases and build updates.',
    });
  } catch (err) {
    console.error('Newsletter subscription failed:', err);
    return NextResponse.json(
      { error: 'Subscription failed. Please try again.' },
      { status: 500 }
    );
  }
}
