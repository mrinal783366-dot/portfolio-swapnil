import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { NextRequest, NextResponse } from 'next/server';
import {
  appwriteFetch,
  getAppwriteConfig,
  isAppwriteConfigured,
} from '@/lib/appwrite/server';
import {
  APPWRITE_COLLECTIONS,
  cmsCreateWithNumericId,
  cmsFindOne,
} from '@/src/db/cms-store';

const MIME_BY_EXT: Record<string, string> = {
  apk: 'application/vnd.android.package-archive',
  aab: 'application/octet-stream',
  apks: 'application/octet-stream',
  xapk: 'application/octet-stream',
  zip: 'application/zip',
  '7z': 'application/x-7z-compressed',
  tar: 'application/x-tar',
  gz: 'application/gzip',
  tgz: 'application/gzip',
  exe: 'application/vnd.microsoft.portable-executable',
  msi: 'application/x-msi',
  dmg: 'application/x-apple-diskimage',
  pkg: 'application/octet-stream',
  deb: 'application/vnd.debian.binary-package',
  rpm: 'application/x-rpm',
  appimage: 'application/octet-stream',
  ipa: 'application/octet-stream',
  pdf: 'application/pdf',
  jar: 'application/java-archive',
};

function normalizeExternalDownloadUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  // Convert Google Drive "view" links to direct download links automatically.
  const gdriveMatch = trimmed.match(
    /^https?:\/\/drive\.google\.com\/file\/d\/([^/]+)\//i
  );
  if (gdriveMatch?.[1]) {
    return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(
      gdriveMatch[1]
    )}`;
  }
  return trimmed;
}

function safeDownloadFilename(name: string): string {
  const base = path.basename(name || 'app-download.bin');
  return base.replace(/["\\\r\n]+/g, '_') || 'app-download.bin';
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const downloadId = Number(id);
  if (!Number.isInteger(downloadId) || downloadId <= 0) {
    return NextResponse.json({ error: 'Invalid download ID' }, { status: 400 });
  }

  try {
    const dl = await cmsFindOne(
      APPWRITE_COLLECTIONS.appDownloads,
      'id',
      downloadId
    );
    if (!dl || dl.isActive === false) {
      return NextResponse.json({ error: 'Download not found' }, { status: 404 });
    }

    // Best-effort download click analytics (never blocks download)
    const ua = req.headers.get('user-agent') ?? '';
    const deviceCategory = /mobile|android|iphone/i.test(ua)
      ? 'mobile'
      : /ipad|tablet/i.test(ua)
        ? 'tablet'
        : 'desktop';
    void cmsCreateWithNumericId(APPWRITE_COLLECTIONS.analyticsEvents, {
      eventName: 'download_click',
      pagePath: `/api/downloads/${downloadId}`,
      appId: Number(dl.appId) || null,
      deviceCategory,
    }).catch(() => undefined);

    const rawUrl = String(dl.downloadUrl ?? '').trim();
    const storedFileId = String(dl.fileId ?? '').trim();

    // 1. Local file saved in public/uploads/
    if (rawUrl.startsWith('/uploads/')) {
      const relative = rawUrl.replace(/^\/+/, '');
      const uploadsRoot = path.resolve(process.cwd(), 'public', 'uploads');
      const targetPath = path.resolve(process.cwd(), 'public', relative);

      if (!targetPath.startsWith(uploadsRoot + path.sep)) {
        return NextResponse.json({ error: 'Invalid file path' }, { status: 400 });
      }

      const stat = await fs.stat(targetPath).catch(() => null);
      if (!stat || !stat.isFile()) {
        return NextResponse.json({ error: 'File not found' }, { status: 404 });
      }

      const fileName = safeDownloadFilename(
        String(dl.fileName || path.basename(targetPath)).replace(
          /^\d+-[a-f0-9]+-/i,
          ''
        )
      );
      const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
      const contentType = MIME_BY_EXT[ext] ?? 'application/octet-stream';
      const webStream = Readable.toWeb(
        fsSync.createReadStream(targetPath)
      ) as ReadableStream;

      return new NextResponse(webStream, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Disposition': `attachment; filename="${fileName}"`,
          'Content-Length': String(stat.size),
          'Cache-Control': 'public, max-age=3600',
        },
      });
    }

    // 2. Appwrite Storage file (stream through server so locked-down buckets also work directly)
    if (storedFileId && isAppwriteConfigured()) {
      const { bucketId } = getAppwriteConfig();
      const upstream = await appwriteFetch(
        `/storage/buckets/${encodeURIComponent(bucketId)}/files/${encodeURIComponent(
          storedFileId
        )}/download`
      );
      if (upstream.ok && upstream.body) {
        const fileName = safeDownloadFilename(
          String(dl.fileName || `app-${downloadId}.bin`)
        );
        const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
        const contentType =
          MIME_BY_EXT[ext] ??
          upstream.headers.get('content-type') ??
          'application/octet-stream';
        const headers = new Headers();
        headers.set('Content-Type', contentType);
        headers.set('Content-Disposition', `attachment; filename="${fileName}"`);
        const contentLength = upstream.headers.get('content-length');
        if (contentLength) headers.set('Content-Length', contentLength);
        return new NextResponse(upstream.body, { status: 200, headers });
      }
    }

    // 3. External URL or other relative path
    if (!rawUrl) {
      return NextResponse.json(
        { error: 'No download URL configured' },
        { status: 404 }
      );
    }

    const targetUrl = rawUrl.startsWith('/')
      ? new URL(rawUrl, req.nextUrl.origin).toString()
      : normalizeExternalDownloadUrl(rawUrl);

    return NextResponse.redirect(targetUrl, 302);
  } catch (err) {
    console.error('Download route error:', err);
    return NextResponse.json(
      { error: 'Unable to start download.' },
      { status: 500 }
    );
  }
}
