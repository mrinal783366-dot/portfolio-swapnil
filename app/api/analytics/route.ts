import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { APPWRITE_COLLECTIONS, cmsCreateWithNumericId } from '@/src/db/cms-store';
import { analyticsEventSchema } from '@/lib/validation';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`analytics:${ip}`, 120, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ ok: true, throttled: true }, { status: 200 });
  }

  try {
    const body = await req.json();
    const parsed = analyticsEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid event payload' }, { status: 400 });
    }

    const ua = req.headers.get('user-agent') ?? '';
    const daySalt = new Date().toISOString().slice(0, 10);
    const sessionIdentifier = crypto
      .createHash('sha256')
      .update(`${ip}:${ua}:${daySalt}`)
      .digest('hex')
      .slice(0, 16);

    await cmsCreateWithNumericId(APPWRITE_COLLECTIONS.analyticsEvents, {
      eventName: parsed.data.eventName,
      pagePath: parsed.data.pagePath,
      appId: parsed.data.appId ?? null,
      socialId: parsed.data.socialId ?? null,
      sessionIdentifier,
      referrer: parsed.data.referrer ?? '',
      deviceCategory: parsed.data.deviceCategory ?? 'desktop',
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Analytics record error:', err);
    return NextResponse.json({ error: 'Failed to record event' }, { status: 500 });
  }
}
