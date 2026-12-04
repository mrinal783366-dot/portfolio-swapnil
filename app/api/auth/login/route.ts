import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  adminCookieOptions,
  createAdminToken,
  isAppwriteConfigured,
  recordAuditLog,
  verifyAppwriteAdmin,
  verifyLocalAdmin,
} from '@/lib/auth-server';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`admin-login:${ip}`, 8, 10 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many sign-in attempts. Try again in ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json().catch(() => null);
    const email = String(body?.email ?? '').trim().toLowerCase();
    const password = String(body?.password ?? '');

    if (!email || !password || email.length > 200 || password.length > 200) {
      return NextResponse.json(
        { error: 'Enter your administrator email and password.' },
        { status: 400 }
      );
    }

    // Authenticate against Appwrite whenever it is configured. This keeps
    // hosted and local admin sign-in bound to the same database-backed account.
    // The local env password is only a fallback for a backend-less setup.
    const result = isAppwriteConfigured()
      ? await verifyAppwriteAdmin(email, password)
      : await verifyLocalAdmin(email, password);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }

    const { token, expiresAt } = createAdminToken({
      uid: result.identity.id,
      email: result.identity.email,
      displayName: result.identity.name,
      avatarUrl: result.identity.avatarUrl,
      role: 'admin',
    });

    await recordAuditLog({
      actorUid: result.identity.id,
      actorEmail: result.identity.email,
      action: 'ADMIN_LOGIN',
      entityType: 'auth',
      details: `Administrator signed in from ${ip}`,
    });

    const response = NextResponse.json({
      ok: true,
      token,
      expiresAt,
      user: {
        uid: result.identity.id,
        email: result.identity.email,
        displayName: result.identity.name,
        avatarUrl: result.identity.avatarUrl,
        role: 'admin',
      },
    });
    response.cookies.set(
      ADMIN_COOKIE_NAME,
      token,
      adminCookieOptions()
    );
    return response;
  } catch (err) {
    console.error('Admin login failed:', err);
    return NextResponse.json(
      { error: 'Unable to sign in right now. Please try again.' },
      { status: 500 }
    );
  }
}
