import { NextResponse } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { getSettings } from "@/lib/settings";
import { razorpayEnabled, razorpayKeyId } from "@/lib/razorpay";
import { rateLimit } from "@/lib/auth";

export async function GET(_: Request, ctx: { params: Promise<{ action: string }> }) {
  if ((await ctx.params).action !== "config") return NextResponse.json({ error: "Not found" }, { status: 404 });
  const s = await getSettings();
  return NextResponse.json({ razorpay: razorpayEnabled(), cod: s.codEnabled, codMax: s.codMax, giftWrap: s.giftWrapPrice });
}

export async function POST(req: Request, ctx: { params: Promise<{ action: string }> }) {
  if ((await ctx.params).action !== "retry") return NextResponse.json({ error: "Not found" }, { status: 404 });
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`retry:${ip}`, 10, 60_000)) return NextResponse.json({ error: "Too many attempts" }, { status: 429 });
  const b = await req.json().catch(() => ({}));
  const [o] = await db.select().from(orders).where(and(eq(orders.number, String(b.number || "")), eq(orders.email, String(b.email || "").toLowerCase()), eq(orders.status, "pending_payment"), gt(orders.reservedUntil, new Date())));
  if (!o || !o.razorpayOrderId) return NextResponse.json({ error: "This payment window has closed. Please place the order again." }, { status: 410 });
  return NextResponse.json({ razorpay: { keyId: razorpayKeyId(), orderId: o.razorpayOrderId, amount: o.total * 100, name: o.shippingAddress.name, email: o.email, phone: o.phone }, number: o.number, email: o.email });
}
