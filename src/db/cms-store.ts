import fs from 'node:fs/promises';
import path from 'node:path';
import {
  APPWRITE_COLLECTIONS,
  createDocument,
  createManyWithNumericIds,
  createWithNumericId,
  deleteByNumericId,
  deleteDocumentsWhere,
  findOneDocument,
  isAppwriteConfigured,
  listAllDocuments,
  query,
  updateByNumericId,
  updateDocument,
  type AppwriteQuery,
} from '@/lib/appwrite/server';

export type CmsRow = any;

const DATA_FILE_PATH = path.join(process.cwd(), 'src', 'db', 'demo-data.json');

const DATE_FIELDS = new Set([
  'createdAt',
  'updatedAt',
  'publishedAt',
  'subscribedAt',
  'confirmedAt',
  'unsubscribedAt',
]);

/** Maps Appwrite snake_case collection names to JSON keys in demo-data.json. */
const COLLECTION_KEY_MAP: Record<string, string> = {
  profiles: 'profiles',
  website_settings: 'websiteSettings',
  websiteSettings: 'websiteSettings',
  categories: 'categories',
  apps: 'apps',
  app_features: 'appFeatures',
  appFeatures: 'appFeatures',
  app_media: 'appMedia',
  appMedia: 'appMedia',
  app_downloads: 'appDownloads',
  appDownloads: 'appDownloads',
  app_changelogs: 'appChangelogs',
  appChangelogs: 'appChangelogs',
  social_accounts: 'socialAccounts',
  socialAccounts: 'socialAccounts',
  reviews: 'reviews',
  review_votes: 'reviewVotes',
  reviewVotes: 'reviewVotes',
  review_reports: 'reviewReports',
  reviewReports: 'reviewReports',
  contact_messages: 'contactMessages',
  contactMessages: 'contactMessages',
  blog_categories: 'blogCategories',
  blogCategories: 'blogCategories',
  blog_posts: 'blogPosts',
  blogPosts: 'blogPosts',
  skills: 'skills',
  experiences: 'experiences',
  newsletter_subscribers: 'newsletterSubscribers',
  newsletterSubscribers: 'newsletterSubscribers',
  analytics_events: 'analyticsEvents',
  analyticsEvents: 'analyticsEvents',
  audit_logs: 'auditLogs',
  auditLogs: 'auditLogs',
};

function resolveKey(collection: string): string {
  return COLLECTION_KEY_MAP[collection] ?? collection;
}

function reviveRow(row: Record<string, unknown>): CmsRow {
  const out: CmsRow = { ...row };
  for (const key of DATE_FIELDS) {
    const val = out[key];
    if (typeof val === 'string' && val) {
      const parsed = new Date(val);
      if (!Number.isNaN(parsed.getTime())) {
        out[key] = parsed;
      }
    }
  }
  if (out.platforms === undefined && 'slug' in out && 'version' in out) {
    out.platforms = [];
  }
  return out;
}

function serializeStore(store: Record<string, CmsRow[]>): string {
  return JSON.stringify(store, null, 2);
}

let fileQueue: Promise<unknown> = Promise.resolve();

function enqueueFileTask<T>(task: () => Promise<T>): Promise<T> {
  const next = fileQueue.then(task, task);
  fileQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function readLocalStore(): Promise<Record<string, CmsRow[]>> {
  try {
    const raw = await fs.readFile(DATA_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const result: Record<string, CmsRow[]> = {};
    for (const [k, v] of Object.entries(parsed)) {
      result[k] = Array.isArray(v)
        ? v.map((item) => reviveRow((item ?? {}) as Record<string, unknown>))
        : [];
    }
    return result;
  } catch (err: any) {
    if (err?.code === 'ENOENT') {
      return {};
    }
    throw err;
  }
}

async function writeLocalStore(store: Record<string, CmsRow[]>): Promise<void> {
  await fs.mkdir(path.dirname(DATA_FILE_PATH), { recursive: true });
  const tempPath = `${DATA_FILE_PATH}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, serializeStore(store), 'utf8');
  await fs.rename(tempPath, DATA_FILE_PATH);
}

export function isRemoteCmsEnabled(): boolean {
  if (process.env.DEMO_MODE === '1') return false;
  return isAppwriteConfigured();
}

function applyLocalFilters(rows: CmsRow[], filters: AppwriteQuery[] = []): CmsRow[] {
  let out = [...rows];
  for (const f of filters) {
    if (f.method === 'equal' && f.attribute && f.values) {
      const target = f.values[0];
      out = out.filter((r) => r[f.attribute!] === target);
    } else if (f.method === 'notEqual' && f.attribute && f.values) {
      const target = f.values[0];
      out = out.filter((r) => r[f.attribute!] !== target);
    } else if (f.method === 'orderAsc' && f.attribute) {
      const attr = f.attribute;
      out.sort((a, b) => String(a[attr] ?? '').localeCompare(String(b[attr] ?? '')));
    } else if (f.method === 'orderDesc' && f.attribute) {
      const attr = f.attribute;
      out.sort((a, b) => String(b[attr] ?? '').localeCompare(String(a[attr] ?? '')));
    }
  }
  return out;
}

export async function cmsListAll(
  collection: string,
  filters: AppwriteQuery[] = []
): Promise<CmsRow[]> {
  if (isRemoteCmsEnabled()) {
    return listAllDocuments<CmsRow>(collection, filters);
  }
  const store = await readLocalStore();
  const key = resolveKey(collection);
  return applyLocalFilters(store[key] ?? [], filters);
}

export async function cmsFindOne(
  collection: string,
  field: string,
  value: unknown
): Promise<CmsRow | null> {
  if (isRemoteCmsEnabled()) {
    return findOneDocument<CmsRow>(collection, field, value);
  }
  const rows = await cmsListAll(collection);
  return rows.find((r) => r[field] === value) ?? null;
}

export async function cmsCreateWithNumericId(
  collection: string,
  data: Record<string, unknown>
): Promise<CmsRow> {
  if (isRemoteCmsEnabled()) {
    return createWithNumericId<CmsRow>(collection, data);
  }

  return enqueueFileTask(async () => {
    const store = await readLocalStore();
    const key = resolveKey(collection);
    const list = store[key] ?? [];
    const maxId = list.reduce((max, item) => {
      const num = Number(item.id ?? 0);
      return Number.isFinite(num) && num > max ? num : max;
    }, 0);
    const now = new Date();
    const created: CmsRow = {
      ...data,
      id: maxId + 1,
      $id: String(maxId + 1),
      createdAt: data.createdAt ?? now,
      updatedAt: now,
    };
    list.push(created);
    store[key] = list;
    await writeLocalStore(store);
    return reviveRow(created);
  });
}

export async function cmsCreateManyWithNumericIds(
  collection: string,
  rows: Array<Record<string, unknown>>
): Promise<CmsRow[]> {
  if (rows.length === 0) return [];
  if (isRemoteCmsEnabled()) {
    return createManyWithNumericIds<CmsRow>(collection, rows);
  }

  return enqueueFileTask(async () => {
    const store = await readLocalStore();
    const key = resolveKey(collection);
    const list = store[key] ?? [];
    let nextId =
      list.reduce((max, item) => {
        const num = Number(item.id ?? 0);
        return Number.isFinite(num) && num > max ? num : max;
      }, 0) + 1;

    const now = new Date();
    const createdRows: CmsRow[] = [];
    for (const row of rows) {
      const created: CmsRow = {
        ...row,
        id: nextId,
        $id: String(nextId),
        createdAt: row.createdAt ?? now,
        updatedAt: now,
      };
      nextId += 1;
      list.push(created);
      createdRows.push(reviveRow(created));
    }
    store[key] = list;
    await writeLocalStore(store);
    return createdRows;
  });
}

export async function cmsUpdateByNumericId(
  collection: string,
  numericId: number,
  data: Record<string, unknown>
): Promise<CmsRow | null> {
  if (isRemoteCmsEnabled()) {
    return updateByNumericId<CmsRow>(collection, numericId, data);
  }

  return enqueueFileTask(async () => {
    const store = await readLocalStore();
    const key = resolveKey(collection);
    const list = store[key] ?? [];
    const idx = list.findIndex((item) => Number(item.id) === numericId);
    if (idx === -1) return null;

    const updated: CmsRow = {
      ...list[idx],
      ...data,
      id: numericId,
      updatedAt: new Date(),
    };
    list[idx] = updated;
    store[key] = list;
    await writeLocalStore(store);
    return reviveRow(updated);
  });
}

export async function cmsUpdateSetting(
  settingKey: string,
  settingValue: string
): Promise<void> {
  if (isRemoteCmsEnabled()) {
    const existing = await findOneDocument<CmsRow>(
      APPWRITE_COLLECTIONS.websiteSettings,
      'settingKey',
      settingKey
    );
    if (existing) {
      await updateDocument(APPWRITE_COLLECTIONS.websiteSettings, String(existing.$id), {
        settingValue,
      });
    } else {
      await createDocument(APPWRITE_COLLECTIONS.websiteSettings, {
        settingKey: settingKey.slice(0, 160),
        settingValue,
      });
    }
    return;
  }

  await enqueueFileTask(async () => {
    const store = await readLocalStore();
    const key = resolveKey('website_settings');
    const list = store[key] ?? [];
    const idx = list.findIndex((item) => item.settingKey === settingKey);
    const now = new Date();
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        settingValue,
        updatedAt: now,
      };
    } else {
      const maxId = list.reduce((m, item) => Math.max(m, Number(item.id ?? 0)), 0);
      list.push({
        id: maxId + 1,
        settingKey: settingKey.slice(0, 160),
        settingValue,
        createdAt: now,
        updatedAt: now,
      });
    }
    store[key] = list;
    await writeLocalStore(store);
  });
}

export async function cmsUpsertPrimaryProfile(
  data: Record<string, unknown>
): Promise<CmsRow> {
  if (isRemoteCmsEnabled()) {
    const existing =
      (await findOneDocument<CmsRow>(APPWRITE_COLLECTIONS.profiles, 'isPrimary', true)) ??
      (await findOneDocument<CmsRow>(APPWRITE_COLLECTIONS.profiles, 'id', 1));
    if (existing) {
      return updateDocument<CmsRow>(
        APPWRITE_COLLECTIONS.profiles,
        String(existing.$id),
        data
      );
    }
    return createWithNumericId<CmsRow>(APPWRITE_COLLECTIONS.profiles, {
      ...data,
      isPrimary: true,
    });
  }

  return enqueueFileTask(async () => {
    const store = await readLocalStore();
    const key = resolveKey('profiles');
    const list = store[key] ?? [];
    const idx = list.findIndex((p) => p.isPrimary || Number(p.id) === 1);
    const now = new Date();
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        ...data,
        isPrimary: true,
        updatedAt: now,
      };
      store[key] = list;
      await writeLocalStore(store);
      return reviveRow(list[idx]);
    }
    const created: CmsRow = {
      ...data,
      id: 1,
      isPrimary: true,
      createdAt: now,
      updatedAt: now,
    };
    list.push(created);
    store[key] = list;
    await writeLocalStore(store);
    return reviveRow(created);
  });
}

export async function cmsDeleteByNumericId(
  collection: string,
  numericId: number
): Promise<boolean> {
  if (isRemoteCmsEnabled()) {
    return deleteByNumericId(collection, numericId);
  }

  return enqueueFileTask(async () => {
    const store = await readLocalStore();
    const key = resolveKey(collection);
    const list = store[key] ?? [];
    const next = list.filter((item) => Number(item.id) !== numericId);
    if (next.length === list.length) return false;
    store[key] = next;
    await writeLocalStore(store);
    return true;
  });
}

export async function cmsDeleteWhere(
  collection: string,
  field: string,
  value: unknown
): Promise<number> {
  if (isRemoteCmsEnabled()) {
    return deleteDocumentsWhere(collection, field, value);
  }

  return enqueueFileTask(async () => {
    const store = await readLocalStore();
    const key = resolveKey(collection);
    const list = store[key] ?? [];
    const next = list.filter((item) => item[field] !== value);
    const removed = list.length - next.length;
    if (removed > 0) {
      store[key] = next;
      await writeLocalStore(store);
    }
    return removed;
  });
}

export { APPWRITE_COLLECTIONS, query };
