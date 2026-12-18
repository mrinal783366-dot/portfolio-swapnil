import { NextRequest, NextResponse } from 'next/server';
import {
  APPWRITE_COLLECTIONS,
  cmsCreateManyWithNumericIds,
  cmsDeleteByNumericId,
  cmsDeleteWhere,
  cmsFindOne,
  cmsListAll,
  cmsUpdateByNumericId,
  query,
  type CmsRow,
} from '@/src/db/cms-store';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';
import { appInputSchema, slugify } from '@/lib/validation';

const bySort = (a: CmsRow, b: CmsRow) =>
  (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || (a.id ?? 0) - (b.id ?? 0);

async function loadNested(appId: number) {
  const [features, downloads, media, changelogs] = await Promise.all([
    cmsListAll(APPWRITE_COLLECTIONS.appFeatures, [query.equal('appId', appId)]),
    cmsListAll(APPWRITE_COLLECTIONS.appDownloads, [query.equal('appId', appId)]),
    cmsListAll(APPWRITE_COLLECTIONS.appMedia, [query.equal('appId', appId)]),
    cmsListAll(APPWRITE_COLLECTIONS.appChangelogs, [query.equal('appId', appId)]),
  ]);

  return {
    features: features.sort(bySort),
    downloads: downloads.sort(bySort),
    media: media.sort(bySort),
    changelogs: changelogs.sort((a, b) =>
      String(b.releaseDate).localeCompare(String(a.releaseDate))
    ),
  };
}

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
    const app = await cmsFindOne(APPWRITE_COLLECTIONS.apps, 'id', appId);
    if (!app) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    const nested = await loadNested(appId);
    return NextResponse.json({ app, ...nested });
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
    const existing = await cmsFindOne(APPWRITE_COLLECTIONS.apps, 'id', appId);
    if (!existing) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    if (body._quickPatch) {
      const updatedQuick = await cmsUpdateByNumericId(
        APPWRITE_COLLECTIONS.apps,
        appId,
        {
          ...(typeof body.featured === 'boolean' ? { featured: body.featured } : {}),
          ...(typeof body.isPublished === 'boolean'
            ? { isPublished: body.isPublished }
            : {}),
          ...(typeof body.isProjectOnly === 'boolean'
            ? { isProjectOnly: body.isProjectOnly }
            : {}),
          ...(typeof body.status === 'string' ? { status: body.status } : {}),
          ...(typeof body.version === 'string' ? { version: body.version } : {}),
          ...(typeof body.sortOrder === 'number' ? { sortOrder: body.sortOrder } : {}),
        }
      );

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
      fullDescription:
        String(body.fullDescription ?? '').trim() ||
        String(body.shortDescription ?? '').trim(),
    };
    const parsed = appInputSchema.safeParse(normalizedBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid application payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const updated = await cmsUpdateByNumericId(APPWRITE_COLLECTIONS.apps, appId, {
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
      cmsDeleteWhere(APPWRITE_COLLECTIONS.appFeatures, 'appId', appId),
      cmsDeleteWhere(APPWRITE_COLLECTIONS.appDownloads, 'appId', appId),
      cmsDeleteWhere(APPWRITE_COLLECTIONS.appMedia, 'appId', appId),
      cmsDeleteWhere(APPWRITE_COLLECTIONS.appChangelogs, 'appId', appId),
    ]);

    await Promise.all([
      cmsCreateManyWithNumericIds(
        APPWRITE_COLLECTIONS.appFeatures,
        data.features.map((f, idx) => ({
          appId,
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
            appId,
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
          appId,
          mediaType: m.mediaType,
          mediaUrl: m.mediaUrl,
          altText: m.altText ?? '',
          sortOrder: idx,
        }))
      ),
      cmsCreateManyWithNumericIds(
        APPWRITE_COLLECTIONS.appChangelogs,
        data.changelogs.map((c) => ({
          appId,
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
      action: 'UPDATE_APP',
      entityType: 'app',
      entityId: appId,
      details: `Updated app ${updated?.name ?? data.name} (v${data.version})`,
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
    const app = await cmsFindOne(APPWRITE_COLLECTIONS.apps, 'id', appId);
    if (!app) {
      return NextResponse.json({ error: 'Application not found' }, { status: 404 });
    }

    await Promise.all([
      cmsDeleteWhere(APPWRITE_COLLECTIONS.appFeatures, 'appId', appId),
      cmsDeleteWhere(APPWRITE_COLLECTIONS.appDownloads, 'appId', appId),
      cmsDeleteWhere(APPWRITE_COLLECTIONS.appMedia, 'appId', appId),
      cmsDeleteWhere(APPWRITE_COLLECTIONS.appChangelogs, 'appId', appId),
    ]);
    await cmsDeleteByNumericId(APPWRITE_COLLECTIONS.apps, appId);

    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'DELETE_APP',
      entityType: 'app',
      entityId: appId,
      details: `Deleted app ${app.name}`,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Delete app failed:', err);
    return NextResponse.json({ error: 'Failed to delete application' }, { status: 500 });
  }
}
