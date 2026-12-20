import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { commissions } from "@/db/schema";
import { CommissionActions } from "@/components/CommissionActions";
import { PageHeader } from "@/components/PageHeader";
import { getUser } from "@/lib/auth";
import { dateLabel, inr } from "@/lib/format";

export const metadata: Metadata = { title: "Commission", robots: { index: false } };

export default async function CommissionPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ email?: string }> }) {
  const { ref } = await params; const { email } = await searchParams;
  const [c] = await db.select().from(commissions).where(eq(commissions.ref, ref));
  const u = await getUser();
  if (!c || !((u && u.id === c.userId) || (email && email.toLowerCase() === c.email))) notFound();
  return (
    <>
      <PageHeader eyebrow="Commission" title={`${c.theme} · *${c.ref}*`} intro={`${c.widthIn}×${c.heightIn} in · ${c.technique} · ${c.framing} · requested ${dateLabel(c.createdAt)}`} crumbs={[["Home", "/"], ["Account", "/account"], [c.ref]]} motif="krishna" palette="mustard" />
      <div className="wrap grid gap-12 pb-10 lg:grid-cols-12">
        <div className="lg:col-span-7"><p className="badge">{c.status.replace(/_/g, " ")}</p>
          {c.quoteInr ? <div className="mt-6 border border-gold bg-gold/10 p-6"><p className="eyebrow plain">Quotation</p><p className="mt-2 font-serif text-5xl">{inr(c.quoteInr)}</p><p className="mt-2 text-[14px] text-muted">{c.quoteNote}</p><CommissionActions refId={c.ref} status={c.status} email={email} /></div> : <p className="mt-6 text-muted">Our studio is preparing your quotation.</p>}
          <h2 className="mt-10 font-serif text-3xl">Progress</h2>
          <ol className="mt-4 space-y-4 border-l border-gold pl-5">{c.progress.length ? c.progress.map((p, i) => <li key={i} className="text-[14px]"><span className="text-muted">{dateLabel(p.at)}</span><p>{p.note}</p>{p.photo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.photo} alt="Progress photograph" className="mt-2 max-h-64" />}</li>) : <li className="text-muted">Updates and progress photographs will appear here.</li>}</ol></div>
        <aside className="lg:col-span-5"><dl className="divide-y divide-ink/10 border-y border-ink/10 text-[14px]">{[["Colours", c.colors || "Open"], ["Artist preference", c.artistPref], ["Budget", inr(c.budgetInr)], ["Needed by", c.deadline || "Flexible"], ["Notes", c.notes || "—"]].map(([k, v]) => <div key={k} className="flex justify-between gap-6 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>)}</dl>
          <div className="mt-4 flex flex-wrap gap-2">{c.referenceUrls.map((r) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={r} src={r} alt="Reference" className="h-24 w-24 object-cover" />)}</div></aside>
      </div>
    </>
  );
}
