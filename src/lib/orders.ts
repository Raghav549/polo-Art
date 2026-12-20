import "server-only";
import { randomBytes } from "crypto";
import { and, eq, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { artists, coupons, giftCards, orderEvents, orderItems, orders, products, users, notifications, type AddressJson } from "@/db/schema";
import { getSettings } from "./settings";
import { createRazorpayOrder, fetchOrderPayments, razorpayEnabled, refundPayment } from "./razorpay";
import { button, sendEmail } from "./email";
import { SITE_URL, inr } from "./format";

export type CartInput = { productId: number; qty: number; framing: string }[];
export type QuoteOpts = { coupon?: string; giftCode?: string; pincode?: string; giftWrap?: boolean };

export const RESERVED = ["pending_payment"];
export const LIVE_STATUSES = ["paid", "confirmed", "processing", "shipped", "delivered"];

export function zoneFor(pin?: string) {
  const d = (pin || "")[0];
  if (d === "8" || d === "7") return { zone: "A", label: "Eastern India", mult: 1, days: "3–5" };
  if (d === "6") return { zone: "C", label: "South India", mult: 1.4, days: "6–9" };
  if (d === "1" || d === "2" || d === "3" || d === "4" || d === "5") return { zone: "B", label: "Rest of India", mult: 1.2, days: "5–8" };
  return { zone: "B", label: "India", mult: 1.2, days: "5–8" };
}

export async function quote(items: CartInput, opts: QuoteOpts = {}) {
  const s = await getSettings();
  const ids = items.map((i) => i.productId);
  const rows = ids.length
    ? await db.select({ p: products, artist: artists.name }).from(products).leftJoin(artists, eq(artists.id, products.artistId)).where(and(inArray(products.id, ids), eq(products.status, "published")))
    : [];
  const byId = new Map(rows.map((r) => [r.p.id, r]));
  const issues: string[] = [];
  const lines = [];
  for (const it of items) {
    const r = byId.get(it.productId);
    if (!r) { issues.push("An artwork in your bag is no longer available."); continue; }
    const p = r.p;
    let qty = Math.max(1, Math.min(10, Math.floor(it.qty) || 1));
    if (p.kind === "original") qty = 1;
    if (p.stock < 1) { issues.push(`"${p.title}" has just been sold.`); continue; }
    if (qty > p.stock) { issues.push(`Only ${p.stock} of "${p.title}" available.`); qty = p.stock; }
    const framing = p.framingAvailable && p.kind !== "giftcard" && ["wood", "black"].includes(it.framing) ? it.framing : "none";
    const framingPrice = framing === "none" ? 0 : s.framePrice;
    lines.push({ product: p, artist: r.artist || "", qty, framing, framingPrice, lineTotal: (p.priceInr + framingPrice) * qty });
  }
  const subtotal = lines.reduce((a, l) => a + l.lineTotal, 0);
  let discount = 0, couponMsg = "", couponCode: string | null = null;
  if (opts.coupon) {
    const [c] = await db.select().from(coupons).where(eq(coupons.code, opts.coupon.trim().toUpperCase())).limit(1);
    if (!c || !c.active || (c.expiresAt && c.expiresAt < new Date()) || (c.maxUses != null && c.used >= c.maxUses)) couponMsg = "This code is not valid.";
    else if (subtotal < c.minSubtotal) couponMsg = `Add ${inr(c.minSubtotal - subtotal)} more to use this code.`;
    else {
      discount = c.type === "percent" ? Math.floor((subtotal * c.value) / 100) : Math.min(c.value, subtotal);
      couponCode = c.code;
      couponMsg = `${c.code} applied.`;
    }
  }
  const onlyGift = lines.length > 0 && lines.every((l) => l.product.kind === "giftcard");
  const afterDiscount = subtotal - discount;
  const z = zoneFor(opts.pincode);
  let shipping = 0;
  if (lines.length && !onlyGift && afterDiscount < s.freeShippingThreshold) shipping = Math.round((s.flatShipping * z.mult) / 10) * 10;
  const wrap = opts.giftWrap ? s.giftWrapPrice : 0;
  const beforeGc = afterDiscount + shipping + wrap;
  let giftCardAmount = 0, giftMsg = "", giftCode: string | null = null;
  if (opts.giftCode) {
    const [g] = await db.select().from(giftCards).where(eq(giftCards.code, opts.giftCode.trim().toUpperCase())).limit(1);
    if (!g || !g.active || g.balance <= 0) giftMsg = "This gift card is not valid or has no balance.";
    else {
      giftCardAmount = Math.min(g.balance, beforeGc);
      giftCode = g.code;
      giftMsg = `${inr(giftCardAmount)} applied from gift card.`;
    }
  }
  const total = beforeGc - giftCardAmount;
  const taxable = Math.max(0, afterDiscount - lines.filter((l) => l.product.kind === "giftcard").reduce((a, l) => a + l.lineTotal, 0));
  const gstIncluded = Math.round((taxable * s.gstPercent) / (100 + s.gstPercent));
  return { lines, subtotal, discount, couponMsg, couponCode, shipping, wrap, giftCardAmount, giftMsg, giftCode, total, gstIncluded, gstPercent: s.gstPercent, issues, zone: z, hasGift: lines.some((l) => l.product.kind === "giftcard"), freeThreshold: s.freeShippingThreshold };
}

const newNumber = () => {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `PA-${ymd}-${randomBytes(3).toString("hex").toUpperCase()}`;
};

async function addEvent(orderId: number, status: string, note = "") {
  await db.insert(orderEvents).values({ orderId, status, note });
}

export class CheckoutError extends Error {
  constructor(message: string, public status = 409) { super(message); }
}

export type CheckoutInput = {
  items: CartInput; email: string; phone: string; shipping: AddressJson; billing?: AddressJson;
  method: "razorpay" | "cod"; coupon?: string; giftCode?: string; giftWrap?: boolean; giftMessage?: string; note?: string;
  idempotencyKey: string; userId?: number | null;
};

export async function releaseExpired() {
  const stale = await db.select({ id: orders.id }).from(orders).where(and(eq(orders.status, "pending_payment"), lt(orders.reservedUntil, new Date())));
  for (const o of stale) {
    // last chance: if Razorpay captured the payment, honour it instead of releasing
    if (await reconcileOrder(o.id)) continue;
    await releaseOrder(o.id, "expired", "Reservation expired without payment");
  }
  return stale.length;
}

export async function createOrder(input: CheckoutInput) {
  await releaseExpired();
  const [existing] = await db.select().from(orders).where(eq(orders.idempotencyKey, input.idempotencyKey)).limit(1);
  if (existing) return { order: existing, resumed: true };
  const s = await getSettings();
  const q = await quote(input.items, { coupon: input.coupon, giftCode: input.giftCode, pincode: input.shipping.pincode, giftWrap: input.giftWrap });
  if (!q.lines.length) throw new CheckoutError("Your bag is empty or its artworks are no longer available.");
  if (q.issues.length) throw new CheckoutError(q.issues[0]);
  let method: string = input.method;
  if (q.total === 0) method = "giftcard";
  if (method === "cod") {
    if (!s.codEnabled) throw new CheckoutError("Cash on delivery is not available.", 400);
    if (q.hasGift) throw new CheckoutError("Gift cards cannot be paid with cash on delivery.", 400);
    if (q.total > s.codMax) throw new CheckoutError(`Cash on delivery is available up to ${inr(s.codMax)}.`, 400);
  }
  if (method === "razorpay" && !razorpayEnabled()) throw new CheckoutError("Online payments are not configured yet.", 503);

  const order = await db.transaction(async (tx) => {
    for (const l of q.lines) {
      const res = await tx.update(products).set({ stock: sql`${products.stock} - ${l.qty}` }).where(and(eq(products.id, l.product.id), eq(products.status, "published"), sql`${products.stock} >= ${l.qty}`)).returning({ id: products.id });
      if (!res.length) throw new CheckoutError(`"${l.product.title}" was just reserved or sold. Please choose another artwork.`);
    }
    if (q.couponCode) {
      const r = await tx.update(coupons).set({ used: sql`${coupons.used} + 1` }).where(and(eq(coupons.code, q.couponCode), sql`(${coupons.maxUses} is null or ${coupons.used} < ${coupons.maxUses})`)).returning({ id: coupons.id });
      if (!r.length) throw new CheckoutError("This coupon has been fully redeemed.");
    }
    if (q.giftCode && q.giftCardAmount > 0) {
      const r = await tx.update(giftCards).set({ balance: sql`${giftCards.balance} - ${q.giftCardAmount}` }).where(and(eq(giftCards.code, q.giftCode), sql`${giftCards.balance} >= ${q.giftCardAmount}`)).returning({ id: giftCards.id });
      if (!r.length) throw new CheckoutError("Gift card balance has changed. Please re-apply it.");
    }
    const paidNow = method === "giftcard";
    const [o] = await tx.insert(orders).values({
      number: newNumber(), userId: input.userId ?? null, email: input.email.toLowerCase(), phone: input.phone,
      status: method === "cod" ? "confirmed" : paidNow ? "paid" : "pending_payment",
      paymentMethod: method, paymentStatus: method === "cod" ? "cod_pending" : paidNow ? "paid" : "unpaid",
      subtotal: q.subtotal, discount: q.discount, giftCardAmount: q.giftCardAmount, shipping: q.shipping + q.wrap, gstIncluded: q.gstIncluded, total: q.total,
      couponCode: q.couponCode, giftCardCode: q.giftCode, shippingAddress: input.shipping, billingAddress: input.billing || input.shipping,
      giftWrap: !!input.giftWrap, giftMessage: input.giftMessage?.slice(0, 300) || null, customerNote: input.note?.slice(0, 500) || null,
      reservedUntil: method === "razorpay" ? new Date(Date.now() + 20 * 60_000) : null,
      idempotencyKey: input.idempotencyKey, paidAt: paidNow ? new Date() : null,
    }).returning();
    await tx.insert(orderItems).values(q.lines.map((l) => ({
      orderId: o.id, productId: l.product.id, title: l.product.title, sku: l.product.sku, artistName: l.artist, kind: l.product.kind,
      unitPrice: l.product.priceInr, framing: l.framing, framingPrice: l.framingPrice, qty: l.qty,
      snapshot: { motif: l.product.motif, palette: l.product.palette, seed: l.product.seed, orientation: l.product.orientation, widthIn: l.product.widthIn, heightIn: l.product.heightIn, slug: l.product.slug, imageUrl: l.product.imageUrl, material: l.product.material },
    })));
    await tx.insert(orderEvents).values({ orderId: o.id, status: o.status, note: method === "cod" ? "Order placed — pay on delivery" : paidNow ? "Paid in full with gift card" : "Order placed — awaiting payment; artworks reserved for 20 minutes" });
    return o;
  });

  let razorpay: { orderId: string } | null = null;
  if (method === "razorpay") {
    try {
      const r = await createRazorpayOrder(order.total, order.number, { orderNumber: order.number });
      await db.update(orders).set({ razorpayOrderId: r.id }).where(eq(orders.id, order.id));
      razorpay = { orderId: r.id };
      order.razorpayOrderId = r.id;
    } catch (e) {
      await releaseOrder(order.id, "payment_failed", "Could not create payment order");
      throw new CheckoutError("Payment gateway is unavailable right now. Please try again.", 502);
    }
  }
  if (order.status === "confirmed" || order.status === "paid") await onOrderConfirmed(order.id);
  return { order, resumed: false, razorpay };
}

/** Restores stock/coupon/gift card for an order that never completed. Idempotent via status guard. */
export async function releaseOrder(orderId: number, newStatus: string, note: string) {
  await db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!o || ["expired", "cancelled", "refunded", "payment_failed"].includes(o.status)) return;
    if (o.status === "pending_payment" || o.status === "confirmed" || o.status === "paid" || o.status === "processing" || o.status === "needs_refund") {
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, o.id));
      for (const it of items) if (it.productId) await tx.update(products).set({ stock: sql`${products.stock} + ${it.qty}` }).where(eq(products.id, it.productId));
      if (o.couponCode) await tx.update(coupons).set({ used: sql`greatest(${coupons.used} - 1, 0)` }).where(eq(coupons.code, o.couponCode));
      if (o.giftCardCode && o.giftCardAmount > 0) await tx.update(giftCards).set({ balance: sql`${giftCards.balance} + ${o.giftCardAmount}` }).where(eq(giftCards.code, o.giftCardCode));
    }
    await tx.update(orders).set({ status: newStatus, reservedUntil: null }).where(eq(orders.id, orderId));
    await tx.insert(orderEvents).values({ orderId, status: newStatus, note });
  });
}

/** Marks an order paid after server-side verification (signature or webhook). Idempotent. */
export async function finalizePaid(orderId: number, paymentId: string) {
  let confirmed = false;
  await db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!o || LIVE_STATUSES.includes(o.status) || o.status === "refunded" || o.status === "needs_refund") return;
    if (o.status === "expired" || o.status === "payment_failed" || o.status === "cancelled") {
      // payment arrived after release: try to take the stock again, otherwise flag for refund
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, o.id));
      let ok = true;
      for (const it of items) {
        if (!it.productId) continue;
        const r = await tx.update(products).set({ stock: sql`${products.stock} - ${it.qty}` }).where(and(eq(products.id, it.productId), sql`${products.stock} >= ${it.qty}`)).returning({ id: products.id });
        if (!r.length) { ok = false; break; }
      }
      if (!ok) {
        await tx.update(orders).set({ status: "needs_refund", paymentStatus: "paid", razorpayPaymentId: paymentId, paidAt: new Date() }).where(eq(orders.id, orderId));
        await tx.insert(orderEvents).values({ orderId, status: "needs_refund", note: "Payment captured after reservation expired and artwork was sold. Refund required." });
        return;
      }
    }
    await tx.update(orders).set({ status: "paid", paymentStatus: "paid", razorpayPaymentId: paymentId, paidAt: new Date(), reservedUntil: null }).where(eq(orders.id, orderId));
    await tx.insert(orderEvents).values({ orderId, status: "paid", note: `Payment verified (${paymentId})` });
    confirmed = true;
  });
  if (confirmed) await onOrderConfirmed(orderId);
  return confirmed;
}

async function onOrderConfirmed(orderId: number) {
  const [o] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (!o) return;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  for (const it of items) {
    if (it.kind === "original" && !it.certificateCode) {
      const code = `PA-${randomBytes(4).toString("hex").toUpperCase()}`;
      await db.update(orderItems).set({ certificateCode: code }).where(eq(orderItems.id, it.id));
      if (it.productId) await db.update(products).set({ certificateCode: code }).where(eq(products.id, it.productId));
    }
    if (it.kind === "giftcard" && o.paymentStatus === "paid") {
      for (let n = 0; n < it.qty; n++) {
        const code = `GC-${randomBytes(4).toString("hex").toUpperCase()}`;
        await db.insert(giftCards).values({ code, initial: it.unitPrice, balance: it.unitPrice, purchaserEmail: o.email, orderId });
        await sendEmail(o.email, `Your Polo Art gift card ${code}`, "Your gift card", `<p>Value: <b>${inr(it.unitPrice)}</b></p><p>Code: <b style="font-size:20px;letter-spacing:2px">${code}</b></p><p>Redeem it at checkout on any artwork.</p>`);
      }
    }
  }
  const rows = items.map((i) => `<tr><td style="padding:6px 0">${i.title} × ${i.qty}</td><td align="right">${inr((i.unitPrice + i.framingPrice) * i.qty)}</td></tr>`).join("");
  await sendEmail(o.email, `Polo Art order ${o.number} confirmed`, "Thank you — your order is confirmed",
    `<p>Order <b>${o.number}</b> is ${o.paymentMethod === "cod" ? "confirmed (pay on delivery)" : "paid"}. Our studio will now prepare your artwork with care.</p><table width="100%">${rows}<tr><td style="border-top:1px solid #d9c9a8;padding-top:8px"><b>Total</b></td><td align="right" style="border-top:1px solid #d9c9a8;padding-top:8px"><b>${inr(o.total)}</b></td></tr></table>${button(`${SITE_URL}/order/${o.number}?email=${encodeURIComponent(o.email)}`, "Track your order")}`);
  if (o.userId) await db.insert(notifications).values({ userId: o.userId, title: `Order ${o.number} confirmed`, body: `Total ${inr(o.total)}`, href: `/order/${o.number}` });
}

/** Asks Razorpay whether an order has a captured payment (reconciliation). Returns true if finalized. */
export async function reconcileOrder(orderId: number) {
  if (!razorpayEnabled()) return false;
  const [o] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (!o?.razorpayOrderId) return false;
  try {
    const r = await fetchOrderPayments(o.razorpayOrderId);
    const cap = r.items.find((p) => p.status === "captured");
    if (cap) { await finalizePaid(o.id, cap.id); return true; }
  } catch { /* gateway unreachable; try again on next run */ }
  return false;
}

export async function setOrderStatus(orderId: number, status: string, note = "") {
  const [o] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (!o) return;
  if (status === "cancelled") {
    await releaseOrder(orderId, "cancelled", note || "Order cancelled");
  } else {
    const patch: Partial<typeof orders.$inferInsert> = { status };
    if (status === "delivered" && o.paymentMethod === "cod") patch.paymentStatus = "paid";
    await db.update(orders).set(patch).where(eq(orders.id, orderId));
    await addEvent(orderId, status, note);
  }
  if (["shipped", "delivered", "cancelled"].includes(status)) {
    const [n] = await db.select().from(orders).where(eq(orders.id, orderId));
    await sendEmail(n.email, `Polo Art order ${n.number}: ${status}`, `Your order is ${status}`,
      `<p>Order <b>${n.number}</b> is now <b>${status}</b>.${status === "shipped" && n.trackingNumber ? ` Tracking: ${n.carrier || ""} ${n.trackingNumber}` : ""}</p>${note ? `<p>${note}</p>` : ""}${button(`${SITE_URL}/order/${n.number}?email=${encodeURIComponent(n.email)}`, "View order")}`);
    if (n.userId) await db.insert(notifications).values({ userId: n.userId, title: `Order ${n.number} ${status}`, body: note, href: `/order/${n.number}` });
  }
}

export async function refundOrder(orderId: number) {
  const [o] = await db.select().from(orders).where(eq(orders.id, orderId));
  if (!o) throw new Error("Order not found");
  if (o.status === "refunded") return "already";
  let note = "Refund recorded manually";
  if (o.paymentMethod === "razorpay" && o.razorpayPaymentId && razorpayEnabled() && o.total > 0) {
    const r = await refundPayment(o.razorpayPaymentId, o.total);
    note = `Refund ${r.id} initiated with Razorpay`;
  }
  await releaseOrder(orderId, "refunded", note);
  await db.update(orders).set({ paymentStatus: "refunded" }).where(eq(orders.id, orderId));
  await sendEmail(o.email, `Refund for order ${o.number}`, "Your refund is on its way", `<p>We have initiated a refund of <b>${inr(o.total)}</b> for order ${o.number}. It typically reaches your original payment method in 5–7 business days.</p>`);
  return "ok";
}

export async function runMaintenance() {
  const expired = await releaseExpired();
  const failed = await db.select({ id: orders.id }).from(orders).where(and(eq(orders.status, "payment_failed")));
  void failed;
  return { expired };
}

export { users };
