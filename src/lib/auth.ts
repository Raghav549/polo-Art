import "server-only";
import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs, sessions, users } from "@/db/schema";

const COOKIE = "polo_session";
const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pw, salt, 64).toString("hex")}`;
}
export function verifyPassword(pw: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, "hex");
  const b = scryptSync(pw, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function createSession(userId: number, userAgent?: string | null) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);
  await db.insert(sessions).values({ id: hashToken(token), userId, expiresAt, userAgent: userAgent?.slice(0, 200) });
  const jar = await cookies();
  jar.set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.COOKIE_SECURE === "true", path: "/", expires: expiresAt });
}

export async function destroySession() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (t) await db.delete(sessions).where(eq(sessions.id, hashToken(t)));
  jar.delete(COOKIE);
}

export type SessionUser = { id: number; email: string; name: string; role: string; emailVerified: boolean; phone: string | null };

export async function getUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (!t) return null;
  try {
    const rows = await db
      .select({ id: users.id, email: users.email, name: users.name, role: users.role, emailVerified: users.emailVerified, phone: users.phone, deletedAt: users.deletedAt })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.id, hashToken(t)), gt(sessions.expiresAt, new Date())))
      .limit(1);
    const u = rows[0];
    if (!u || u.deletedAt) return null;
    return { id: u.id, email: u.email, name: u.name, role: u.role, emailVerified: u.emailVerified, phone: u.phone };
  } catch (error) {
    // Session lookup runs in the root layout: a database blip must degrade to
    // "signed out" instead of taking the whole page down.
    console.error("[auth] session lookup failed:", error instanceof Error ? error.message : error);
    return null;
  }
}

export async function requireUser() {
  const u = await getUser();
  if (!u) redirect("/account/login");
  return u;
}

export const ADMIN_ROLES = ["owner", "admin", "catalog", "orders", "support"];
const PERMS: Record<string, string[]> = {
  owner: ["*"],
  admin: ["*"],
  catalog: ["catalog", "content"],
  orders: ["orders", "customers"],
  support: ["support", "reviews", "orders"],
};
export function can(role: string, perm: string) {
  const p = PERMS[role] || [];
  return p.includes("*") || p.includes(perm);
}

export async function requireAdmin(perm = "dashboard") {
  const u = await getUser();
  if (!u || !ADMIN_ROLES.includes(u.role)) redirect("/account/login?next=/admin");
  if (perm !== "dashboard" && !can(u.role, perm)) redirect("/admin?denied=1");
  return u;
}

export async function audit(userId: number | null, action: string, entity = "", entityId: string | number = "", meta: Record<string, unknown> = {}) {
  await db.insert(auditLogs).values({ userId, action, entity, entityId: String(entityId), meta });
}

// Tiny in-memory rate limiter (per instance). Use Redis/Upstash for multi-instance deployments.
const hits = new Map<string, { n: number; t: number }>();
export function rateLimit(key: string, max = 10, windowMs = 60_000) {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || now - h.t > windowMs) {
    hits.set(key, { n: 1, t: now });
    return true;
  }
  h.n++;
  return h.n <= max;
}
