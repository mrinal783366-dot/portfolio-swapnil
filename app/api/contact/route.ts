import { NextRequest, NextResponse } from 'next/server';
import { APPWRITE_COLLECTIONS, cmsCreateWithNumericId } from '@/src/db/cms-store';
import { getSiteIdentity } from '@/src/db/queries.ts';
import { contactSchema } from '@/lib/validation';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { sendTransactionalEmail } from '@/lib/email';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`contact:${ip}`, 5, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Please try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid form fields' },
        { status: 400 }
      );
    }

    // Honeypot bot check
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      return NextResponse.json({ ok: true, message: 'Message received.' });
    }

    const created = await cmsCreateWithNumericId(
      APPWRITE_COLLECTIONS.contactMessages,
      {
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject,
        category: parsed.data.category,
        message: parsed.data.message,
        status: 'new',
        isRead: false,
      }
    );

    await cmsCreateWithNumericId(APPWRITE_COLLECTIONS.analyticsEvents, {
      eventName: 'contact_submit',
      pagePath: '/contact',
      deviceCategory: 'desktop',
    });

    const identity = await getSiteIdentity();
    let emailNotified = false;
    if (identity.profile.contactEmail) {
      const emailRes = await sendTransactionalEmail({
        to: identity.profile.contactEmail,
        subject: `[Portfolio Inquiry: ${parsed.data.category}] ${parsed.data.subject}`,
        text: `From: ${parsed.data.name} (${parsed.data.email})\nCategory: ${parsed.data.category}\n\n${parsed.data.message}`,
      });
      emailNotified = emailRes.sent;
    }

    return NextResponse.json({
      ok: true,
      id: created.id,
      emailNotified,
      message: 'Your message has been delivered to the developer inbox.',
    });
  } catch (err) {
    console.error('Contact form submission failed:', err);
    return NextResponse.json(
      { error: 'Unable to send message right now. Please try again later.' },
      { status: 500 }
    );
  }
}
