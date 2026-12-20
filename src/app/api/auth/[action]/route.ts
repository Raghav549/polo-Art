import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { and, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { sessions, users } from "@/db/schema";
import { createSession, destroySession, getUser, hashPassword, rateLimit, verifyPassword } from "@/lib/auth";
import { button, sendEmail } from "@/lib/email";
import { SITE_URL } from "@/lib/format";

const pw = z.string().min(8, "Password must be at least 8 characters.").max(100);
const Reg = z.object({ name: z.string().trim().min(2, "Please enter your name.").max(80), email: z.string().trim().toLowerCase().email("Enter a valid email."), password: pw, marketing: z.boolean().optional() });
const Login = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1) });

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function GET(req: Request, ctx: { params: Promise<{ action: string }> }) {
  const { action } = await ctx.params;
  if (action === "verify") {
    const token = new URL(req.url).searchParams.get("token") || "";
    if (token.length > 10) await db.update(users).set({ emailVerified: true, verifyToken: null }).where(eq(users.verifyToken, token));
    return NextResponse.redirect(new URL("/account?verified=1", SITE_URL));
  }
  return bad("Not found", 404);
}

export async function POST(req: Request, ctx: { params: Promise<{ action: string }> }) {
  const { action } = await ctx.params;
  const ip = req.headers.get("x-forwarded-for") || "local";
  const body = await req.json().catch(() => ({}));
  if (!rateLimit(`auth:${action}:${ip}`, action === "logout" ? 30 : 8, 60_000)) return bad("Too many attempts. Please wait a minute.", 429);

  if (action === "register") {
    const p = Reg.safeParse(body);
    if (!p.success) return bad(p.error.issues[0].message);
    const [ex] = await db.select({ id: users.id }).from(users).where(eq(users.email, p.data.email));
    if (ex) return bad("An account with this email already exists. Try signing in.", 409);
    const token = randomBytes(20).toString("hex");
    const [u] = await db.insert(users).values({ email: p.data.email, name: p.data.name, passwordHash: hashPassword(p.data.password), verifyToken: token, marketingConsent: !!p.data.marketing }).returning();
    await createSession(u.id, req.headers.get("user-agent"));
    await sendEmail(u.email, "Welcome to Polo Art — verify your email", `Welcome, ${u.name.split(" ")[0]}`, `<p>Thank you for joining Polo Art. Please verify your email address to secure your account.</p>${button(`${SITE_URL}/api/auth/verify?token=${token}`, "Verify email")}`);
    return NextResponse.json({ ok: true });
  }
  if (action === "login") {
    const p = Login.safeParse(body);
    if (!p.success) return bad("Enter your email and password.");
    const [u] = await db.select().from(users).where(eq(users.email, p.data.email));
    if (!u || u.deletedAt || !verifyPassword(p.data.password, u.passwordHash)) return bad("Email or password is incorrect.", 401);
    await createSession(u.id, req.headers.get("user-agent"));
    return NextResponse.json({ ok: true, role: u.role });
  }
  if (action === "logout") { await destroySession(); return NextResponse.json({ ok: true }); }
  if (action === "forgot") {
    const email = String(body.email || "").trim().toLowerCase();
    const [u] = await db.select().from(users).where(eq(users.email, email));
    if (u && !u.deletedAt) {
      const token = randomBytes(24).toString("hex");
      await db.update(users).set({ resetToken: token, resetExpires: new Date(Date.now() + 3600_000) }).where(eq(users.id, u.id));
      await sendEmail(u.email, "Reset your Polo Art password", "Reset your password", `<p>Use the button below to choose a new password. The link is valid for one hour.</p>${button(`${SITE_URL}/account/login?mode=reset&token=${token}`, "Reset password")}<p style="font-size:12px;color:#6b5f52">If you did not request this, you can safely ignore this email.</p>`);
    }
    return NextResponse.json({ ok: true, message: "If an account exists for that email, a reset link is on its way." });
  }
  if (action === "reset") {
    const p = z.object({ token: z.string().min(10), password: pw }).safeParse(body);
    if (!p.success) return bad(p.error.issues[0].message);
    const [u] = await db.select().from(users).where(and(eq(users.resetToken, p.data.token), gt(users.resetExpires, new Date())));
    if (!u) return bad("This reset link is invalid or has expired.", 410);
    await db.update(users).set({ passwordHash: hashPassword(p.data.password), resetToken: null, resetExpires: null }).where(eq(users.id, u.id));
    await db.delete(sessions).where(eq(sessions.userId, u.id));
    return NextResponse.json({ ok: true, message: "Password updated. You can now sign in." });
  }
  if (action === "delete") {
    const me = await getUser();
    if (!me) return bad("Unauthorized", 401);
    const [u] = await db.select().from(users).where(eq(users.id, me.id));
    if (!verifyPassword(String(body.password || ""), u.passwordHash)) return bad("Password is incorrect.", 403);
    if (["owner", "admin"].includes(u.role)) return bad("Administrator accounts cannot be self-deleted.", 403);
    await db.update(users).set({ deletedAt: new Date(), email: `deleted+${u.id}@poloart.invalid`, name: "Deleted user", phone: null }).where(eq(users.id, u.id));
    await db.delete(sessions).where(eq(sessions.userId, u.id));
    await destroySession();
    return NextResponse.json({ ok: true });
  }
  return bad("Not found", 404);
}
