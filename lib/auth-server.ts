import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { adminAuth } from './firebase-admin';
import { db } from '../src/db/index.ts';
import { auditLogs, userRoles, users } from '../src/db/schema.ts';
import { isAdminEmailAllowed } from './portfolio-logic';

export interface VerifiedAuthContext {
  userId: number;
  uid: string;
  email: string;
  displayName: string;
  avatarUrl: string;
  role: 'admin' | 'user';
}

export async function getOrSyncUser(params: {
  uid: string;
  email: string;
  displayName?: string;
  avatarUrl?: string;
}): Promise<VerifiedAuthContext> {
  const email = params.email.trim().toLowerCase();
  const displayName = (params.displayName ?? email.split('@')[0] ?? 'Member').slice(0, 120);
  const avatarUrl = (params.avatarUrl ?? '').slice(0, 500);

  const [upserted] = await db
    .insert(users)
    .values({
      uid: params.uid,
      email,
      displayName,
      avatarUrl,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email,
        displayName,
        avatarUrl,
        updatedAt: new Date(),
      },
    })
    .returning();

  const existingRoles = await db
    .select()
    .from(userRoles)
    .where(eq(userRoles.userId, upserted.id))
    .limit(1);

  const envAllowsAdmin = isAdminEmailAllowed(email, process.env.ADMIN_EMAIL);
  let role: 'admin' | 'user' = 'user';

  if (existingRoles.length === 0) {
    role = envAllowsAdmin ? 'admin' : 'user';
    await db
      .insert(userRoles)
      .values({ userId: upserted.id, role })
      .onConflictDoNothing();
  } else {
    role = existingRoles[0].role === 'admin' || envAllowsAdmin ? 'admin' : 'user';
    if (envAllowsAdmin && existingRoles[0].role !== 'admin') {
      await db
        .update(userRoles)
        .set({ role: 'admin' })
        .where(eq(userRoles.userId, upserted.id));
    }
  }

  return {
    userId: upserted.id,
    uid: upserted.uid,
    email: upserted.email,
    displayName: upserted.displayName ?? displayName,
    avatarUrl: upserted.avatarUrl ?? avatarUrl,
    role,
  };
}

export async function verifyRequestAuth(
  req: NextRequest
): Promise<VerifiedAuthContext | null> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return null;

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email) return null;
    return await getOrSyncUser({
      uid: decoded.uid,
      email: decoded.email,
      displayName: decoded.name ?? decoded.email.split('@')[0],
      avatarUrl: decoded.picture ?? '',
    });
  } catch (err) {
    console.error('Token verification failed:', err);
    return null;
  }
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

export async function recordAuditLog(params: {
  actorUid: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string | number;
  details?: string;
}) {
  try {
    await db.insert(auditLogs).values({
      actorUid: params.actorUid,
      actorEmail: params.actorEmail,
      action: params.action,
      entityType: params.entityType,
      entityId: String(params.entityId ?? ''),
      details: (params.details ?? '').slice(0, 1000),
    });
  } catch (err) {
    console.error('Audit log insert failed:', err);
  }
}
