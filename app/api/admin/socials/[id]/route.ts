import { NextRequest, NextResponse } from 'next/server';
import {
  APPWRITE_COLLECTIONS,
  cmsDeleteByNumericId,
  cmsFindOne,
  cmsUpdateByNumericId,
} from '@/src/db/cms-store';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';
import { socialAccountSchema } from '@/lib/validation';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  const { id } = await context.params;
  const socialId = Number(id);
  if (!Number.isInteger(socialId) || socialId <= 0) {
    return NextResponse.json({ error: 'Invalid social ID' }, { status: 400 });
  }

  try {
    const body = await req.json();
    if (body._quickPatch) {
      const updatedQuick = await cmsUpdateByNumericId(
        APPWRITE_COLLECTIONS.socialAccounts,
        socialId,
        {
          ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
          ...(typeof body.featured === 'boolean' ? { featured: body.featured } : {}),
          ...(typeof body.sortOrder === 'number' ? { sortOrder: body.sortOrder } : {}),
        }
      );
      if (!updatedQuick) {
        return NextResponse.json({ error: 'Social account not found' }, { status: 404 });
      }
      return NextResponse.json({ ok: true, social: updatedQuick });
    }

    const parsed = socialAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid social payload' },
        { status: 400 }
      );
    }

    const updated = await cmsUpdateByNumericId(
      APPWRITE_COLLECTIONS.socialAccounts,
      socialId,
      parsed.data
    );

    if (!updated) {
      return NextResponse.json({ error: 'Social account not found' }, { status: 404 });
    }

    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'UPDATE_SOCIAL',
      entityType: 'social_account',
      entityId: socialId,
      details: `Updated ${updated.platform} (${updated.username})`,
    });

    return NextResponse.json({ ok: true, social: updated });
  } catch (err) {
    console.error('Update social failed:', err);
    return NextResponse.json({ error: 'Failed to update social account' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  const { id } = await context.params;
  const socialId = Number(id);
  if (!Number.isInteger(socialId) || socialId <= 0) {
    return NextResponse.json({ error: 'Invalid social ID' }, { status: 400 });
  }

  try {
    const deleted = await cmsFindOne(
      APPWRITE_COLLECTIONS.socialAccounts,
      'id',
      socialId
    );
    if (!deleted) {
      return NextResponse.json({ error: 'Social account not found' }, { status: 404 });
    }

    await cmsDeleteByNumericId(APPWRITE_COLLECTIONS.socialAccounts, socialId);

    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'DELETE_SOCIAL',
      entityType: 'social_account',
      entityId: socialId,
      details: `Removed ${deleted.platform} (${deleted.username})`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Delete social failed:', err);
    return NextResponse.json({ error: 'Failed to delete social account' }, { status: 500 });
  }
}
