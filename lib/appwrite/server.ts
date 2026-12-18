/**
 * Server-only Appwrite REST helpers.
 *
 * The portfolio collections and storage bucket are intentionally locked down
 * so that only the server-side service account can read or write them. Public
 * visitors never talk to Appwrite directly and never need an account.
 */

export const APPWRITE_COLLECTIONS = {
  profiles: 'profiles',
  websiteSettings: 'website_settings',
  categories: 'categories',
  apps: 'apps',
  appFeatures: 'app_features',
  appMedia: 'app_media',
  appDownloads: 'app_downloads',
  appChangelogs: 'app_changelogs',
  socialAccounts: 'social_accounts',
  reviews: 'reviews',
  reviewReports: 'review_reports',
  contactMessages: 'contact_messages',
  blogCategories: 'blog_categories',
  blogPosts: 'blog_posts',
  skills: 'skills',
  experiences: 'experiences',
  newsletterSubscribers: 'newsletter_subscribers',
  analyticsEvents: 'analytics_events',
  auditLogs: 'audit_logs',
} as const;

export type AppwriteCollection =
  (typeof APPWRITE_COLLECTIONS)[keyof typeof APPWRITE_COLLECTIONS];

const DATE_KEYS = new Set([
  'createdAt',
  'updatedAt',
  'publishedAt',
  'subscribedAt',
  'confirmedAt',
  'unsubscribedAt',
]);

export class AppwriteRequestError extends Error {
  status: number;
  type: string;

  constructor(message: string, status: number, type = '') {
    super(message);
    this.name = 'AppwriteRequestError';
    this.status = status;
    this.type = type;
  }
}

function env(name: string): string {
  return (process.env[name] ?? '').trim();
}

export function getAppwriteConfig() {
  return {
    endpoint: env('APPWRITE_ENDPOINT').replace(/\/+$/, ''),
    projectId: env('APPWRITE_PROJECT_ID'),
    databaseId: env('APPWRITE_DATABASE_ID') || 'portfolio',
    bucketId: env('APPWRITE_BUCKET_ID') || 'media',
  };
}

export function isAppwriteConfigured(): boolean {
  const { endpoint, projectId } = getAppwriteConfig();
  const hasServerAuth = Boolean(
    env('APPWRITE_API_KEY') ||
      env('APPWRITE_SESSION') ||
      (env('APPWRITE_SERVICE_EMAIL') && env('APPWRITE_SERVICE_PASSWORD'))
  );
  return Boolean(endpoint && projectId && hasServerAuth);
}

let sessionCookie: string | null = null;
let sessionLogin: Promise<string> | null = null;
let envSessionFailed = false;

async function createServiceSession(): Promise<string> {
  const { endpoint, projectId } = getAppwriteConfig();
  const email = env('APPWRITE_SERVICE_EMAIL');
  const password = env('APPWRITE_SERVICE_PASSWORD');

  if (!email || !password) {
    throw new AppwriteRequestError(
      'Appwrite server credentials are not configured. Set APPWRITE_API_KEY or APPWRITE_SERVICE_EMAIL / APPWRITE_SERVICE_PASSWORD.',
      503,
      'missing_credentials'
    );
  }

  const res = await fetch(`${endpoint}/account/sessions/email`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Appwrite-Project': projectId,
      'X-Appwrite-Response-Format': '1.7.0',
    },
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
  });

  if (!res.ok) {
    const text = await res.text();
    throw new AppwriteRequestError(
      `Appwrite service login failed (${res.status}): ${text.slice(0, 300)}`,
      res.status,
      'service_login_failed'
    );
  }

  const setCookies =
    typeof res.headers.getSetCookie === 'function'
      ? res.headers.getSetCookie()
      : [res.headers.get('set-cookie') ?? ''];
  const cookie = setCookies
    .map((value) => value.split(';')[0]?.trim() ?? '')
    .find((value) => value.startsWith('a_session_'));

  if (!cookie) {
    throw new AppwriteRequestError(
      'Appwrite service login succeeded but no session cookie was returned.',
      500,
      'service_login_cookie_missing'
    );
  }

  sessionCookie = cookie;
  return cookie;
}

async function getAuthHeaders(forceLogin = false): Promise<Record<string, string>> {
  const apiKey = env('APPWRITE_API_KEY');
  if (apiKey) {
    return { 'X-Appwrite-Key': apiKey };
  }

  if (!forceLogin && !envSessionFailed) {
    const configuredSession = env('APPWRITE_SESSION');
    if (configuredSession) {
      return { Cookie: configuredSession };
    }
  }

  if (!forceLogin && sessionCookie) {
    return { Cookie: sessionCookie };
  }

  if (!sessionLogin) {
    sessionLogin = createServiceSession().finally(() => {
      sessionLogin = null;
    });
  }
  const cookie = await sessionLogin;
  return { Cookie: cookie };
}

export async function appwriteFetch(
  path: string,
  init: RequestInit = {},
  retry = true
): Promise<Response> {
  const { endpoint, projectId } = getAppwriteConfig();
  if (!endpoint || !projectId) {
    throw new AppwriteRequestError(
      'Appwrite is not configured. Set APPWRITE_ENDPOINT and APPWRITE_PROJECT_ID.',
      503,
      'missing_configuration'
    );
  }

  const headers = new Headers(init.headers);
  headers.set('X-Appwrite-Project', projectId);
  headers.set('X-Appwrite-Response-Format', '1.7.0');
  if (!headers.has('Content-Type') && init.body && !(init.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  const authHeaders = await getAuthHeaders();
  for (const [key, value] of Object.entries(authHeaders)) {
    headers.set(key, value);
  }

  const res = await fetch(`${endpoint}${path}`, {
    ...init,
    headers,
    cache: init.cache ?? 'no-store',
  });

  if (res.status === 401 && retry && !env('APPWRITE_API_KEY')) {
    // The long-lived session in the environment may have expired or been
    // revoked. Fall back to logging in with the service account credentials.
    envSessionFailed = true;
    sessionCookie = null;
    return appwriteFetch(path, init, false);
  }

  return res;
}

async function readJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = null;
  }

  if (!res.ok) {
    const body = parsed as { message?: string; type?: string } | null;
    throw new AppwriteRequestError(
      body?.message || text.slice(0, 300) || `Appwrite request failed (${res.status})`,
      res.status,
      body?.type ?? ''
    );
  }

  return parsed as T;
}

export interface AppwriteQuery {
  method: string;
  attribute?: string;
  values?: unknown[];
}

export const query = {
  equal: (attribute: string, value: unknown): AppwriteQuery => ({
    method: 'equal',
    attribute,
    values: [value],
  }),
  notEqual: (attribute: string, value: unknown): AppwriteQuery => ({
    method: 'notEqual',
    attribute,
    values: [value],
  }),
  greaterThanEqual: (attribute: string, value: unknown): AppwriteQuery => ({
    method: 'greaterThanEqual',
    attribute,
    values: [value],
  }),
  lessThan: (attribute: string, value: unknown): AppwriteQuery => ({
    method: 'lessThan',
    attribute,
    values: [value],
  }),
  isNull: (attribute: string): AppwriteQuery => ({ method: 'isNull', attribute }),
  isNotNull: (attribute: string): AppwriteQuery => ({
    method: 'isNotNull',
    attribute,
  }),
  search: (attribute: string, value: string): AppwriteQuery => ({
    method: 'search',
    attribute,
    values: [value],
  }),
  orderAsc: (attribute: string): AppwriteQuery => ({
    method: 'orderAsc',
    attribute,
  }),
  orderDesc: (attribute: string): AppwriteQuery => ({
    method: 'orderDesc',
    attribute,
  }),
  limit: (value: number): AppwriteQuery => ({ method: 'limit', values: [value] }),
  offset: (value: number): AppwriteQuery => ({ method: 'offset', values: [value] }),
  select: (values: string[]): AppwriteQuery => ({ method: 'select', values }),
};

export interface AppwriteDocument {
  $id: string;
  $createdAt: string;
  $updatedAt: string;
  $permissions?: string[];
  [key: string]: unknown;
}

function decodeDate(value: unknown): unknown {
  if (typeof value !== 'string' || !value) return value;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed;
}

/** Convert Appwrite's system fields to the shape the existing UI expects. */
export function normalizeDocument<T = Record<string, any>>(
  doc: AppwriteDocument | null | undefined
): T {
  if (!doc) return doc as unknown as T;
  const out: Record<string, unknown> = { ...doc };

  if (typeof out.id === 'string' && out.id.trim() !== '' && !Number.isNaN(Number(out.id))) {
    out.id = Number(out.id);
  }

  out.createdAt = decodeDate(doc.$createdAt);
  out.updatedAt = decodeDate(doc.$updatedAt);

  for (const key of DATE_KEYS) {
    if (out[key] != null) out[key] = decodeDate(out[key]);
  }

  if (out.platforms == null) out.platforms = [];
  if (out.interests == null) out.interests = [];
  if (out.tags == null) out.tags = [];
  if (out.helpfulCount == null) out.helpfulCount = 0;
  if (out.sortOrder == null) out.sortOrder = 0;

  return out as T;
}

function buildQueryString(queries: AppwriteQuery[]): string {
  const params = new URLSearchParams();
  for (const q of queries) {
    params.append('queries[]', JSON.stringify(q));
  }
  const serialized = params.toString();
  return serialized ? `?${serialized}` : '';
}

export async function listDocuments<T = Record<string, any>>(
  collection: AppwriteCollection | string,
  queries: AppwriteQuery[] = [],
  options: { limit?: number; total?: boolean } = {}
): Promise<{ documents: T[]; total: number }> {
  const { databaseId } = getAppwriteConfig();
  const effectiveQueries = [...queries];
  if (!effectiveQueries.some((q) => q.method === 'limit')) {
    effectiveQueries.push(query.limit(options.limit ?? 100));
  }

  const res = await appwriteFetch(
    `/databases/${encodeURIComponent(databaseId)}/collections/${encodeURIComponent(
      collection
    )}/documents${buildQueryString(effectiveQueries)}`
  );
  const payload = await readJson<{ total: number; documents: AppwriteDocument[] }>(res);
  return {
    total: payload.total ?? payload.documents?.length ?? 0,
    documents: (payload.documents ?? []).map((doc) => normalizeDocument<T>(doc)),
  };
}

export async function listAllDocuments<T = Record<string, any>>(
  collection: AppwriteCollection | string,
  queries: AppwriteQuery[] = [],
  pageSize = 100
): Promise<T[]> {
  const all: T[] = [];
  const filters = queries.filter((q) => !['limit', 'offset'].includes(q.method));
  let offset = 0;

  for (let page = 0; page < 500; page += 1) {
    const { documents, total } = await listDocuments<T>(collection, [
      ...filters,
      query.limit(pageSize),
      query.offset(offset),
    ]);
    all.push(...documents);
    offset += documents.length;
    if (documents.length < pageSize || all.length >= total) break;
  }

  return all;
}

export async function getDocument<T = Record<string, any>>(
  collection: AppwriteCollection | string,
  documentId: string
): Promise<T | null> {
  const { databaseId } = getAppwriteConfig();
  const res = await appwriteFetch(
    `/databases/${encodeURIComponent(databaseId)}/collections/${encodeURIComponent(
      collection
    )}/documents/${encodeURIComponent(documentId)}`
  );
  if (res.status === 404) return null;
  const doc = await readJson<AppwriteDocument>(res);
  return normalizeDocument<T>(doc);
}

export async function findOneDocument<T = Record<string, any>>(
  collection: AppwriteCollection | string,
  key: string,
  value: unknown
): Promise<T | null> {
  const { documents } = await listDocuments<T>(collection, [
    query.equal(key, value),
    query.limit(1),
  ]);
  return documents[0] ?? null;
}

/** Resolve an Appwrite document id from the integer id used across the app. */
export async function findDocumentIdByNumericId(
  collection: AppwriteCollection | string,
  numericId: number
): Promise<string | null> {
  const doc = await findOneDocument<AppwriteDocument>(collection, 'id', numericId);
  return doc?.$id ?? null;
}

export async function updateByNumericId<T = Record<string, any>>(
  collection: AppwriteCollection | string,
  numericId: number,
  data: Record<string, unknown>
): Promise<T | null> {
  const documentId = await findDocumentIdByNumericId(collection, numericId);
  if (!documentId) return null;
  return updateDocument<T>(collection, documentId, data);
}

export async function deleteByNumericId(
  collection: AppwriteCollection | string,
  numericId: number
): Promise<boolean> {
  const documentId = await findDocumentIdByNumericId(collection, numericId);
  if (!documentId) return false;
  await deleteDocument(collection, documentId);
  return true;
}

export async function createDocument<T = Record<string, any>>(
  collection: AppwriteCollection | string,
  data: Record<string, unknown>,
  documentId = 'unique()'
): Promise<T> {
  const { databaseId } = getAppwriteConfig();
  const res = await appwriteFetch(
    `/databases/${encodeURIComponent(databaseId)}/collections/${encodeURIComponent(
      collection
    )}/documents`,
    {
      method: 'POST',
      body: JSON.stringify({ documentId, data }),
    }
  );
  const doc = await readJson<AppwriteDocument>(res);
  return normalizeDocument<T>(doc);
}

export async function updateDocument<T = Record<string, any>>(
  collection: AppwriteCollection | string,
  documentId: string,
  data: Record<string, unknown>
): Promise<T> {
  const { databaseId } = getAppwriteConfig();
  const res = await appwriteFetch(
    `/databases/${encodeURIComponent(databaseId)}/collections/${encodeURIComponent(
      collection
    )}/documents/${encodeURIComponent(documentId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ data }),
    }
  );
  const doc = await readJson<AppwriteDocument>(res);
  return normalizeDocument<T>(doc);
}

export async function deleteDocument(
  collection: AppwriteCollection | string,
  documentId: string
): Promise<void> {
  const { databaseId } = getAppwriteConfig();
  const res = await appwriteFetch(
    `/databases/${encodeURIComponent(databaseId)}/collections/${encodeURIComponent(
      collection
    )}/documents/${encodeURIComponent(documentId)}`,
    { method: 'DELETE' }
  );
  if (!res.ok && res.status !== 404) {
    await readJson(res);
  }
}

export async function deleteDocumentsWhere(
  collection: AppwriteCollection | string,
  key: string,
  value: unknown
): Promise<number> {
  const docs = await listAllDocuments<AppwriteDocument>(collection, [
    query.equal(key, value),
  ]);
  await Promise.allSettled(
    docs.map((doc) =>
      deleteDocument(collection, doc.$id).catch((err) => {
        console.error(`Failed to delete ${collection}/${doc.$id}:`, err);
      })
    )
  );
  return docs.length;
}

let writeQueue: Promise<unknown> = Promise.resolve();

function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task, task);
  writeQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function cleanData(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined && key !== '$id' && key !== '$createdAt' && key !== '$updatedAt') {
      out[key] = value;
    }
  }
  return out;
}

export async function getNextNumericId(
  collection: AppwriteCollection | string
): Promise<number> {
  const { documents } = await listDocuments<{ id: number }>(collection, [
    query.orderDesc('id'),
    query.limit(1),
  ]);
  const current = Number(documents[0]?.id ?? 0);
  return (Number.isFinite(current) ? current : 0) + 1;
}

/** Create a document while assigning the next numeric id atomically per process. */
export async function createWithNumericId<T = Record<string, any>>(
  collection: AppwriteCollection | string,
  data: Record<string, unknown>
): Promise<T> {
  return enqueueWrite(async () => {
    const id = await getNextNumericId(collection);
    return createDocument<T>(collection, { ...cleanData(data), id });
  });
}

export async function createManyWithNumericIds<T = Record<string, any>>(
  collection: AppwriteCollection | string,
  rows: Array<Record<string, unknown>>
): Promise<T[]> {
  if (rows.length === 0) return [];
  return enqueueWrite(async () => {
    const firstId = await getNextNumericId(collection);
    const created: T[] = [];
    for (let i = 0; i < rows.length; i += 1) {
      created.push(
        await createDocument<T>(collection, {
          ...cleanData(rows[i]),
          id: firstId + i,
        })
      );
    }
    return created;
  });
}

export interface UploadedStorageFile {
  fileId: string;
  name: string;
  mimeType: string;
  size: number;
  viewUrl: string;
  downloadUrl: string;
}

export async function uploadStorageFile(
  file: File,
  fileId = 'unique()'
): Promise<UploadedStorageFile> {
  const { bucketId } = getAppwriteConfig();
  const form = new FormData();
  form.append('fileId', fileId);
  form.append('file', file, file.name || 'upload.bin');

  const res = await appwriteFetch(
    `/storage/buckets/${encodeURIComponent(bucketId)}/files`,
    { method: 'POST', body: form }
  );
  const payload = await readJson<{
    $id: string;
    name: string;
    mimeType: string;
    sizeOriginal: number;
  }>(res);

  return {
    fileId: payload.$id,
    name: payload.name,
    mimeType: payload.mimeType,
    size: payload.sizeOriginal,
    viewUrl: storageFileViewUrl(payload.$id),
    downloadUrl: storageFileDownloadUrl(payload.$id),
  };
}

export async function deleteStorageFile(fileId: string): Promise<void> {
  const { bucketId } = getAppwriteConfig();
  const res = await appwriteFetch(
    `/storage/buckets/${encodeURIComponent(bucketId)}/files/${encodeURIComponent(fileId)}`,
    { method: 'DELETE' }
  );
  if (!res.ok && res.status !== 404) {
    await readJson(res);
  }
}

export function storageFileViewUrl(fileId: string): string {
  const { endpoint, projectId, bucketId } = getAppwriteConfig();
  return `${endpoint}/storage/buckets/${encodeURIComponent(
    bucketId
  )}/files/${encodeURIComponent(fileId)}/view?project=${encodeURIComponent(projectId)}`;
}

export function storageFileDownloadUrl(fileId: string): string {
  const { endpoint, projectId, bucketId } = getAppwriteConfig();
  return `${endpoint}/storage/buckets/${encodeURIComponent(
    bucketId
  )}/files/${encodeURIComponent(fileId)}/download?project=${encodeURIComponent(projectId)}`;
}

/** Basic guard used by image fields and the upload endpoint. */
export function isAllowedImageType(mimeType: string): boolean {
  return ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'].includes(
    mimeType
  );
}

export function isAllowedVideoFile(name: string, mimeType: string): boolean {
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  return (
    ['mp4', 'webm', 'mov', 'm4v'].includes(extension) ||
    mimeType.startsWith('video/')
  );
}

export function isAllowedAppFile(name: string, mimeType: string): boolean {
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  const allowedExtensions = new Set([
    'apk',
    'aab',
    'apks',
    'xapk',
    'exe',
    'msi',
    'dmg',
    'pkg',
    'deb',
    'rpm',
    'appimage',
    'zip',
    '7z',
    'tar',
    'gz',
    'tgz',
    'ipa',
    'bin',
    'jar',
    'pdf',
  ]);
  if (allowedExtensions.has(extension)) return true;
  return (
    mimeType.startsWith('application/') ||
    mimeType === 'application/octet-stream' ||
    mimeType === ''
  );
}
