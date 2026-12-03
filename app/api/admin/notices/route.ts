import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  APPWRITE_COLLECTIONS,
  cmsFindOne,
  cmsUpdateSetting,
} from '@/src/db/cms-store';
import { parseNoticesSetting, type SiteNotice } from '@/src/db/queries';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';
import { noticeSchema } from '@/lib/validation';

async function loadNoticesAndBanner(): Promise<{
  notices: SiteNotice[];
  announcementBanner: string;
}> {
  const [noticesSetting, bannerSetting] = await Promise.all([
    cmsFindOne(APPWRITE_COLLECTIONS.websiteSettings, 'settingKey', 'site_notices'),
    cmsFindOne(
      APPWRITE_COLLECTIONS.websiteSettings,
      'settingKey',
      'announcement_banner'
    ),
  ]);
  const notices = parseNoticesSetting(
    typeof noticesSetting?.settingValue === 'string'
      ? noticesSetting.settingValue
      : undefined
  );
  return {
    notices: notices.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    announcementBanner:
      typeof bannerSetting?.settingValue === 'string'
        ? bannerSetting.settingValue
        : '',
  };
}

export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const data = await loadNoticesAndBanner();
    return NextResponse.json(data);
  } catch (err) {
    console.error('Load notices failed:', err);
    return NextResponse.json({ error: 'Failed to load notices' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const body = await req.json();
    const parsed = noticeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid notice payload' },
        { status: 400 }
      );
    }

    const { notices } = await loadNoticesAndBanner();
    const created: SiteNotice = {
      id: crypto.randomUUID(),
      title: parsed.data.title,
      message: parsed.data.message,
      type: parsed.data.type,
      linkUrl: parsed.data.linkUrl ?? '',
      linkLabel: parsed.data.linkLabel ?? '',
      isActive: parsed.data.isActive,
      createdAt: new Date().toISOString(),
    };

    const next = [created, ...notices];
    await cmsUpdateSetting('site_notices', JSON.stringify(next));

    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'CREATE_NOTICE',
      entityType: 'notice',
      entityId: created.id,
      details: `Added notice "${created.title}"`,
    });

    return NextResponse.json({ ok: true, notice: created, notices: next }, { status: 201 });
  } catch (err) {
    console.error('Create notice failed:', err);
    return NextResponse.json({ error: 'Failed to create notice' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const body = await req.json();

    if (typeof body.announcementBanner === 'string') {
      const value = body.announcementBanner.trim().slice(0, 500);
      await cmsUpdateSetting('announcement_banner', value);
      await recordAuditLog({
        actorUid: gate.auth.uid,
        actorEmail: gate.auth.email,
        action: 'UPDATE_BANNER',
        entityType: 'website_settings',
        details: value ? `Updated banner: ${value}` : 'Cleared top notice banner',
      });
      return NextResponse.json({ ok: true, announcementBanner: value });
    }

    const noticeId = String(body.id ?? '').trim();
    if (!noticeId) {
      return NextResponse.json({ error: 'Notice ID required' }, { status: 400 });
    }

    const { notices } = await loadNoticesAndBanner();
    const idx = notices.findIndex((n) => n.id === noticeId);
    if (idx === -1) {
      return NextResponse.json({ error: 'Notice not found' }, { status: 404 });
    }

    const existing = notices[idx];
    const updated: SiteNotice = {
      ...existing,
      ...(typeof body.title === 'string' ? { title: body.title.trim() } : {}),
      ...(typeof body.message === 'string' ? { message: body.message.trim() } : {}),
      ...(body.type === 'notice' || body.type === 'update' || body.type === 'alert'
        ? { type: body.type }
        : {}),
      ...(typeof body.linkUrl === 'string' ? { linkUrl: body.linkUrl.trim() } : {}),
      ...(typeof body.linkLabel === 'string'
        ? { linkLabel: body.linkLabel.trim() }
        : {}),
      ...(typeof body.isActive === 'boolean' ? { isActive: body.isActive } : {}),
    };

    const next = [...notices];
    next[idx] = updated;
    await cmsUpdateSetting('site_notices', JSON.stringify(next));

    return NextResponse.json({ ok: true, notice: updated, notices: next });
  } catch (err) {
    console.error('Update notice failed:', err);
    return NextResponse.json({ error: 'Failed to update notice' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Notice ID required' }, { status: 400 });
  }

  try {
    const { notices } = await loadNoticesAndBanner();
    const next = notices.filter((n) => n.id !== id);
    await cmsUpdateSetting('site_notices', JSON.stringify(next));
    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'DELETE_NOTICE',
      entityType: 'notice',
      entityId: id,
    });
    return NextResponse.json({ ok: true, notices: next });
  } catch (err) {
    console.error('Delete notice failed:', err);
    return NextResponse.json({ error: 'Failed to delete notice' }, { status: 500 });
  }
}
