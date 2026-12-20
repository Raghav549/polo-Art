import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { newsletter } from "@/db/schema";
import { rateLimit } from "@/lib/auth";
import { button, sendEmail } from "@/lib/email";
import { SITE_URL } from "@/lib/format";

const Body = z.object({ email: z.string().trim().toLowerCase().email().max(200), consent: z.literal(true, { error: "Please confirm your consent to subscribe." }) });

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`nl:${ip}`, 5, 60_000)) return NextResponse.json({ error: "Too many attempts. Please wait a minute." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message || "Please enter a valid email address." }, { status: 400 });
  const email = p.data.email;
  const [ex] = await db.select().from(newsletter).where(eq(newsletter.email, email));
  const token = ex?.token || randomBytes(16).toString("hex");
  if (ex?.status === "subscribed") return NextResponse.json({ message: "You are already subscribed. Thank you!" });
  if (ex) await db.update(newsletter).set({ status: "pending", consentAt: new Date() }).where(eq(newsletter.id, ex.id));
  else await db.insert(newsletter).values({ email, token });
  await sendEmail(email, "Confirm your Polo Art subscription", "One last step",
    `<p>Please confirm that you would like to receive Letters from Mithila.</p>${button(`${SITE_URL}/newsletter?confirm=${token}`, "Confirm subscription")}<p style="font-size:12px;color:#6b5f52">If you did not request this, you can ignore this email.</p>`);
  return NextResponse.json({ message: "Almost there — check your inbox for a confirmation link." });
}
