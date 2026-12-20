import Link from "next/link";
import { and, desc, eq, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { commissions, messages, newsletter, orderItems, orders, products, reviews, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { inr } from "@/lib/format";

const LIVE = ["paid", "confirmed", "processing", "shipped", "delivered"];

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  await requireAdmin();
  const { denied } = await searchParams;
  const [rev] = await db.select({ total: sql<number>`coalesce(sum(${orders.total}),0)::int`, n: sql<number>`count(*)::int` }).from(orders).where(inArray(orders.status, LIVE));
  const [paid] = await db.select({ total: sql<number>`coalesce(sum(${orders.total}),0)::int` }).from(orders).where(and(inArray(orders.status, LIVE), eq(orders.paymentStatus, "paid")));
  const byStatus = await db.select({ s: orders.status, n: sql<number>`count(*)::int` }).from(orders).groupBy(orders.status);
  const days = await db.execute<{ d: string; t: number }>(sql`select to_char(date_trunc('day', created_at), 'DD Mon') as d, coalesce(sum(total),0)::int as t from orders where status in ('paid','confirmed','processing','shipped','delivered') and created_at > now() - interval '14 days' group by date_trunc('day', created_at) order by date_trunc('day', created_at)`);
  const best = await db.select({ title: orderItems.title, q: sql<number>`sum(${orderItems.qty})::int`, r: sql<number>`sum((${orderItems.unitPrice}+${orderItems.framingPrice})*${orderItems.qty})::int` }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).where(inArray(orders.status, LIVE)).groupBy(orderItems.title).orderBy(desc(sql`sum(${orderItems.qty})`)).limit(5);
  const low = await db.select({ id: products.id, title: products.title, stock: products.stock, kind: products.kind }).from(products).where(and(eq(products.status, "published"), lt(products.stock, 4), sql`${products.kind} not in ('original','giftcard')`)).limit(8);
  const [cust] = await db.select({ n: sql<number>`count(*)::int`, recent: sql<number>`count(*) filter (where created_at > now() - interval '30 days')::int` }).from(users).where(eq(users.role, "customer"));
  const [pr] = await db.select({ n: sql<number>`count(*)::int` }).from(reviews).where(eq(reviews.status, "pending"));
  const [pc] = await db.select({ n: sql<number>`count(*)::int` }).from(commissions).where(inArray(commissions.status, ["requested", "accepted"]));
  const [pm] = await db.select({ n: sql<number>`count(*)::int` }).from(messages).where(eq(messages.status, "open"));
  const [sb] = await db.select({ n: sql<number>`count(*)::int` }).from(newsletter).where(eq(newsletter.status, "subscribed"));
  const [inv] = await db.select({ units: sql<number>`coalesce(sum(stock),0)::int`, value: sql<number>`coalesce(sum(stock*price_inr),0)::int`, n: sql<number>`count(*)::int` }).from(products).where(and(eq(products.status, "published"), sql`${products.kind} <> 'giftcard'`));
  const st = Object.fromEntries(byStatus.map((x) => [x.s, x.n]));
  const max = Math.max(1, ...days.rows.map((d) => d.t));
  const cards: [string, string, string?][] = [["Revenue (live orders)", inr(rev.total)], ["Orders", String(rev.n)], ["Average order value", inr(rev.n ? Math.round(rev.total / rev.n) : 0)], ["Collected online / paid", inr(paid.total)], ["Customers", `${cust.n} (+${cust.recent} in 30 days)`], ["Inventory", `${inv.units} units · ${inr(inv.value)}`]];
  return (
    <div className="space-y-8">
      <div><h1 className="font-serif text-4xl">Dashboard</h1>{denied && <p className="mt-2 rounded bg-vermilion/10 p-2 text-vermilion">You do not have permission for that section.</p>}</div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{cards.map(([l, v]) => <div key={l} className="bg-white p-5 shadow-sm"><p className="text-[11px] uppercase tracking-widest text-muted">{l}</p><p className="mt-1 font-serif text-3xl">{v}</p></div>)}</div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[["Pending refunds", st.needs_refund || 0, "/admin/orders?status=needs_refund"], ["Cancel/return requests", 0, "/admin/orders"], ["Reviews to moderate", pr.n, "/admin/reviews"], ["Open commissions", pc.n, "/admin/commissions"], ["Open messages", pm.n, "/admin/messages"], ["Newsletter subscribers", sb.n, "/admin/marketing"], ["Awaiting payment", st.pending_payment || 0, "/admin/orders?status=pending_payment"], ["Awaiting shipment", (st.paid || 0) + (st.confirmed || 0) + (st.processing || 0), "/admin/orders"]].map(([l, v, h]) => <Link key={String(l)} href={String(h)} className="block bg-white p-4 shadow-sm hover:ring-2 hover:ring-forest/30"><p className="text-[11px] uppercase tracking-widest text-muted">{l}</p><p className="font-serif text-3xl">{l === "Cancel/return requests" ? "→" : v}</p></Link>)}
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <section className="bg-white p-5 shadow-sm xl:col-span-2"><h2 className="font-serif text-2xl">Revenue · last 14 days</h2>
          {days.rows.length ? <div className="mt-4 flex h-44 items-end gap-2" role="img" aria-label="Revenue by day">{days.rows.map((d) => <div key={d.d} className="flex flex-1 flex-col items-center justify-end gap-1"><div className="w-full bg-forest" style={{ height: `${(d.t / max) * 100}%`, minHeight: 2 }} title={`${d.d}: ${inr(d.t)}`} /><span className="text-[9px] text-muted">{d.d.slice(0, 6)}</span></div>)}</div> : <p className="mt-4 text-muted">No orders in the last 14 days. Real data will appear here as soon as orders arrive.</p>}</section>
        <section className="bg-white p-5 shadow-sm"><h2 className="font-serif text-2xl">Orders by status</h2><ul className="mt-3 space-y-1.5">{byStatus.map((x) => <li key={x.s} className="flex justify-between"><span>{x.s.replace(/_/g, " ")}</span><b>{x.n}</b></li>)}{!byStatus.length && <li className="text-muted">No orders yet.</li>}</ul>
          <p className="mt-4 text-[12px] text-muted">Shipping performance: {st.delivered || 0} delivered · {st.shipped || 0} in transit. Conversion rate is not shown because visit tracking is not configured.</p></section>
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <section className="bg-white p-5 shadow-sm"><h2 className="font-serif text-2xl">Best sellers (actual sales)</h2><ul className="mt-3 divide-y divide-ink/10">{best.map((b) => <li key={b.title} className="flex justify-between py-2"><span>{b.title}</span><span className="text-muted">{b.q} sold · {inr(b.r)}</span></li>)}{!best.length && <li className="py-2 text-muted">No sales yet.</li>}</ul></section>
        <section className="bg-white p-5 shadow-sm"><h2 className="font-serif text-2xl">Inventory alerts</h2><ul className="mt-3 divide-y divide-ink/10">{low.map((p) => <li key={p.id} className="flex justify-between py-2"><Link className="underline" href={`/admin/products/${p.id}`}>{p.title}</Link><b className={p.stock === 0 ? "text-vermilion" : ""}>{p.stock} left</b></li>)}{!low.length && <li className="py-2 text-muted">All stocked items are healthy. One-of-a-kind originals are never restocked.</li>}</ul></section>
      </div>
    </div>
  );
}
