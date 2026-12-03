import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, getTokenFromRequest, recordAuditLog, verifyAdminToken } from '@/lib/auth-server';

export async function POST(req: NextRequest) {
  const ctx = verifyAdminToken(getTokenFromRequest(req));
  if (ctx) {
    await recordAuditLog({
      actorUid: ctx.uid,
      actorEmail: ctx.email,
      action: 'ADMIN_LOGOUT',
      entityType: 'auth',
    });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}
