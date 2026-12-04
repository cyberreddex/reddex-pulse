import { cookies } from "next/headers";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/lib/db";
import { roles, sessions, users } from "@/lib/db/schema";
import { generateOpaqueToken, hashToken } from "./crypto";
import { getEnv } from "@/lib/config/env";

export const SESSION_COOKIE_NAME = "reddex_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export type RoleName = "SUPER_ADMIN" | "ADMIN" | "EDITOR" | "ANALYST" | "READER";

export const ADMIN_ROLES: readonly RoleName[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "EDITOR",
  "ANALYST",
];

export const EDITORIAL_WRITE_ROLES: readonly RoleName[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "EDITOR",
];

export interface AuthContext {
  sessionId: string;
  userId: string;
  email: string;
  displayName: string;
  role: RoleName;
  permissions: string[];
  mfaEnabled: boolean;
  mfaVerified: boolean;
}

export async function createSession(params: {
  userId: string;
  mfaVerified: boolean;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<{ token: string; expiresAt: Date }> {
  const token = generateOpaqueToken(32);
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(sessions).values({
    userId: params.userId,
    tokenHash,
    mfaVerified: params.mfaVerified,
    ipAddress: params.ipAddress ?? null,
    userAgent: params.userAgent?.slice(0, 500) ?? null,
    expiresAt,
  });

  return { token, expiresAt };
}

export async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: getEnv().NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: getEnv().NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionFromToken(token: string): Promise<AuthContext | null> {
  if (!token) return null;
  const tokenHash = hashToken(token);
  const now = new Date();

  const rows = await db
    .select({
      sessionId: sessions.id,
      mfaVerified: sessions.mfaVerified,
      userId: users.id,
      email: users.email,
      displayName: users.displayName,
      isActive: users.isActive,
      mfaEnabled: users.mfaEnabled,
      roleName: roles.name,
      permissions: roles.permissions,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)))
    .limit(1);

  const row = rows[0];
  if (!row || !row.isActive) return null;

  return {
    sessionId: row.sessionId,
    userId: row.userId,
    email: row.email,
    displayName: row.displayName,
    role: row.roleName as RoleName,
    permissions: row.permissions ?? [],
    mfaEnabled: row.mfaEnabled,
    mfaVerified: row.mfaVerified,
  };
}

export async function getCurrentAuth(): Promise<AuthContext | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return getSessionFromToken(token);
}

export async function destroyCurrentSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  }
  await clearSessionCookie();
}

export function isAdminRole(role: RoleName): boolean {
  return ADMIN_ROLES.includes(role);
}

export function canEditStories(role: RoleName): boolean {
  return EDITORIAL_WRITE_ROLES.includes(role);
}

export function canManageSources(role: RoleName): boolean {
  return role === "SUPER_ADMIN" || role === "ADMIN";
}

export function isAdminSessionFullyAuthorized(auth: AuthContext | null): boolean {
  if (!auth) return false;
  if (!isAdminRole(auth.role)) return false;
  if (auth.mfaEnabled && !auth.mfaVerified) return false;
  return true;
}
