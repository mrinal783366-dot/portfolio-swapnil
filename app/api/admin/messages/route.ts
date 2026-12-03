import { NextRequest, NextResponse } from 'next/server';
import {
  APPWRITE_COLLECTIONS,
  cmsDeleteByNumericId,
  cmsListAll,
  cmsUpdateByNumericId,
} from '@/src/db/cms-store';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';

const timeOf = (value: unknown) => {
  const time = value ? new Date(value as string | Date).getTime() : 0;
  return Number.isNaN(time) ? 0 : time;
};

export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const rows = await cmsListAll(APPWRITE_COLLECTIONS.contactMessages);
    return NextResponse.json({
      messages: rows.sort((a, b) => timeOf(b.createdAt) - timeOf(a.createdAt)),
    });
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

    const updates: Record<string, unknown> = {};
    if (typeof body.isRead === 'boolean') updates.isRead = body.isRead;
    if (
      typeof body.status === 'string' &&
      ['new', 'in_progress', 'resolved', 'archived'].includes(body.status)
    ) {
      updates.status = body.status;
    }

    const updated = await cmsUpdateByNumericId(
      APPWRITE_COLLECTIONS.contactMessages,
      id,
      updates
    );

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
    await cmsDeleteByNumericId(APPWRITE_COLLECTIONS.contactMessages, id);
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
