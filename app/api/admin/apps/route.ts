import { NextRequest, NextResponse } from 'next/server';
import { asc, desc } from 'drizzle-orm';
import { db } from '@/src/db/index.ts';
import {
  appChangelogs,
  appDownloads,
  appFeatures,
  appMedia,
  apps,
  categories,
} from '@/src/db/schema.ts';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';
import { appInputSchema, slugify } from '@/lib/validation';

export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const [allApps, allCategories, allDownloads, allFeatures, allMedia, allChangelogs] =
      await Promise.all([
        db.select().from(apps).orderBy(asc(apps.sortOrder), desc(apps.createdAt)),
        db.select().from(categories).orderBy(asc(categories.sortOrder)),
        db.select().from(appDownloads).orderBy(asc(appDownloads.sortOrder)),
        db.select().from(appFeatures).orderBy(asc(appFeatures.sortOrder)),
        db.select().from(appMedia).orderBy(asc(appMedia.sortOrder)),
        db.select().from(appChangelogs).orderBy(desc(appChangelogs.releaseDate)),
      ]);

    return NextResponse.json({
      apps: allApps.map((app) => ({
        ...app,
        downloads: allDownloads.filter((d) => d.appId === app.id),
        features: allFeatures.filter((f) => f.appId === app.id),
        media: allMedia.filter((m) => m.appId === app.id),
        changelogs: allChangelogs.filter((c) => c.appId === app.id),
      })),
      categories: allCategories,
    });
  } catch (err) {
    console.error('Admin apps fetch failed:', err);
    return NextResponse.json({ error: 'Failed to load apps' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const body = await req.json();
    const normalizedBody = {
      ...body,
      slug: body.slug ? slugify(body.slug) : slugify(body.name ?? ''),
    };
    const parsed = appInputSchema.safeParse(normalizedBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid application data' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const [created] = await db
      .insert(apps)
      .values({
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
      })
      .returning();

    if (data.features.length > 0) {
      await db.insert(appFeatures).values(
        data.features.map((f, idx) => ({
          appId: created.id,
          title: f.title,
          description: f.description,
          icon: f.icon ?? 'Layers',
          sortOrder: idx,
        }))
      );
    }

    if (data.downloads.length > 0) {
      await db.insert(appDownloads).values(
        data.downloads.map((d, idx) => ({
          appId: created.id,
          platform: d.platform,
          label: d.label,
          downloadUrl: d.downloadUrl,
          version: d.version ?? data.version,
          isActive: d.isActive ?? true,
          sortOrder: idx,
        }))
      );
    }

    if (data.media.length > 0) {
      await db.insert(appMedia).values(
        data.media.map((m, idx) => ({
          appId: created.id,
          mediaType: m.mediaType,
          mediaUrl: m.mediaUrl,
          altText: m.altText ?? '',
          sortOrder: idx,
        }))
      );
    }

    if (data.changelogs.length > 0) {
      await db.insert(appChangelogs).values(
        data.changelogs.map((c) => ({
          appId: created.id,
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
      action: 'CREATE_APP',
      entityType: 'app',
      entityId: created.id,
      details: `Created app ${created.name} (${created.slug})`,
    });

    return NextResponse.json({ ok: true, app: created }, { status: 201 });
  } catch (err) {
    console.error('Create app failed:', err);
    return NextResponse.json(
      { error: 'Failed to create application. Ensure the slug is unique.' },
      { status: 500 }
    );
  }
}
