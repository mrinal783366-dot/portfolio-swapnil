import { NextRequest, NextResponse } from 'next/server';
import {
  APPWRITE_COLLECTIONS,
  cmsCreateManyWithNumericIds,
  cmsCreateWithNumericId,
  cmsListAll,
  type CmsRow,
} from '@/src/db/cms-store';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';
import { appInputSchema, slugify } from '@/lib/validation';

const bySort = (a: CmsRow, b: CmsRow) =>
  (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || (a.id ?? 0) - (b.id ?? 0);

export async function GET(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const [allApps, allCategories, allDownloads, allFeatures, allMedia, allChangelogs] =
      await Promise.all([
        cmsListAll(APPWRITE_COLLECTIONS.apps),
        cmsListAll(APPWRITE_COLLECTIONS.categories),
        cmsListAll(APPWRITE_COLLECTIONS.appDownloads),
        cmsListAll(APPWRITE_COLLECTIONS.appFeatures),
        cmsListAll(APPWRITE_COLLECTIONS.appMedia),
        cmsListAll(APPWRITE_COLLECTIONS.appChangelogs),
      ]);

    return NextResponse.json({
      apps: allApps
        .sort(
          (a, b) =>
            bySort(a, b) ||
            String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''))
        )
        .map((app) => ({
          ...app,
          platforms: Array.isArray(app.platforms) ? app.platforms : [],
          downloads: allDownloads.filter((d) => d.appId === app.id).sort(bySort),
          features: allFeatures.filter((f) => f.appId === app.id).sort(bySort),
          media: allMedia.filter((m) => m.appId === app.id).sort(bySort),
          changelogs: allChangelogs
            .filter((c) => c.appId === app.id)
            .sort((a, b) =>
              String(b.releaseDate).localeCompare(String(a.releaseDate))
            ),
        })),
      categories: allCategories.sort(bySort),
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
    const baseSlug = body.slug ? slugify(body.slug) : slugify(body.name ?? '');
    const existingApps = await cmsListAll(APPWRITE_COLLECTIONS.apps);
    const existingSlugs = new Set(existingApps.map((a) => String(a.slug)));
    let uniqueSlug = baseSlug;
    let counter = 2;
    while (existingSlugs.has(uniqueSlug)) {
      uniqueSlug = `${baseSlug}-${counter}`;
      counter += 1;
    }

    const normalizedBody = {
      ...body,
      slug: uniqueSlug,
      fullDescription:
        String(body.fullDescription ?? '').trim() ||
        String(body.shortDescription ?? '').trim(),
    };
    const parsed = appInputSchema.safeParse(normalizedBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid application data' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const created = await cmsCreateWithNumericId(APPWRITE_COLLECTIONS.apps, {
      name: data.name,
      slug: data.slug,
      shortDescription: data.shortDescription,
      fullDescription: data.fullDescription || data.shortDescription,
      categoryId: data.categoryId ?? null,
      // Icon (logo) and cover are independent media slots — never cross-fill.
      logoUrl: data.logoUrl || '',
      coverImageUrl: data.coverImageUrl || '',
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
    });

    await Promise.all([
      cmsCreateManyWithNumericIds(
        APPWRITE_COLLECTIONS.appFeatures,
        data.features.map((f, idx) => ({
          appId: created.id,
          title: f.title,
          description: f.description,
          icon: f.icon ?? 'Layers',
          sortOrder: idx,
        }))
      ),
      cmsCreateManyWithNumericIds(
        APPWRITE_COLLECTIONS.appDownloads,
        data.downloads
          .filter((d) => d.downloadUrl.trim().length > 0)
          .map((d, idx) => ({
            appId: created.id,
            platform: d.platform,
            label: d.label,
            downloadUrl: d.downloadUrl,
            fileId: d.fileId ?? '',
            fileName: d.fileName ?? '',
            fileSize: d.fileSize ?? 0,
            version: d.version ?? data.version,
            isActive: d.isActive ?? true,
            sortOrder: idx,
          }))
      ),
      cmsCreateManyWithNumericIds(
        APPWRITE_COLLECTIONS.appMedia,
        data.media.map((m, idx) => ({
          appId: created.id,
          mediaType: m.mediaType,
          mediaUrl: m.mediaUrl,
          altText: m.altText ?? '',
          sortOrder: idx,
        }))
      ),
      cmsCreateManyWithNumericIds(
        APPWRITE_COLLECTIONS.appChangelogs,
        data.changelogs.map((c) => ({
          appId: created.id,
          version: c.version,
          title: c.title,
          description: c.description,
          releaseDate: c.releaseDate,
        }))
      ),
    ]);

    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'CREATE_APP',
      entityType: 'app',
      entityId: created.id,
      details: `Created app ${created.name} (${created.status})`,
    });

    return NextResponse.json({ ok: true, app: created }, { status: 201 });
  } catch (err) {
    console.error('Create app failed:', err);
    return NextResponse.json(
      { error: 'Failed to create application.' },
      { status: 500 }
    );
  }
}
