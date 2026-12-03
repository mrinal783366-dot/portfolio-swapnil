import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth-server';
import { getAppwriteConfig } from '@/lib/appwrite/server';
import { checkRateLimit } from '@/lib/rate-limit';

/**
 * Issue a short-lived Appwrite JWT for the least-privilege uploader identity.
 *
 * Appwrite requires 5 MB chunks for large files, which exceeds Vercel's
 * serverless request-body limit. The browser therefore uploads each chunk
 * directly to Appwrite using this JWT. The uploader identity can only create
 * files in the public media bucket; it has no access to the portfolio
 * collections.
 *
 * The Appwrite session backing the JWT is kept alive server-side only (never
 * sent to the browser). Deleting it would invalidate outstanding JWTs, so it is
 * cached and reused until Appwrite rejects it.
 */

interface UploaderSession {
  cookie: string;
  createdAt: number;
}

let cachedSession: UploaderSession | null = null;

const SESSION_MAX_AGE_MS = 1000 * 60 * 60 * 12;

async function createUploaderSession(
  endpoint: string,
  projectId: string,
  email: string,
  password: string
): Promise<string> {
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
    throw new Error(
      `Uploader sign-in failed (${login.status}): ${await login.text()}`
    );
  }

  const cookies =
    typeof login.headers.getSetCookie === 'function'
      ? login.headers.getSetCookie()
      : [login.headers.get('set-cookie') ?? ''];
  const cookie = cookies
    .map((value) => value.split(';')[0]?.trim() ?? '')
    .find((value) => value.startsWith('a_session_'));

  if (!cookie) {
    throw new Error('Uploader session cookie missing.');
  }

  cachedSession = { cookie, createdAt: Date.now() };
  return cookie;
}

async function getUploaderCookie(
  endpoint: string,
  projectId: string,
  email: string,
  password: string
): Promise<string> {
  if (
    cachedSession &&
    Date.now() - cachedSession.createdAt < SESSION_MAX_AGE_MS
  ) {
    return cachedSession.cookie;
  }
  return createUploaderSession(endpoint, projectId, email, password);
}

async function mintJwt(
  endpoint: string,
  projectId: string,
  cookie: string
): Promise<string | null> {
  const res = await fetch(`${endpoint}/account/jwts`, {
    method: 'POST',
    headers: {
      'X-Appwrite-Project': projectId,
      'X-Appwrite-Response-Format': '1.7.0',
      Cookie: cookie,
    },
    cache: 'no-store',
  });

  if (!res.ok) return null;
  const data = (await res.json()) as { jwt?: string };
  return data.jwt ?? null;
}

export async function POST(req: NextRequest) {
  const gate = await requireAdmin(req);
  if (!gate.ok) return gate.response;

  const rl = checkRateLimit(`upload-token:${gate.auth.uid}`, 30, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many upload sessions. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const { endpoint, projectId, bucketId } = getAppwriteConfig();
  const email =
    process.env.APPWRITE_UPLOADER_EMAIL || process.env.APPWRITE_SERVICE_EMAIL;
  const password =
    process.env.APPWRITE_UPLOADER_PASSWORD ||
    process.env.APPWRITE_SERVICE_PASSWORD;

  if (!endpoint || !projectId) {
    return NextResponse.json({ error: 'Appwrite is not configured.' }, { status: 503 });
  }
  if (!email || !password) {
    return NextResponse.json(
      {
        error:
          'Binary uploads are not configured. Set APPWRITE_UPLOADER_EMAIL / APPWRITE_UPLOADER_PASSWORD or APPWRITE_SERVICE_EMAIL / APPWRITE_SERVICE_PASSWORD.',
      },
      { status: 503 }
    );
  }

  try {
    let cookie = await getUploaderCookie(endpoint, projectId, email, password);
    let jwt = await mintJwt(endpoint, projectId, cookie);

    if (!jwt) {
      cachedSession = null;
      cookie = await createUploaderSession(endpoint, projectId, email, password);
      jwt = await mintJwt(endpoint, projectId, cookie);
    }

    if (!jwt) {
      return NextResponse.json(
        { error: 'Unable to create an upload token.' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      endpoint,
      projectId,
      bucketId,
      jwt,
      maxFileSize: 50 * 1024 * 1024,
      chunkSize: 5 * 1024 * 1024,
      allowedExtensions: [
        'jpg',
        'jpeg',
        'png',
        'webp',
        'avif',
        'gif',
        'svg',
        'mp4',
        'webm',
        'pdf',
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
      ],
    });
  } catch (err) {
    console.error('Upload token error:', err);
    return NextResponse.json(
      { error: 'Unable to create an upload session.' },
      { status: 500 }
    );
  }
}
