import { NextRequest, NextResponse } from 'next/server';
import { asc } from 'drizzle-orm';
import { db } from '@/src/db/index.ts';
import { socialAccounts } from '@/src/db/schema.ts';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';
import { socialAccountSchema } from '@/lib/validation';

export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const rows = await db
      .select()
      .from(socialAccounts)
      .orderBy(asc(socialAccounts.sortOrder), asc(socialAccounts.id));
    return NextResponse.json({ socials: rows });
  } catch (err) {
    console.error('Admin socials fetch failed:', err);
    return NextResponse.json({ error: 'Failed to load social accounts' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const body = await req.json();
    const parsed = socialAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid social account' },
        { status: 400 }
      );
    }

    const [created] = await db
      .insert(socialAccounts)
      .values(parsed.data)
      .returning();

    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'CREATE_SOCIAL',
      entityType: 'social_account',
      entityId: created.id,
      details: `Added ${created.platform} account (${created.username})`,
    });

    return NextResponse.json({ ok: true, social: created }, { status: 201 });
  } catch (err) {
    console.error('Create social failed:', err);
    return NextResponse.json({ error: 'Failed to create social account' }, { status: 500 });
  }
}
