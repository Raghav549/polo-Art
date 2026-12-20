import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { messages } from "@/db/schema";
import { getUser, rateLimit } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { getSettings } from "@/lib/settings";

const Body = z.object({ name: z.string().trim().min(2).max(80), email: z.string().trim().email().max(200), subject: z.string().trim().max(160).default(""), body: z.string().trim().min(10).max(3000), kind: z.enum(["contact", "inquiry", "support"]).default("contact"), productId: z.number().int().optional() });

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`contact:${ip}`, 5, 60_000)) return NextResponse.json({ error: "Too many messages. Please wait a minute." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Please complete all fields (message at least 10 characters)." }, { status: 400 });
  const u = await getUser();
  await db.insert(messages).values({ ...p.data, userId: u?.id ?? null });
  const s = await getSettings();
  await sendEmail(p.data.email, "We received your message — Polo Art", "Thank you for writing to us", `<p>Dear ${p.data.name},</p><p>We have received your message and will reply within 1–2 working days.</p><blockquote style="border-left:3px solid #C49336;margin:16px 0;padding-left:12px;color:#5f5448">${p.data.body.replace(/</g, "&lt;")}</blockquote>`);
  await sendEmail(s.contactEmail, `New ${p.data.kind}: ${p.data.subject || p.data.name}`, "New message", `<p>From ${p.data.name} (${p.data.email})</p><p>${p.data.body.replace(/</g, "&lt;")}</p>`);
  return NextResponse.json({ message: "Thank you — your message has been sent. We will reply within 1–2 working days." });
}
