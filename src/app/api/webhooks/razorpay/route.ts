import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orderEvents, orders, paymentEvents } from "@/db/schema";
import { finalizePaid } from "@/lib/orders";
import { verifyWebhookSignature } from "@/lib/razorpay";

type Payload = { event: string; payload?: { payment?: { entity?: { id: string; order_id: string; status: string; error_description?: string } }; refund?: { entity?: { id: string; payment_id: string } } } };

export async function POST(req: Request) {
  const raw = await req.text();
  const sig = req.headers.get("x-razorpay-signature") || "";
  if (!verifyWebhookSignature(raw, sig)) return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  const eventId = req.headers.get("x-razorpay-event-id") || `${sig.slice(0, 24)}`;
  const body = JSON.parse(raw) as Payload;
  const pay = body.payload?.payment?.entity;
  const [order] = pay?.order_id ? await db.select().from(orders).where(eq(orders.razorpayOrderId, pay.order_id)) : [];
  const ins = await db.insert(paymentEvents).values({ eventId, type: body.event, orderId: order?.id ?? null, payload: body as unknown as Record<string, unknown> }).onConflictDoNothing().returning();
  if (!ins.length) return NextResponse.json({ ok: true, duplicate: true }); // idempotent replay
  if (order && pay) {
    if (body.event === "payment.captured" || body.event === "order.paid") await finalizePaid(order.id, pay.id);
    else if (body.event === "payment.failed" && order.status === "pending_payment") {
      await db.insert(orderEvents).values({ orderId: order.id, status: "payment_attempt_failed", note: pay.error_description || "Payment attempt failed; customer can retry until the reservation expires." });
    }
  }
  return NextResponse.json({ ok: true });
}
