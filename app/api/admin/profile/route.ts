import { NextRequest, NextResponse } from 'next/server';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/src/db/index.ts';
import {
  categories,
  experiences,
  profiles,
  skills,
  websiteSettings,
} from '@/src/db/schema.ts';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';
import {
  experienceSchema,
  profileUpdateSchema,
  skillSchema,
  slugify,
} from '@/lib/validation';

export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const [profileRows, settingRows, skillRows, expRows, catRows] =
      await Promise.all([
        db.select().from(profiles).limit(1),
        db.select().from(websiteSettings),
        db.select().from(skills).orderBy(asc(skills.sortOrder), asc(skills.id)),
        db.select().from(experiences).orderBy(asc(experiences.sortOrder), asc(experiences.id)),
        db.select().from(categories).orderBy(asc(categories.sortOrder)),
      ]);

    const settings: Record<string, string> = {};
    for (const s of settingRows) settings[s.settingKey] = s.settingValue;

    return NextResponse.json({
      profile: profileRows[0] ?? null,
      settings,
      skills: skillRows,
      experiences: expRows,
      categories: catRows,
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
      const [existing] = await db.select().from(profiles).limit(1);
      if (existing) {
        const [updated] = await db
          .update(profiles)
          .set({ ...parsed.data, updatedAt: new Date() })
          .where(eq(profiles.id, existing.id))
          .returning();
        await recordAuditLog({
          actorUid: gate.auth.uid,
          actorEmail: gate.auth.email,
          action: 'UPDATE_PROFILE',
          entityType: 'profile',
          entityId: updated.id,
        });
        return NextResponse.json({ ok: true, profile: updated });
      }
    }

    if (body.section === 'settings' && body.data && typeof body.data === 'object') {
      const entries = Object.entries(body.data as Record<string, unknown>);
      for (const [key, val] of entries) {
        if (typeof key !== 'string' || typeof val !== 'string') continue;
        await db
          .insert(websiteSettings)
          .values({ settingKey: key, settingValue: val, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: websiteSettings.settingKey,
            set: { settingValue: val, updatedAt: new Date() },
          });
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
      const [created] = await db.insert(skills).values(parsed.data).returning();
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
      const [created] = await db.insert(experiences).values(parsed.data).returning();
      return NextResponse.json({ ok: true, experience: created }, { status: 201 });
    }

    if (body.section === 'category') {
      const name = String(body.data?.name ?? '').trim();
      if (name.length < 2) {
        return NextResponse.json({ error: 'Category name required' }, { status: 400 });
      }
      const [created] = await db
        .insert(categories)
        .values({
          name,
          slug: slugify(name),
          description: String(body.data?.description ?? ''),
          sortOrder: Number(body.data?.sortOrder ?? 0),
        })
        .returning();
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
      await db.delete(skills).where(eq(skills.id, id));
      return NextResponse.json({ ok: true });
    }
    if (section === 'experience') {
      await db.delete(experiences).where(eq(experiences.id, id));
      return NextResponse.json({ ok: true });
    }
    if (section === 'category') {
      await db.delete(categories).where(eq(categories.id, id));
      return NextResponse.json({ ok: true });
    }
    return NextResponse.json({ error: 'Invalid section' }, { status: 400 });
  } catch (err) {
    console.error('Admin delete item failed:', err);
    return NextResponse.json({ error: 'Failed to delete item' }, { status: 500 });
  }
}
