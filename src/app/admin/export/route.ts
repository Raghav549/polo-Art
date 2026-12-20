import { NextResponse } from "next/server";
import { db } from "@/db";
import { newsletter, orders, products, users } from "@/db/schema";
import { getUser, can } from "@/lib/auth";

const esc = (v: unknown) => { const s = v == null ? "" : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csv = (rows: Record<string, unknown>[]) => rows.length ? [Object.keys(rows[0]).join(","), ...rows.map((r) => Object.values(r).map(esc).join(","))].join("\n") : "no data";

export async function GET(req: Request) {
  const u = await getUser();
  const type = new URL(req.url).searchParams.get("type") || "";
  const need: Record<string, string> = { products: "catalog", orders: "orders", customers: "customers", subscribers: "orders" };
  if (!u || !need[type] || !can(u.role, need[type])) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  let rows: Record<string, unknown>[] = [];
  if (type === "products") rows = (await db.select().from(products)).map((p) => ({ title: p.title, priceInr: p.priceInr, kind: p.kind, style: p.style, theme: p.theme, motif: p.motif, palette: p.palette, widthIn: p.widthIn, heightIn: p.heightIn, stock: p.stock, sku: p.sku, status: p.status, description: p.description, imageUrl: p.imageUrl }));
  if (type === "orders") rows = (await db.select().from(orders)).map((o) => ({ number: o.number, date: o.createdAt.toISOString(), email: o.email, name: o.shippingAddress.name, city: o.shippingAddress.city, pincode: o.shippingAddress.pincode, status: o.status, payment: o.paymentMethod, paymentStatus: o.paymentStatus, subtotal: o.subtotal, discount: o.discount, shipping: o.shipping, gst: o.gstIncluded, total: o.total }));
  if (type === "customers") rows = (await db.select().from(users)).map((x) => ({ name: x.name, email: x.email, role: x.role, verified: x.emailVerified, marketingConsent: x.marketingConsent, joined: x.createdAt.toISOString() }));
  if (type === "subscribers") rows = (await db.select().from(newsletter)).map((x) => ({ email: x.email, status: x.status, consentAt: x.consentAt.toISOString() }));
  return new NextResponse(csv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="polo-art-${type}.csv"` } });
}
