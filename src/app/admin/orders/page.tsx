import Link from "next/link";
import { desc, eq, ilike, or, and } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { dateLabel, inr } from "@/lib/format";
import { bulkOrders } from "../actions";

const STATUSES = ["pending_payment", "confirmed", "paid", "processing", "shipped", "delivered", "cancelled", "expired", "refunded", "needs_refund", "payment_failed"];

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await requireAdmin("orders");
  const { status, q } = await searchParams;
  const rows = await db.select().from(orders).where(and(status ? eq(orders.status, status) : undefined, q ? or(ilike(orders.number, `%${q}%`), ilike(orders.email, `%${q}%`)) : undefined)).orderBy(desc(orders.createdAt)).limit(200);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-serif text-4xl">Orders</h1><a className="btn btn-ghost !py-2" href="/admin/export?type=orders">Export CSV</a></div>
      <form className="flex flex-wrap gap-2"><input name="q" defaultValue={q} placeholder="Order number or email" className="box-field max-w-xs !py-2" /><select name="status" defaultValue={status} className="box-field max-w-48 !py-2"><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select><button className="btn btn-ghost !py-2">Filter</button></form>
      <form action={bulkOrders}>
        <div className="overflow-x-auto bg-white shadow-sm"><table className="w-full text-left"><thead className="border-b border-ink/10 text-[11px] uppercase tracking-widest text-muted"><tr><th className="p-3" /><th>Order</th><th>Date</th><th>Customer</th><th>Payment</th><th>Status</th><th className="text-right">Total</th></tr></thead>
          <tbody>{rows.map((o) => <tr key={o.id} className="border-b border-ink/5"><td className="p-3"><input type="checkbox" name="ids" value={o.id} aria-label={`Select ${o.number}`} /></td><td><Link className="font-medium underline" href={`/admin/orders/${o.id}`}>{o.number}</Link>{(o.cancelRequested || o.returnRequest) && <span className="badge ml-2 !bg-gold/30">request</span>}</td><td>{dateLabel(o.createdAt)}</td><td>{o.shippingAddress.name}<br /><span className="text-[12px] text-muted">{o.email}</span></td><td>{o.paymentMethod} · {o.paymentStatus}</td><td><span className="badge">{o.status.replace(/_/g, " ")}</span></td><td className="p-3 text-right">{inr(o.total)}</td></tr>)}
            {!rows.length && <tr><td colSpan={7} className="p-8 text-center text-muted">No orders match.</td></tr>}</tbody></table></div>
        <div className="mt-3 flex items-center gap-2"><select name="status" className="box-field max-w-48 !py-2" defaultValue="processing">{["processing", "shipped", "delivered", "cancelled"].map((s) => <option key={s}>{s}</option>)}</select><button className="btn btn-green !py-2">Update selected</button></div>
      </form>
    </div>
  );
}
