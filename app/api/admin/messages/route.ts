import { NextRequest, NextResponse } from 'next/server';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/src/db/index.ts';
import { contactMessages } from '@/src/db/schema.ts';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';

export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const rows = await db
      .select()
      .from(contactMessages)
      .orderBy(desc(contactMessages.createdAt));
    return NextResponse.json({ messages: rows });
  } catch (err) {
    console.error('Admin messages fetch failed:', err);
    return NextResponse.json({ error: 'Failed to load messages' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ error: 'Invalid message ID' }, { status: 400 });
    }

    const updates: Partial<{ isRead: boolean; status: string }> = {};
    if (typeof body.isRead === 'boolean') updates.isRead = body.isRead;
    if (
      typeof body.status === 'string' &&
      ['new', 'in_progress', 'resolved', 'archived'].includes(body.status)
    ) {
      updates.status = body.status;
    }

    const [updated] = await db
      .update(contactMessages)
      .set(updates)
      .where(eq(contactMessages.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 });
    }

    return NextResponse.json({ ok: true, message: updated });
  } catch (err) {
    console.error('Update message failed:', err);
    return NextResponse.json({ error: 'Failed to update message' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Invalid message ID' }, { status: 400 });
  }

  try {
    await db.delete(contactMessages).where(eq(contactMessages.id, id));
    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'DELETE_MESSAGE',
      entityType: 'contact_message',
      entityId: id,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Delete message failed:', err);
    return NextResponse.json({ error: 'Failed to delete message' }, { status: 500 });
  }
}
