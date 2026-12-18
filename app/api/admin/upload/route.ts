import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import {
  AppwriteRequestError,
  isAllowedAppFile,
  isAllowedImageType,
  isAllowedVideoFile,
  isAppwriteConfigured,
  uploadStorageFile,
} from '@/lib/appwrite/server';
import { recordAuditLog, requireAdmin } from '@/lib/auth-server';
import { checkRateLimit } from '@/lib/rate-limit';

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024;

const ALLOWED_IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'avif',
  'gif',
  'svg',
]);

function sanitizeFilename(rawName: string): string {
  const base = path.basename(rawName || 'file.bin');
  const cleaned = base.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
  return (cleaned || 'upload.bin').slice(0, 120);
}

export async function POST(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  const rl = checkRateLimit(`admin-upload:${gate.auth.uid}`, 40, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many uploads. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 });
    }

    if (file.size <= 0) {
      return NextResponse.json({ error: 'Uploaded file is empty.' }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'File exceeds the 50 MB limit.' },
        { status: 400 }
      );
    }

    const safeName = sanitizeFilename(file.name);
    const ext = safeName.split('.').pop()?.toLowerCase() ?? '';
    const isImg = isAllowedImageType(file.type) || ALLOWED_IMAGE_EXTENSIONS.has(ext);
    const isApp = isAllowedAppFile(safeName, file.type);
    const isVideo = isAllowedVideoFile(safeName, file.type);

    if (!isImg && !isApp && !isVideo) {
      return NextResponse.json(
        { error: `File type ".${ext || 'unknown'}" is not allowed.` },
        { status: 400 }
      );
    }

    if (isAppwriteConfigured()) {
      const uploaded = await uploadStorageFile(file);
      await recordAuditLog({
        actorUid: gate.auth.uid,
        actorEmail: gate.auth.email,
        action: 'UPLOAD_FILE',
        entityType: 'storage',
        entityId: uploaded.fileId,
        details: `Uploaded ${uploaded.name} to Appwrite`,
      });
      return NextResponse.json({
        ok: true,
        fileId: uploaded.fileId,
        fileName: uploaded.name,
        fileSize: uploaded.size,
        mimeType: uploaded.mimeType,
        viewUrl: uploaded.viewUrl,
        downloadUrl: uploaded.downloadUrl,
      });
    }

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    await fs.mkdir(uploadsDir, { recursive: true });

    const uniquePrefix = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
    const storedName = `${uniquePrefix}-${safeName}`;
    const destPath = path.join(uploadsDir, storedName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(destPath, buffer);

    const publicUrl = `/uploads/${storedName}`;
    await recordAuditLog({
      actorUid: gate.auth.uid,
      actorEmail: gate.auth.email,
      action: 'UPLOAD_FILE',
      entityType: 'storage',
      entityId: storedName,
      details: `Uploaded ${safeName} (${file.size} bytes)`,
    });

    return NextResponse.json({
      ok: true,
      fileId: storedName,
      fileName: safeName,
      fileSize: file.size,
      mimeType: file.type || 'application/octet-stream',
      viewUrl: publicUrl,
      downloadUrl: publicUrl,
    });
  } catch (err) {
    console.error('File upload failed:', err);
    const message =
      err instanceof AppwriteRequestError && err.message
        ? err.message
        : 'Unable to upload file right now.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
