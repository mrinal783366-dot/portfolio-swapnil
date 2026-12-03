import { NextRequest, NextResponse } from 'next/server';
import {
  APPWRITE_COLLECTIONS,
  cmsCreateWithNumericId,
  cmsListAll,
  type CmsRow,
} from '@/src/db/cms-store';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';
import { socialAccountSchema } from '@/lib/validation';

const bySort = (a: CmsRow, b: CmsRow) =>
  (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || (a.id ?? 0) - (b.id ?? 0);

export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const rows = await cmsListAll(APPWRITE_COLLECTIONS.socialAccounts);
    return NextResponse.json({ socials: rows.sort(bySort) });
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

    const created = await cmsCreateWithNumericId(
      APPWRITE_COLLECTIONS.socialAccounts,
      parsed.data
    );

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
