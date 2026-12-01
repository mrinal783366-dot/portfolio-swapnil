import { NextRequest, NextResponse } from 'next/server';
import { asc, desc, eq } from 'drizzle-orm';
import { db } from '@/src/db/index.ts';
import {
  appChangelogs,
  appDownloads,
  appFeatures,
  appMedia,
  apps,
} from '@/src/db/schema.ts';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';
import { appInputSchema, slugify } from '@/lib/validation';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  const { id } = await context.params;
  const appId = Number(id);
  if (!Number.isInteger(appId) || appId <= 0) {
    return NextResponse.json({ error: 'Invalid app ID' }, { status: 400 });
  }

  try {
    const [app] = await db.select().from(apps).where(eq(apps.id, appId)).limit(1);
    if (!app) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    const [features, downloads, media, changelogs] = await Promise.all([
      db.select().from(appFeatures).where(eq(appFeatures.appId, appId)).orderBy(asc(appFeatures.sortOrder)),
      db.select().from(appDownloads).where(eq(appDownloads.appId, appId)).orderBy(asc(appDownloads.sortOrder)),
      db.select().from(appMedia).where(eq(appMedia.appId, appId)).orderBy(asc(appMedia.sortOrder)),
      db.select().from(appChangelogs).where(eq(appChangelogs.appId, appId)).orderBy(desc(appChangelogs.releaseDate)),
    ]);

    return NextResponse.json({ app, features, downloads, media, changelogs });
  } catch (err) {
    console.error('Load app detail failed:', err);
    return NextResponse.json({ error: 'Failed to load application' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  const { id } = await context.params;
  const appId = Number(id);
  if (!Number.isInteger(appId) || appId <= 0) {
    return NextResponse.json({ error: 'Invalid app ID' }, { status: 400 });
  }

  try {
    const body = await req.json();

    // Support quick toggle updates (e.g., featured, isPublished, status)
    if (body._quickPatch) {
      const [updatedQuick] = await db
        .update(apps)
        .set({
          ...(typeof body.featured === 'boolean' ? { featured: body.featured } : {}),
          ...(typeof body.isPublished === 'boolean' ? { isPublished: body.isPublished } : {}),
          ...(typeof body.status === 'string' ? { status: body.status } : {}),
          ...(typeof body.sortOrder === 'number' ? { sortOrder: body.sortOrder } : {}),
          updatedAt: new Date(),
        })
        .where(eq(apps.id, appId))
        .returning();

      await recordAuditLog({
        actorUid: gate.auth.uid,
        actorEmail: gate.auth.email,
        action: 'QUICK_UPDATE_APP',
        entityType: 'app',
        entityId: appId,
        details: `Quick updated app ${updatedQuick?.name ?? appId}`,
      });

      return NextResponse.json({ ok: true, app: updatedQuick });
    }

    const normalizedBody = {
      ...body,
      slug: body.slug ? slugify(body.slug) : slugify(body.name ?? ''),
    };
    const parsed = appInputSchema.safeParse(normalizedBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid application payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const [updated] = await db
      .update(apps)
      .set({
        name: data.name,
        slug: data.slug,
        shortDescription: data.shortDescription,
        fullDescription: data.fullDescription,
        categoryId: data.categoryId ?? null,
        logoUrl: data.logoUrl ?? '',
        coverImageUrl: data.coverImageUrl ?? '',
        version: data.version,
        releaseDate: data.releaseDate ?? '',
        updatedReleaseDate: data.updatedReleaseDate ?? '',
        status: data.status,
        featured: data.featured,
        isPublished: data.isPublished,
        isProjectOnly: data.isProjectOnly,
        platforms: data.platforms,
        purposeUseCases: data.purposeUseCases ?? '',
        technicalSpecs: data.technicalSpecs ?? '',
        minimumRequirements: data.minimumRequirements ?? '',
        upcomingFeatures: data.upcomingFeatures ?? '',
        privacyPolicyUrl: data.privacyPolicyUrl || '/privacy',
        termsUrl: data.termsUrl || '/terms',
        sortOrder: data.sortOrder,
        updatedAt: new Date(),
      })
      .where(eq(apps.id, appId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    // Replace nested collections cleanly
    await db.delete(appFeatures).where(eq(appFeatures.appId, appId));
    if (data.features.length > 0) {
      await db.insert(appFeatures).values(
        data.features.map((f, idx) => ({
          appId,
          title: f.title,
          description: f.description,
          icon: f.icon ?? 'Layers',
          sortOrder: idx,
        }))
      );
    }

    await db.delete(appDownloads).where(eq(appDownloads.appId, appId));
    if (data.downloads.length > 0) {
      await db.insert(appDownloads).values(
        data.downloads.map((d, idx) => ({
          appId,
          platform: d.platform,
          label: d.label,
          downloadUrl: d.downloadUrl,
          version: d.version ?? data.version,
          isActive: d.isActive ?? true,
          sortOrder: idx,
        }))
      );
    }

    await db.delete(appMedia).where(eq(appMedia.appId, appId));
    if (data.media.length > 0) {
      await db.insert(appMedia).values(
        data.media.map((m, idx) => ({
          appId,
          mediaType: m.mediaType,
          mediaUrl: m.mediaUrl,
          altText: m.altText ?? '',
          sortOrder: idx,
        }))
      );
    }

    await db.delete(appChangelogs).where(eq(appChangelogs.appId, appId));
    if (data.changelogs.length > 0) {
      await db.insert(appChangelogs).values(
        data.changelogs.map((c) => ({
          appId,
          version: c.version,
          title: c.title,
          description: c.description,
          releaseDate: c.releaseDate,
        }))
      );
    }

    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'UPDATE_APP',
      entityType: 'app',
      entityId: appId,
      details: `Updated app ${updated.name} (v${updated.version})`,
    });

    return NextResponse.json({ ok: true, app: updated });
  } catch (err) {
    console.error('Update app failed:', err);
    return NextResponse.json({ error: 'Failed to update application' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  const { id } = await context.params;
  const appId = Number(id);
  if (!Number.isInteger(appId) || appId <= 0) {
    return NextResponse.json({ error: 'Invalid app ID' }, { status: 400 });
  }

  try {
    const [deleted] = await db.delete(apps).where(eq(apps.id, appId)).returning();
    if (!deleted) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'DELETE_APP',
      entityType: 'app',
      entityId: appId,
      details: `Deleted app ${deleted.name}`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Delete app failed:', err);
    return NextResponse.json({ error: 'Failed to delete application' }, { status: 500 });
  }
}
