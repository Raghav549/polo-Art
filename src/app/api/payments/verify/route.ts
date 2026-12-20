import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { finalizePaid } from "@/lib/orders";
import { verifyPaymentSignature } from "@/lib/razorpay";
import { rateLimit } from "@/lib/auth";

const Body = z.object({ razorpay_order_id: z.string(), razorpay_payment_id: z.string(), razorpay_signature: z.string() });

/** Server-side signature verification. A client-side success callback alone never marks an order paid. */
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`verify:${ip}`, 20, 60_000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  if (!verifyPaymentSignature(p.data.razorpay_order_id, p.data.razorpay_payment_id, p.data.razorpay_signature)) return NextResponse.json({ error: "Payment signature could not be verified." }, { status: 400 });
  const [o] = await db.select().from(orders).where(eq(orders.razorpayOrderId, p.data.razorpay_order_id));
  if (!o) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  await finalizePaid(o.id, p.data.razorpay_payment_id);
  return NextResponse.json({ ok: true, number: o.number, email: o.email });
}
