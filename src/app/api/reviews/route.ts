import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { orderItems, orders, reviews } from "@/db/schema";
import { getUser, rateLimit } from "@/lib/auth";

const Body = z.object({ productId: z.number().int(), rating: z.number().int().min(1).max(5), title: z.string().trim().max(80).default(""), body: z.string().trim().min(10).max(1500), photoUrl: z.string().regex(/^\/api\/files\/[a-f0-9]{24}\.(jpg|png|webp)$/).nullable().optional() });

export async function POST(req: Request) {
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "Please sign in to review." }, { status: 401 });
  if (!rateLimit(`rev:${u.id}`, 5, 60_000)) return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Please write at least 10 characters." }, { status: 400 });
  const [o] = await db.select({ id: orders.id }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).where(and(eq(orders.userId, u.id), eq(orderItems.productId, p.data.productId), eq(orders.status, "delivered"))).limit(1);
  if (!o) return NextResponse.json({ error: "Only customers who have received this artwork can review it." }, { status: 403 });
  try {
    await db.insert(reviews).values({ ...p.data, photoUrl: p.data.photoUrl ?? null, userId: u.id, orderId: o.id });
  } catch { return NextResponse.json({ error: "You have already reviewed this artwork." }, { status: 409 }); }
  return NextResponse.json({ message: "Thank you! Your review will appear once it has been moderated." });
}
