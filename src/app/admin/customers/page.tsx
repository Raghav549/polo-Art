import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { dateLabel, inr } from "@/lib/format";
import { setRole } from "../actions";

export default async function AdminCustomers() {
  const me = await requireAdmin("customers");
  const rows = await db.select({ u: users, orders: sql<number>`(select count(*)::int from orders o where o.user_id = ${users.id})`, spent: sql<number>`(select coalesce(sum(total),0)::int from orders o where o.user_id = ${users.id} and o.status in ('paid','confirmed','processing','shipped','delivered'))` }).from(users).where(sql`${users.deletedAt} is null`).orderBy(desc(users.createdAt)).limit(300);
  void orders; void eq;
  return (
    <div className="space-y-5"><div className="flex items-center justify-between"><h1 className="font-serif text-4xl">Customers &amp; staff</h1><a className="btn btn-ghost !py-2" href="/admin/export?type=customers">Export CSV</a></div>
      <div className="overflow-x-auto bg-white shadow-sm"><table className="w-full text-left"><thead className="border-b text-[11px] uppercase tracking-widest text-muted"><tr><th className="p-3">Name</th><th>Email</th><th>Orders</th><th>Spent</th><th>Joined</th><th>Role</th></tr></thead><tbody>
        {rows.map(({ u, orders: n, spent }) => <tr key={u.id} className="border-b border-ink/5"><td className="p-3">{u.name}</td><td>{u.email} {u.emailVerified && <span className="text-forest">✓</span>}</td><td>{n}</td><td>{inr(spent)}</td><td>{dateLabel(u.createdAt)}</td>
          <td>{me.role === "owner" && u.role !== "owner" ? <form action={setRole} className="flex gap-1"><input type="hidden" name="id" value={u.id} /><select name="role" defaultValue={u.role} className="box-field !py-1">{["customer", "admin", "catalog", "orders", "support", "artist"].map((r) => <option key={r}>{r}</option>)}</select><button className="btn btn-ghost !py-1">Set</button></form> : <span className="badge">{u.role}</span>}</td></tr>)}</tbody></table></div>
      <p className="text-[12px] text-muted">Roles: owner (everything) · admin (everything) · catalog (products, collections, content) · orders (orders, coupons, customers) · support (messages, reviews, commissions) · artist (artist portal). Only the owner can change roles.</p></div>
  );
}
