import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  APPWRITE_COLLECTIONS,
  cmsCreateWithNumericId,
  cmsFindOne,
  cmsUpdateByNumericId,
} from '@/src/db/cms-store';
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

    const existing = await cmsFindOne(
      APPWRITE_COLLECTIONS.newsletterSubscribers,
      'email',
      email
    );

    if (existing) {
      if (existing.status === 'active') {
        return NextResponse.json({
          ok: true,
          alreadySubscribed: true,
          message: 'This email address is already subscribed to updates.',
        });
      }

      await cmsUpdateByNumericId(
        APPWRITE_COLLECTIONS.newsletterSubscribers,
        Number(existing.id),
        {
          name: parsed.data.name || existing.name,
          status: 'active',
          confirmationTokenHash: tokenHash,
          confirmedAt: new Date().toISOString(),
          unsubscribedAt: null,
        }
      );

      return NextResponse.json({
        ok: true,
        reactivated: true,
        message: 'Welcome back! Your newsletter subscription is active again.',
      });
    }

    await cmsCreateWithNumericId(APPWRITE_COLLECTIONS.newsletterSubscribers, {
      email,
      name: parsed.data.name ?? '',
      status: 'active',
      confirmationTokenHash: tokenHash,
      subscribedAt: new Date().toISOString(),
      confirmedAt: new Date().toISOString(),
    });

    await cmsCreateWithNumericId(APPWRITE_COLLECTIONS.analyticsEvents, {
      eventName: 'newsletter_subscribe',
      pagePath: '/newsletter',
      deviceCategory: 'desktop',
    });

    await sendTransactionalEmail({
      to: email,
      subject: 'Welcome to Developer & App Release Updates',
      text: `Thanks for subscribing! You will receive concise updates when new apps or posts ship.\n\nTo unsubscribe anytime, visit ${process.env.APP_URL ?? ''}/newsletter/unsubscribe?email=${encodeURIComponent(email)}`,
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
