import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { commissions } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { dateLabel, inr } from "@/lib/format";
import { commissionAction } from "../../actions";

export default async function AdminCommission({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("support");
  const [c] = await db.select().from(commissions).where(eq(commissions.id, Number((await params).id)));
  if (!c) notFound();
  return (
    <div className="max-w-4xl space-y-6"><Link href="/admin/commissions" className="text-[12px] underline">← Commissions</Link>
      <h1 className="font-serif text-4xl">{c.ref} · {c.theme}</h1><p><span className="badge">{c.status}</span> {c.name} · {c.email} {c.phone && `· ${c.phone}`}</p>
      <section className="bg-white p-5 shadow-sm"><p>{c.widthIn}×{c.heightIn} in · {c.technique} · {c.colors || "colours open"} · {c.framing} · artist: {c.artistPref} · budget {inr(c.budgetInr)} · needed by {c.deadline || "flexible"}</p><p className="mt-2 whitespace-pre-wrap">{c.notes}</p><div className="mt-3 flex gap-2">{c.referenceUrls.map((r) => /* eslint-disable-next-line @next/next/no-img-element */ <a key={r} href={r} target="_blank" rel="noreferrer"><img src={r} alt="Reference" className="h-24 w-24 object-cover" /></a>)}</div></section>
      <section className="bg-white p-5 shadow-sm"><h2 className="font-serif text-2xl">Quotation</h2><form action={commissionAction} className="mt-2 grid gap-3 sm:grid-cols-3"><input type="hidden" name="id" value={c.id} /><input type="hidden" name="op" value="quote" /><input name="quote" type="number" required defaultValue={c.quoteInr ?? ""} placeholder="Quote (₹)" className="box-field" /><input name="note" defaultValue={c.quoteNote ?? ""} placeholder="Scope, timeline, advance %, payment instructions" className="box-field sm:col-span-2" /><button className="btn btn-green !py-2 sm:col-span-3 sm:w-fit">Send quotation to customer</button></form><p className="mt-2 text-[12px] text-muted">Advance and balance payments are collected via the instructions in your quotation (UPI / bank transfer) and recorded as progress notes below.</p></section>
      <section className="bg-white p-5 shadow-sm"><h2 className="font-serif text-2xl">Progress update</h2><form action={commissionAction} className="mt-2 grid gap-3 sm:grid-cols-2"><input type="hidden" name="id" value={c.id} /><input type="hidden" name="op" value="progress" /><select name="status" defaultValue={c.status} className="box-field">{["requested", "quoted", "accepted", "in_progress", "completed", "declined"].map((s) => <option key={s}>{s}</option>)}</select><input name="photo" placeholder="Progress photo URL (upload via product image tool)" className="box-field" /><textarea name="note" required placeholder="Update for the customer (emailed)" className="box-field sm:col-span-2" rows={3} /><button className="btn btn-green !py-2 sm:w-fit">Post update</button></form>
        <ol className="mt-4 space-y-2 border-l border-gold pl-4 text-[13.5px]">{c.progress.map((p, i) => <li key={i}><span className="text-muted">{dateLabel(p.at)}</span> {p.note}</li>)}</ol></section></div>
  );
}
