import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { reviewVotes, reviews } from "@/db/schema";
import { getUser, rateLimit } from "@/lib/auth";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const id = parseInt((await ctx.params).id, 10);
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  const u = await getUser();
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`help:${ip}`, 30, 60_000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const voter = u ? `u${u.id}` : `ip${createHash("sha256").update(ip).digest("hex").slice(0, 16)}`;
  const ins = await db.insert(reviewVotes).values({ reviewId: id, voter }).onConflictDoNothing().returning();
  if (ins.length) await db.update(reviews).set({ helpful: sql`${reviews.helpful} + 1` }).where(eq(reviews.id, id));
  const [r] = await db.select({ helpful: reviews.helpful }).from(reviews).where(eq(reviews.id, id));
  return NextResponse.json({ helpful: r?.helpful ?? 0 });
}
