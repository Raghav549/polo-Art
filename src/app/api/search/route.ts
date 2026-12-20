import { NextResponse } from "next/server";
import { ilike } from "drizzle-orm";
import { db } from "@/db";
import { collections } from "@/db/schema";
import { listProducts, suggestTerm } from "@/lib/data";
import { rateLimit } from "@/lib/auth";

export async function GET(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`search:${ip}`, 120, 60_000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const q = (new URL(req.url).searchParams.get("q") || "").trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ products: [], collections: [], didYouMean: null });
  let { items } = await listProducts({ q, pageSize: 5 });
  const cols = await db.select({ slug: collections.slug, name: collections.name }).from(collections).where(ilike(collections.name, `%${q}%`)).limit(4);
  let didYouMean: string | null = null;
  if (!items.length && !cols.length) {
    didYouMean = await suggestTerm(q);
    if (didYouMean) items = (await listProducts({ q: didYouMean, pageSize: 5 })).items;
  }
  return NextResponse.json({ products: items, collections: cols, didYouMean });
}
