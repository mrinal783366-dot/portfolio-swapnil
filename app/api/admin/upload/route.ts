import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-server';

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

export async function POST(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'No image file provided' }, { status: 400 });
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: 'Unsupported file type. Upload JPEG, PNG, or WebP images only.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES || file.size === 0) {
      return NextResponse.json(
        { error: 'File size must be between 1 byte and 2 MB.' },
        { status: 400 }
      );
    }

    const uploadDir = path.resolve(process.cwd(), 'public', 'uploads');
    await fs.mkdir(uploadDir, { recursive: true });

    const filename = `${crypto.randomUUID()}.${ext}`;
    const resolvedPath = path.resolve(uploadDir, filename);
    if (!resolvedPath.startsWith(uploadDir + path.sep)) {
      return NextResponse.json({ error: 'Invalid file destination' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    await fs.writeFile(resolvedPath, buffer);

    return NextResponse.json({
      ok: true,
      url: `/uploads/${filename}`,
    });
  } catch (err) {
    console.error('Upload failed:', err);
    return NextResponse.json({ error: 'Failed to upload image' }, { status: 500 });
  }
}
