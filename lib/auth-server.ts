import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import {
  APPWRITE_COLLECTIONS,
  getAppwriteConfig,
  isAppwriteConfigured,
} from './appwrite/server';
import {
  cmsCreateWithNumericId,
  cmsFindOne,
} from '@/src/db/cms-store';
import { isAdminEmailAllowed } from './portfolio-logic';

export interface VerifiedAuthContext {
  userId: number;
  uid: string;
  email: string;
  displayName: string;
  avatarUrl: string;
  role: 'admin' | 'user';
}

export const ADMIN_COOKIE_NAME = 'portfolio_admin_session';
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;

interface AdminTokenPayload {
  uid: string;
  email: string;
  displayName: string;
  avatarUrl: string;
  role: 'admin';
  exp: number;
}

function sessionSecret(): string {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.APPWRITE_SERVICE_PASSWORD ||
    'portfolio-local-admin-session-secret'
  );
}

function base64UrlEncode(value: string | Buffer): string {
  return Buffer.from(value)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlDecode(value: string): string {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(padded, 'base64').toString('utf8');
}

function signPayload(payload: string): string {
  return base64UrlEncode(
    crypto.createHmac('sha256', sessionSecret()).update(payload).digest()
  );
}

export function createAdminToken(
  user: Omit<AdminTokenPayload, 'exp'>
): { token: string; expiresAt: number } {
  const exp = Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS;
  const payload: AdminTokenPayload = { ...user, role: 'admin', exp };
  const encoded = base64UrlEncode(JSON.stringify(payload));
  return { token: `${encoded}.${signPayload(encoded)}`, expiresAt: exp };
}

export function verifyAdminToken(token: string | null | undefined): VerifiedAuthContext | null {
  if (!token) return null;
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature) return null;

  const expected = signPayload(encoded);
  const provided = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    provided.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(provided, expectedBuffer)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(encoded)) as AdminTokenPayload;
    if (
      !payload?.uid ||
      !payload?.email ||
      payload.role !== 'admin' ||
      !Number.isFinite(payload.exp) ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return {
      userId: 0,
      uid: payload.uid,
      email: payload.email,
      displayName: payload.displayName || payload.email.split('@')[0],
      avatarUrl: payload.avatarUrl || '',
      role: 'admin',
    };
  } catch {
    return null;
  }
}

export function adminCookieOptions(maxAge = TOKEN_TTL_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  };
}

export function getTokenFromRequest(req: NextRequest): string | null {
  const authHeader = req.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice('Bearer '.length).trim() || null;
  }
  return req.cookies.get(ADMIN_COOKIE_NAME)?.value ?? null;
}

export async function verifyRequestAuth(
  req: NextRequest
): Promise<VerifiedAuthContext | null> {
  return verifyAdminToken(getTokenFromRequest(req));
}

export async function requireAuth(
  req: NextRequest
): Promise<
  | { ok: true; auth: VerifiedAuthContext }
  | { ok: false; response: NextResponse }
> {
  const ctx = await verifyRequestAuth(req);
  if (!ctx) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Authentication required. Please sign in.' },
        { status: 401 }
      ),
    };
  }
  return { ok: true, auth: ctx };
}

export async function requireAdmin(
  req: NextRequest
): Promise<
  | { ok: true; auth: VerifiedAuthContext }
  | { ok: false; response: NextResponse }
> {
  const ctx = await verifyRequestAuth(req);
  if (!ctx) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Authentication required. Please sign in.' },
        { status: 401 }
      ),
    };
  }
  if (ctx.role !== 'admin') {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Forbidden: Administrator privileges required.' },
        { status: 403 }
      ),
    };
  }
  return { ok: true, auth: ctx };
}

export interface AppwriteIdentity {
  id: string;
  email: string;
  name: string;
  avatarUrl: string;
  labels: string[];
}

/**
 * Verify an administrator against Appwrite Auth without keeping a session
 * around. The temporary session is created only to check the password and is
 * deleted immediately afterwards.
 */
export async function verifyAppwriteAdmin(
  email: string,
  password: string
): Promise<{ ok: true; identity: AppwriteIdentity } | { ok: false; error: string }> {
  const { endpoint, projectId } = getAppwriteConfig();
  if (!endpoint || !projectId) {
    return {
      ok: false,
      error: 'Appwrite is not configured on the server.',
    };
  }

  const login = await fetch(`${endpoint}/account/sessions/email`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Appwrite-Project': projectId,
      'X-Appwrite-Response-Format': '1.7.0',
    },
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
  });

  if (!login.ok) {
    return { ok: false, error: 'Invalid email address or password.' };
  }

  const cookies =
    typeof login.headers.getSetCookie === 'function'
      ? login.headers.getSetCookie()
      : [login.headers.get('set-cookie') ?? ''];
  const sessionCookie = cookies
    .map((value) => value.split(';')[0]?.trim() ?? '')
    .find((value) => value.startsWith('a_session_'));

  if (!sessionCookie) {
    return { ok: false, error: 'Appwrite did not return a valid session.' };
  }

  try {
    const accountRes = await fetch(`${endpoint}/account`, {
      headers: {
        'X-Appwrite-Project': projectId,
        'X-Appwrite-Response-Format': '1.7.0',
        Cookie: sessionCookie,
      },
      cache: 'no-store',
    });

    if (!accountRes.ok) {
      return { ok: false, error: 'Unable to verify the administrator account.' };
    }

    const account = (await accountRes.json()) as {
      $id: string;
      email: string;
      name: string;
      prefs?: { avatarUrl?: string };
      labels?: string[];
    };

    const labels = Array.isArray(account.labels) ? account.labels : [];
    const envAllows = isAdminEmailAllowed(
      account.email,
      process.env.ADMIN_EMAILS ?? process.env.ADMIN_EMAIL
    );

    if (!labels.includes('admin') && !envAllows) {
      return {
        ok: false,
        error: 'This account does not have administrator access.',
      };
    }

    return {
      ok: true,
      identity: {
        id: account.$id,
        email: account.email,
        name: account.name || account.email.split('@')[0],
        avatarUrl: account.prefs?.avatarUrl ?? '',
        labels,
      },
    };
  } finally {
    // Never keep an admin Appwrite session alive after password verification.
    await fetch(`${endpoint}/account/sessions/current`, {
      method: 'DELETE',
      headers: {
        'X-Appwrite-Project': projectId,
        'X-Appwrite-Response-Format': '1.7.0',
        Cookie: sessionCookie,
      },
      cache: 'no-store',
    }).catch(() => undefined);
  }
}

export function verifyAdminPasswordHash(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 32).toString('hex');
    const a = Buffer.from(derived, 'hex');
    const b = Buffer.from(hash, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export function hashAdminPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

export async function verifyLocalAdmin(
  email: string,
  password: string
): Promise<{ ok: true; identity: AppwriteIdentity } | { ok: false; error: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const profile = await cmsFindOne(APPWRITE_COLLECTIONS.profiles, 'isPrimary', true);
  const configuredEmails =
    process.env.ADMIN_EMAILS ??
    process.env.ADMIN_EMAIL ??
    (typeof profile?.contactEmail === 'string' && profile.contactEmail
      ? profile.contactEmail
      : 'swapnilbiswas282@gmail.com');

  const allowedEmails = configuredEmails
    .split(',')
    .map((e: string) => e.trim().toLowerCase())
    .filter(Boolean);

  if (!allowedEmails.includes(normalizedEmail) && !isAdminEmailAllowed(normalizedEmail, configuredEmails)) {
    return { ok: false, error: 'Invalid email address or password.' };
  }

  const storedHashSetting = await cmsFindOne(
    APPWRITE_COLLECTIONS.websiteSettings,
    'settingKey',
    'admin_password_hash'
  );
  const storedHash =
    typeof storedHashSetting?.settingValue === 'string'
      ? storedHashSetting.settingValue
      : '';

  if (storedHash) {
    if (!verifyAdminPasswordHash(password, storedHash)) {
      return { ok: false, error: 'Invalid email address or password.' };
    }
  } else {
    const expectedPassword = (process.env.ADMIN_PASSWORD ?? '').trim();
    if (!expectedPassword) {
      return {
        ok: false,
        error:
          'Local admin password is not configured. Set ADMIN_PASSWORD in .env.local.',
      };
    }
    const providedBuf = Buffer.from(password);
    const expectedBuf = Buffer.from(expectedPassword);
    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return { ok: false, error: 'Invalid email address or password.' };
    }
  }

  return {
    ok: true,
    identity: {
      id: 'local-admin-1',
      email: normalizedEmail,
      name: String(profile?.displayName ?? 'Swapnil Biswas'),
      avatarUrl: String(profile?.avatarUrl ?? ''),
      labels: ['admin'],
    },
  };
}

export async function recordAuditLog(params: {
  actorUid: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string | number;
  details?: string;
}) {
  try {
    await cmsCreateWithNumericId(APPWRITE_COLLECTIONS.auditLogs, {
      actorUid: params.actorUid.slice(0, 128),
      actorEmail: params.actorEmail.slice(0, 255),
      action: params.action.slice(0, 160),
      entityType: params.entityType.slice(0, 64),
      entityId: String(params.entityId ?? '').slice(0, 128),
      details: (params.details ?? '').slice(0, 2000),
    });
  } catch (err) {
    console.error('Audit log insert failed:', err);
  }
}

export { isAppwriteConfigured };
