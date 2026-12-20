import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { giftCards } from "@/db/schema";
import { rateLimit } from "@/lib/auth";

export async function GET(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`gcb:${ip}`, 8, 60_000)) return NextResponse.json({ error: "Too many attempts." }, { status: 429 });
  const code = (new URL(req.url).searchParams.get("code") || "").trim().toUpperCase().slice(0, 30);
  const [g] = await db.select().from(giftCards).where(eq(giftCards.code, code));
  if (!g || !g.active) return NextResponse.json({ error: "Gift card not found." }, { status: 404 });
  return NextResponse.json({ balance: g.balance });
}
