import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { z } from "zod";
import { db } from "@/db";
import { commissions } from "@/db/schema";
import { getUser, rateLimit } from "@/lib/auth";
import { button, sendEmail } from "@/lib/email";
import { SITE_URL } from "@/lib/format";
import { getSettings } from "@/lib/settings";

const Body = z.object({
  widthIn: z.number().min(6).max(96), heightIn: z.number().min(6).max(96), theme: z.string().trim().min(2).max(80), technique: z.string().trim().min(2).max(60),
  colors: z.string().max(200).default(""), artistPref: z.string().max(60).default("No preference"), framing: z.string().max(40).default("Unframed"),
  budgetInr: z.number().int().min(0).max(1000000), deadline: z.string().max(20).optional(), notes: z.string().max(2000).default(""),
  referenceUrls: z.array(z.string().regex(/^\/api\/files\/[a-f0-9]{24}\.(jpg|png|webp)$/)).max(4).default([]),
  name: z.string().trim().min(2).max(80), email: z.string().trim().email(), phone: z.string().max(15).optional(),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`comm:${ip}`, 4, 60_000)) return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Please check your details (name, valid email and size)." }, { status: 400 });
  const u = await getUser();
  const ref = `CM-${randomBytes(3).toString("hex").toUpperCase()}`;
  await db.insert(commissions).values({ ...p.data, deadline: p.data.deadline || null, ref, userId: u?.id ?? null, email: p.data.email.toLowerCase() });
  await sendEmail(p.data.email, `Commission request ${ref} received`, "We have your commission brief", `<p>Thank you, ${p.data.name}. Reference <b>${ref}</b>.</p><p>Our studio will send a quotation within 2–3 working days. Painting begins only after you approve it.</p>${button(`${SITE_URL}/account/commissions/${ref}?email=${encodeURIComponent(p.data.email)}`, "View your commission")}`);
  const s = await getSettings();
  await sendEmail(s.contactEmail, `New commission ${ref}`, "New commission request", `<p>${p.data.name} · ${p.data.widthIn}×${p.data.heightIn} in · ${p.data.theme} · ₹${p.data.budgetInr}</p>`);
  return NextResponse.json({ ref });
}
