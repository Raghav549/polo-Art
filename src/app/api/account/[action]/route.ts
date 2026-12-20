import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { addresses, notifications, orderEvents, orders, users } from "@/db/schema";
import { getUser } from "@/lib/auth";

const Addr = z.object({ name: z.string().trim().min(2).max(80), phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number."), line1: z.string().trim().min(3).max(150), line2: z.string().trim().max(150).optional(), city: z.string().trim().min(2).max(60), state: z.string().trim().min(2).max(60), pincode: z.string().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code."), isDefault: z.boolean().optional() });

export async function POST(req: Request, ctx: { params: Promise<{ action: string }> }) {
  const { action } = await ctx.params;
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const bad = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s });

  if (action === "profile") {
    const p = z.object({ name: z.string().trim().min(2).max(80), phone: z.string().trim().max(15).optional(), marketing: z.boolean(), prefs: z.object({ orders: z.boolean(), offers: z.boolean(), journal: z.boolean() }), tracking: z.boolean().optional() }).safeParse(body);
    if (!p.success) return bad("Please check your details.");
    await db.update(users).set({ name: p.data.name, phone: p.data.phone || null, marketingConsent: p.data.marketing, notifyPrefs: p.data.prefs, trackingConsent: !!p.data.tracking }).where(eq(users.id, u.id));
    return NextResponse.json({ ok: true });
  }
  if (action === "address") {
    const p = Addr.safeParse(body);
    if (!p.success) return bad(p.error.issues[0].message);
    const first = (await db.select({ id: addresses.id }).from(addresses).where(eq(addresses.userId, u.id))).length === 0;
    if (p.data.isDefault || first) await db.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, u.id));
    await db.insert(addresses).values({ ...p.data, userId: u.id, isDefault: !!p.data.isDefault || first });
    return NextResponse.json({ ok: true });
  }
  if (action === "address-delete" || action === "address-default") {
    const id = Number(body.id);
    if (action === "address-delete") await db.delete(addresses).where(and(eq(addresses.id, id), eq(addresses.userId, u.id)));
    else { await db.update(addresses).set({ isDefault: false }).where(eq(addresses.userId, u.id)); await db.update(addresses).set({ isDefault: true }).where(and(eq(addresses.id, id), eq(addresses.userId, u.id))); }
    return NextResponse.json({ ok: true });
  }
  if (action === "notifications-read") {
    await db.update(notifications).set({ read: true }).where(eq(notifications.userId, u.id));
    return NextResponse.json({ ok: true });
  }
  if (action === "order-request") {
    const [o] = await db.select().from(orders).where(and(eq(orders.id, Number(body.orderId)), eq(orders.userId, u.id)));
    if (!o) return bad("Order not found.", 404);
    const reason = String(body.reason || "").trim().slice(0, 500);
    if (body.type === "cancel") {
      if (!["confirmed", "paid", "processing"].includes(o.status)) return bad("This order can no longer be cancelled online. Please contact support.");
      await db.update(orders).set({ cancelRequested: true }).where(eq(orders.id, o.id));
      await db.insert(orderEvents).values({ orderId: o.id, status: "cancel_requested", note: reason || "Customer requested cancellation" });
    } else if (body.type === "return") {
      if (o.status !== "delivered") return bad("Returns can be requested once the order is delivered.");
      if (!reason) return bad("Please tell us the reason for the return.");
      await db.update(orders).set({ returnRequest: reason }).where(eq(orders.id, o.id));
      await db.insert(orderEvents).values({ orderId: o.id, status: "return_requested", note: reason });
    } else return bad("Unknown request");
    return NextResponse.json({ ok: true });
  }
  return bad("Not found", 404);
}
