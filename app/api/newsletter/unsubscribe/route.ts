import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  APPWRITE_COLLECTIONS,
  cmsFindOne,
  cmsUpdateByNumericId,
} from '@/src/db/cms-store';

const unsubscribeSchema = z.object({
  email: z.string().trim().email(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = unsubscribeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await cmsFindOne(
      APPWRITE_COLLECTIONS.newsletterSubscribers,
      'email',
      email
    );

    if (!existing) {
      return NextResponse.json(
        { error: 'No subscription found for that email address.' },
        { status: 404 }
      );
    }

    await cmsUpdateByNumericId(
      APPWRITE_COLLECTIONS.newsletterSubscribers,
      Number(existing.id),
      {
        status: 'unsubscribed',
        unsubscribedAt: new Date().toISOString(),
      }
    );

    return NextResponse.json({
      ok: true,
      message: 'You have been unsubscribed from future newsletter emails.',
    });
  } catch (err) {
    console.error('Unsubscribe error:', err);
    return NextResponse.json({ error: 'Unable to process unsubscribe.' }, { status: 500 });
  }
}
