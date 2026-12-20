import Link from "next/link";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { commissions } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { dateLabel, inr } from "@/lib/format";

export default async function AdminCommissions() {
  await requireAdmin("support");
  const rows = await db.select().from(commissions).orderBy(desc(commissions.createdAt));
  return (
    <div className="space-y-5"><h1 className="font-serif text-4xl">Commissions</h1>
      <div className="overflow-x-auto bg-white shadow-sm"><table className="w-full text-left"><thead className="border-b text-[11px] uppercase tracking-widest text-muted"><tr><th className="p-3">Ref</th><th>Customer</th><th>Brief</th><th>Budget</th><th>Quote</th><th>Status</th><th>Date</th></tr></thead><tbody>
        {rows.map((c) => <tr key={c.id} className="border-b border-ink/5"><td className="p-3"><Link className="font-medium underline" href={`/admin/commissions/${c.id}`}>{c.ref}</Link></td><td>{c.name}<br /><span className="text-[12px] text-muted">{c.email}</span></td><td>{c.widthIn}×{c.heightIn} · {c.theme} · {c.technique}</td><td>{inr(c.budgetInr)}</td><td>{c.quoteInr ? inr(c.quoteInr) : "—"}</td><td><span className="badge">{c.status.replace("_", " ")}</span></td><td>{dateLabel(c.createdAt)}</td></tr>)}
        {!rows.length && <tr><td colSpan={7} className="p-8 text-center text-muted">No commission requests yet.</td></tr>}</tbody></table></div></div>
  );
}
