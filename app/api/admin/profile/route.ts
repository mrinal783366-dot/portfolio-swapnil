import { NextRequest, NextResponse } from 'next/server';
import {
  APPWRITE_COLLECTIONS,
  cmsCreateWithNumericId,
  cmsDeleteByNumericId,
  cmsListAll,
  cmsUpdateSetting,
  cmsUpsertPrimaryProfile,
  type CmsRow,
} from '@/src/db/cms-store';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';
import {
  experienceSchema,
  profileUpdateSchema,
  skillSchema,
  slugify,
} from '@/lib/validation';

const bySort = (a: CmsRow, b: CmsRow) =>
  (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || (a.id ?? 0) - (b.id ?? 0);

export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const [profileRows, settingRows, skillRows, expRows, catRows] =
      await Promise.all([
        cmsListAll(APPWRITE_COLLECTIONS.profiles),
        cmsListAll(APPWRITE_COLLECTIONS.websiteSettings),
        cmsListAll(APPWRITE_COLLECTIONS.skills),
        cmsListAll(APPWRITE_COLLECTIONS.experiences),
        cmsListAll(APPWRITE_COLLECTIONS.categories),
      ]);

    const settings: Record<string, string> = {};
    for (const s of settingRows) settings[s.settingKey] = s.settingValue ?? '';

    return NextResponse.json({
      profile: profileRows.find((p) => p.isPrimary) ?? profileRows[0] ?? null,
      settings,
      skills: skillRows.sort(bySort),
      experiences: expRows.sort(bySort),
      categories: catRows.sort(bySort),
    });
  } catch (err) {
    console.error('Admin profile fetch failed:', err);
    return NextResponse.json({ error: 'Failed to load profile data' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const body = await req.json();

    if (body.section === 'profile') {
      const parsed = profileUpdateSchema.safeParse(body.data);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? 'Invalid profile fields' },
          { status: 400 }
        );
      }

      const data = {
        ...parsed.data,
        avatarUrl: parsed.data.avatarUrl ?? '',
        location: parsed.data.location ?? '',
        whatsappUrl: parsed.data.whatsappUrl ?? '',
        futureGoals: parsed.data.futureGoals ?? '',
      };

      const updated = await cmsUpsertPrimaryProfile(data);

      await recordAuditLog({
        actorUid: gate.auth.uid,
        actorEmail: gate.auth.email,
        action: 'UPDATE_PROFILE',
        entityType: 'profile',
        entityId: updated.id,
      });
      return NextResponse.json({ ok: true, profile: updated });
    }

    if (body.section === 'settings' && body.data && typeof body.data === 'object') {
      const entries = Object.entries(body.data as Record<string, unknown>);
      for (const [key, val] of entries) {
        if (typeof key !== 'string' || typeof val !== 'string') continue;
        await cmsUpdateSetting(key, val.slice(0, 14000));
      }
      await recordAuditLog({
        actorUid: gate.auth.uid,
        actorEmail: gate.auth.email,
        action: 'UPDATE_SETTINGS',
        entityType: 'website_settings',
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Unknown update section' }, { status: 400 });
  } catch (err) {
    console.error('Admin profile update failed:', err);
    return NextResponse.json({ error: 'Failed to save changes' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const body = await req.json();

    if (body.section === 'skill') {
      const parsed = skillSchema.safeParse(body.data);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? 'Invalid skill' },
          { status: 400 }
        );
      }
      const created = await cmsCreateWithNumericId(
        APPWRITE_COLLECTIONS.skills,
        parsed.data
      );
      return NextResponse.json({ ok: true, skill: created }, { status: 201 });
    }

    if (body.section === 'experience') {
      const parsed = experienceSchema.safeParse(body.data);
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? 'Invalid experience' },
          { status: 400 }
        );
      }
      const created = await cmsCreateWithNumericId(
        APPWRITE_COLLECTIONS.experiences,
        parsed.data
      );
      return NextResponse.json({ ok: true, experience: created }, { status: 201 });
    }

    if (body.section === 'category') {
      const name = String(body.data?.name ?? '').trim();
      if (name.length < 2) {
        return NextResponse.json({ error: 'Category name required' }, { status: 400 });
      }
      const created = await cmsCreateWithNumericId(APPWRITE_COLLECTIONS.categories, {
        name: name.slice(0, 160),
        slug: slugify(name),
        description: String(body.data?.description ?? '').slice(0, 500),
        sortOrder: Number(body.data?.sortOrder ?? 0),
      });
      return NextResponse.json({ ok: true, category: created }, { status: 201 });
    }

    return NextResponse.json({ error: 'Invalid section' }, { status: 400 });
  } catch (err) {
    console.error('Admin create item failed:', err);
    return NextResponse.json({ error: 'Failed to add item' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  const section = req.nextUrl.searchParams.get('section');
  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  }

  try {
    if (section === 'skill') {
      await cmsDeleteByNumericId(APPWRITE_COLLECTIONS.skills, id);
      return NextResponse.json({ ok: true });
    }
    if (section === 'experience') {
      await cmsDeleteByNumericId(APPWRITE_COLLECTIONS.experiences, id);
      return NextResponse.json({ ok: true });
    }
    if (section === 'category') {
      await cmsDeleteByNumericId(APPWRITE_COLLECTIONS.categories, id);
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: 'Invalid section' }, { status: 400 });
  } catch (err) {
    console.error('Admin delete item failed:', err);
    return NextResponse.json({ error: 'Failed to delete item' }, { status: 500 });
  }
}
