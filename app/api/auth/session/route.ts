import { NextRequest, NextResponse } from 'next/server';
import { getTokenFromRequest, verifyRequestAuth } from '@/lib/auth-server';

export async function GET(req: NextRequest) {
  const authCtx = await verifyRequestAuth(req);
  if (!authCtx) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }
  return NextResponse.json({
    authenticated: true,
    token: getTokenFromRequest(req),
    user: {
      uid: authCtx.uid,
      email: authCtx.email,
      displayName: authCtx.displayName,
      avatarUrl: authCtx.avatarUrl,
      role: authCtx.role,
    },
  });
}
