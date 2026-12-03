import { NextRequest, NextResponse } from 'next/server';
import {
  APPWRITE_COLLECTIONS,
  cmsCreateWithNumericId,
  cmsDeleteByNumericId,
  cmsFindOne,
  cmsListAll,
  cmsUpdateByNumericId,
} from '@/src/db/cms-store';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';
import { appUpdateSchema, slugify } from '@/lib/validation';

export async function POST(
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

    const body = await req.json();
    const parsed = appUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid update payload' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const changelog = await cmsCreateWithNumericId(
      APPWRITE_COLLECTIONS.appChangelogs,
      {
        appId,
        version: data.version,
        title: data.title,
        description: data.description,
        releaseDate: data.releaseDate,
      }
    );

    await cmsUpdateByNumericId(APPWRITE_COLLECTIONS.apps, appId, {
      version: data.version,
      updatedReleaseDate: data.releaseDate,
    });

    if (data.publishBlogPost) {
      const existingPosts = await cmsListAll(APPWRITE_COLLECTIONS.blogPosts);
      const existingSlugs = new Set(existingPosts.map((p) => String(p.slug)));
      const baseSlug = slugify(`${app.name}-${data.version}-update`);
      let uniqueSlug = baseSlug;
      let counter = 2;
      while (existingSlugs.has(uniqueSlug)) {
        uniqueSlug = `${baseSlug}-${counter}`;
        counter += 1;
      }

      await cmsCreateWithNumericId(APPWRITE_COLLECTIONS.blogPosts, {
        title: `${app.name} v${data.version}: ${data.title}`,
        slug: uniqueSlug,
        excerpt: data.description.slice(0, 260),
        content: `## ${app.name} v${data.version} — ${data.title}\n\n${data.description}\n\nView and download on the [${app.name} page](/apps/${app.slug}).`,
        coverImageUrl: app.coverImageUrl || app.logoUrl || '',
        authorName: 'Swapnil Biswas',
        categoryId: 1,
        contentType: 'App Releases',
        tags: [app.name, `v${data.version}`, 'Update'],
        status: 'published',
        publishedAt: new Date().toISOString(),
        seoTitle: `${app.name} v${data.version} Update`,
        seoDescription: data.description.slice(0, 160),
      });
    }

    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'ADD_APP_UPDATE',
      entityType: 'app',
      entityId: appId,
      details: `Published ${app.name} v${data.version}: ${data.title}`,
    });

    return NextResponse.json({ ok: true, changelog }, { status: 201 });
  } catch (err) {
    console.error('Add app update failed:', err);
    return NextResponse.json({ error: 'Failed to add app update' }, { status: 500 });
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
  const changelogId = Number(req.nextUrl.searchParams.get('changelogId'));
  if (
    !Number.isInteger(appId) ||
    appId <= 0 ||
    !Number.isInteger(changelogId) ||
    changelogId <= 0
  ) {
    return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
  }

  try {
    await cmsDeleteByNumericId(APPWRITE_COLLECTIONS.appChangelogs, changelogId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Delete app update failed:', err);
    return NextResponse.json({ error: 'Failed to delete update' }, { status: 500 });
  }
}
