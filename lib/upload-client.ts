/**
 * Client-side upload helper.
 *
 * Uses direct Appwrite chunked uploads when Appwrite uploader credentials are
 * configured; otherwise falls back automatically to `/api/admin/upload` which
 * saves files locally under `public/uploads/`.
 */

import { prepareImageForUpload, type ImageUploadVariant } from './image-processing';

export interface UploadedFile {
  fileId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  viewUrl: string;
  downloadUrl: string;
}

interface UploadTokenResponse {
  endpoint: string;
  projectId: string;
  bucketId: string;
  jwt: string;
  chunkSize: number;
  maxFileSize: number;
  allowedExtensions: string[];
}

export interface UploadOptions {
  /** Optional bearer token; the HttpOnly admin cookie is used by default. */
  idToken?: string | null;
  /** Called with a 0–100 percentage while chunks upload. */
  onProgress?: (percent: number) => void;
}

export interface ImageUploadOptions extends UploadOptions {
  /** Target slot: icon → 1:1 square, cover → 16:9 banner, auto → resize only. */
  variant?: ImageUploadVariant;
}

function extensionOf(name: string): string {
  const index = name.lastIndexOf('.');
  return index >= 0 ? name.slice(index + 1).toLowerCase() : '';
}

function makeFileId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '');
  }
  let id = '';
  while (id.length < 32) {
    id += Math.random().toString(36).slice(2);
  }
  return id.slice(0, 32);
}

function safeFileName(name: string): string {
  const trimmed = name.trim().replace(/[\\/:*?"<>|]+/g, '-');
  return (trimmed || 'upload.bin').slice(0, 200);
}

function describeAppwriteError(status: number, rawBody: string): string {
  let message = '';
  let type = '';
  try {
    const parsed = JSON.parse(rawBody) as { message?: string; type?: string };
    message = parsed.message ?? '';
    type = parsed.type ?? '';
  } catch {
    message = rawBody.slice(0, 200);
  }

  if (
    status === 403 &&
    (type === 'general_unknown_origin' || /origin/i.test(message))
  ) {
    return 'Upload blocked by Appwrite: this website origin is not registered as a Web platform in the Appwrite project.';
  }
  if (status === 401 || status === 403) {
    return `Appwrite rejected the upload (${status}). Check that the uploader account has file write access to the media bucket.${
      message ? ` ${message}` : ''
    }`;
  }
  if (status === 413) {
    return 'The file is larger than the storage bucket limit.';
  }
  return message || `Upload failed (${status}).`;
}

async function uploadViaServer(
  file: File,
  options: UploadOptions
): Promise<UploadedFile> {
  const headers: Record<string, string> = {};
  if (options.idToken) headers.Authorization = `Bearer ${options.idToken}`;

  const form = new FormData();
  form.append('file', file, safeFileName(file.name));

  const res = await fetch('/api/admin/upload', {
    method: 'POST',
    headers,
    body: form,
    cache: 'no-store',
  });
  const data = (await res.json().catch(() => ({}))) as Partial<UploadedFile> & {
    error?: string;
  };
  if (!res.ok || !data.viewUrl) {
    throw new Error(data.error || 'Upload failed.');
  }
  options.onProgress?.(100);
  return {
    fileId: data.fileId ?? '',
    fileName: data.fileName ?? file.name,
    fileSize: data.fileSize ?? file.size,
    mimeType: data.mimeType ?? (file.type || 'application/octet-stream'),
    viewUrl: data.viewUrl,
    downloadUrl: data.downloadUrl ?? data.viewUrl,
  };
}

export async function uploadFileToStorage(
  file: File,
  options: UploadOptions = {}
): Promise<UploadedFile> {
  const headers: Record<string, string> = {};
  if (options.idToken) headers.Authorization = `Bearer ${options.idToken}`;

  const tokenRes = await fetch('/api/admin/upload-token', {
    method: 'POST',
    headers,
    cache: 'no-store',
  });

  // Local / standalone mode: Appwrite uploader is not configured -> upload via Next.js route.
  if (tokenRes.status === 503) {
    return uploadViaServer(file, options);
  }

  const tokenData = (await tokenRes.json().catch(() => ({}))) as
    | UploadTokenResponse
    | { error?: string };

  if (!tokenRes.ok || !('jwt' in tokenData)) {
    throw new Error(
      ('error' in tokenData && tokenData.error) ||
        'Unable to start an upload session.'
    );
  }

  const token = tokenData as UploadTokenResponse;
  const fileName = safeFileName(file.name);
  const ext = extensionOf(fileName);

  if (!token.allowedExtensions.includes(ext)) {
    throw new Error(
      `Files of type ".${ext || 'unknown'}" are not allowed. Allowed: ${token.allowedExtensions.join(', ')}.`
    );
  }
  if (file.size <= 0) {
    throw new Error('The selected file is empty.');
  }
  if (file.size > token.maxFileSize) {
    throw new Error(
      `The file is too large. Maximum size is ${Math.floor(token.maxFileSize / (1024 * 1024))} MB.`
    );
  }

  const fileId = makeFileId();
  const uploadUrl = `${token.endpoint}/storage/buckets/${token.bucketId}/files`;
  const chunkSize = token.chunkSize;
  const total = file.size;
  const isChunked = total > chunkSize;

  /**
   * Appwrite chunk protocol:
   * - single request (<= chunkSize): plain multipart upload, no Content-Range.
   * - chunked: first chunk carries `Content-Range` and no `x-appwrite-id`; the
   *   response `$id` is then sent as `x-appwrite-id` on every later chunk.
   */
  const sendChunk = async (
    blob: Blob,
    start: number,
    end: number,
    uploadId: string
  ) => {
    const form = new FormData();
    form.append('fileId', fileId);
    form.append('file', blob, fileName);

    const chunkHeaders: Record<string, string> = {
      'X-Appwrite-Project': token.projectId,
      'X-Appwrite-Response-Format': '1.7.0',
      'X-Appwrite-JWT': token.jwt,
    };
    if (isChunked) {
      chunkHeaders['Content-Range'] = `bytes ${start}-${end - 1}/${total}`;
    }
    if (uploadId) {
      chunkHeaders['x-appwrite-id'] = uploadId;
    }

    const res = await fetch(uploadUrl, {
      method: 'POST',
      headers: chunkHeaders,
      body: form,
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(describeAppwriteError(res.status, detail));
    }

    return (await res.json()) as { $id?: string };
  };

  let storedFileId = fileId;

  if (!isChunked) {
    const created = await sendChunk(file, 0, total, '');
    storedFileId = created.$id || fileId;
    options.onProgress?.(100);
  } else {
    let start = 0;
    let uploadId = '';
    while (start < total) {
      const end = Math.min(start + chunkSize, total);
      const created = await sendChunk(file.slice(start, end), start, end, uploadId);
      if (!uploadId) {
        uploadId = created.$id || fileId;
        storedFileId = uploadId;
      }
      start = end;
      options.onProgress?.(Math.min(99, Math.round((start / total) * 100)));
    }
    options.onProgress?.(100);
  }

  const fileUrl = `${token.endpoint}/storage/buckets/${token.bucketId}/files/${storedFileId}`;

  return {
    fileId: storedFileId,
    fileName,
    fileSize: file.size,
    mimeType: file.type || 'application/octet-stream',
    viewUrl: `${fileUrl}/view?project=${token.projectId}`,
    downloadUrl: `${fileUrl}/download?project=${token.projectId}`,
  };
}

/**
 * Prepare an image for its target slot (1:1 icon, 16:9 cover, or auto) and
 * upload it. Falls back to the original file if processing is not possible.
 */
export async function uploadImageToStorage(
  file: File,
  options: ImageUploadOptions = {}
): Promise<UploadedFile> {
  const prepared = await prepareImageForUpload(file, {
    variant: options.variant ?? 'auto',
  });
  return uploadFileToStorage(prepared, options);
}
