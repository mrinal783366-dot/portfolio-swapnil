import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/src/db/index.ts';
import { socialAccounts } from '@/src/db/schema.ts';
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
      const [updatedQuick] = await db
        .update(socialAccounts)
        .set({
          ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
          ...(typeof body.featured === 'boolean' ? { featured: body.featured } : {}),
          ...(typeof body.sortOrder === 'number' ? { sortOrder: body.sortOrder } : {}),
          updatedAt: new Date(),
        })
        .where(eq(socialAccounts.id, socialId))
        .returning();
      return NextResponse.json({ ok: true, social: updatedQuick });
    }

    const parsed = socialAccountSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid social payload' },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(socialAccounts)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(socialAccounts.id, socialId))
      .returning();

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
    const [deleted] = await db
      .delete(socialAccounts)
      .where(eq(socialAccounts.id, socialId))
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: 'Social account not found' }, { status: 404 });
    }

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
