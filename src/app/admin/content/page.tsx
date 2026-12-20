import { asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { artists, auditLogs, emailLog, gallery, products } from "@/db/schema";
import { MOTIFS, PALETTE_NAMES } from "@/components/Artwork";
import { requireAdmin } from "@/lib/auth";
import { getSettings, SECTION_LABELS } from "@/lib/settings";
import { galleryAction, removeDemoContent, saveSite } from "../actions";

const T = ({ n, l, d, w }: { n: string; l: string; d: string | number; w?: string }) => <label className={`block ${w || ""}`}><span className="lbl">{l}</span><input name={n} defaultValue={d} className="box-field !py-2" /></label>;
const C = ({ n, l, d }: { n: string; l: string; d: boolean }) => <label className="flex items-center gap-2"><input type="checkbox" name={n} defaultChecked={d} className="accent-[#124F42]" />{l}</label>;
const S = ({ n, o, d }: { n: string; o: readonly string[]; d: string }) => <select name={n} defaultValue={d} className="box-field !py-2">{o.map((x) => <option key={x}>{x}</option>)}</select>;

export default async function Content() {
  const me = await requireAdmin("content");
  const s = await getSettings();
  const [gal, logs, mails, demo, prods] = await Promise.all([
    db.select().from(gallery).orderBy(asc(gallery.sortOrder)), db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(25), db.select().from(emailLog).orderBy(desc(emailLog.createdAt)).limit(10),
    db.select({ n: sql<number>`count(*)::int` }).from(products).where(eq(products.isDemo, true)), db.select({ id: products.id, title: products.title }).from(products).orderBy(asc(products.title)).limit(200),
  ]);
  void artists;
  const emailMode = process.env.RESEND_API_KEY ? "Resend (live)" : "Logged to database only (set RESEND_API_KEY)";
  return (
    <div className="max-w-5xl space-y-12"><h1 className="font-serif text-4xl">Site content &amp; settings</h1>
      <form action={saveSite} className="space-y-8">
        <section className="space-y-4 bg-white p-6 shadow-sm"><h2 className="font-serif text-2xl">Homepage hero slides</h2>
          {[0, 1, 2].map((i) => { const h = s.hero[i]; return (
            <fieldset key={i} className="grid gap-3 border border-ink/10 p-4 sm:grid-cols-4"><legend className="px-2 text-[12px] uppercase tracking-widest text-muted">Slide {i + 1}{i > 0 && " (leave headline empty to remove)"}</legend>
              <T n={`h${i}eyebrow`} l="Eyebrow" d={h?.eyebrow || ""} /><T n={`h${i}a`} l="Headline — start" d={h?.headlineA || ""} /><T n={`h${i}em`} l="Headline — italic word" d={h?.headlineEm || ""} /><T n={`h${i}b`} l="Headline — end" d={h?.headlineB || ""} />
              <label className="sm:col-span-4"><span className="lbl">Description</span><textarea name={`h${i}body`} defaultValue={h?.body || ""} rows={2} className="box-field" /></label>
              <T n={`h${i}cta`} l="Button label" d={h?.ctaLabel || ""} /><T n={`h${i}href`} l="Button link" d={h?.ctaHref || "/shop"} /><label><span className="lbl">Motif</span><S n={`h${i}motif`} o={MOTIFS} d={h?.motif || "lotus"} /></label><label><span className="lbl">Painting palette</span><S n={`h${i}palette`} o={PALETTE_NAMES} d={h?.palette || "vermilion"} /></label>
              <label><span className="lbl">Backdrop tone</span><S n={`h${i}tone`} o={["vermilion", "burgundy", "indigo", "forest"]} d={h?.tone || "vermilion"} /></label></fieldset>); })}</section>
        <section className="bg-white p-6 shadow-sm"><h2 className="font-serif text-2xl">Homepage sections</h2><p className="text-[12.5px] text-muted">Order (lowest first) and visibility. Changes publish immediately.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">{s.sections.map((x, i) => <div key={x.id} className="flex items-center gap-3"><input name={`ord_${x.id}`} type="number" defaultValue={i + 1} className="box-field !w-16 !py-1" aria-label={`${x.id} order`} /><C n={`vis_${x.id}`} l={SECTION_LABELS[x.id] || x.id} d={x.visible} /></div>)}</div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2"><T n="heritageHeadline" l="Heritage headline" d={s.heritageHeadline} /><T n="newsletterHeadline" l="Newsletter headline" d={s.newsletterHeadline} /></div></section>
        <section className="grid gap-3 bg-white p-6 shadow-sm sm:grid-cols-2"><h2 className="font-serif text-2xl sm:col-span-2">Brand, contact &amp; navigation text</h2>
          <T n="announcement" l="Announcement bar" d={s.announcement} w="sm:col-span-2" /><T n="socialHandle" l="Social handle" d={s.socialHandle} /><T n="instagramUrl" l="Social URL" d={s.instagramUrl} /><T n="contactEmail" l="Contact email" d={s.contactEmail} /><T n="contactPhone" l="Contact phone" d={s.contactPhone} /><T n="address" l="Studio address" d={s.address} w="sm:col-span-2" /></section>
        <section className="grid gap-3 bg-white p-6 shadow-sm sm:grid-cols-3"><h2 className="font-serif text-2xl sm:col-span-3">Commerce</h2>
          <T n="freeShippingThreshold" l="Free shipping above (₹)" d={s.freeShippingThreshold} /><T n="flatShipping" l="Base shipping (₹)" d={s.flatShipping} /><T n="framePrice" l="Frame price (₹)" d={s.framePrice} /><T n="giftWrapPrice" l="Gift wrap (₹)" d={s.giftWrapPrice} /><T n="gstPercent" l="GST % included in prices" d={s.gstPercent} /><T n="codMax" l="COD limit (₹)" d={s.codMax} />
          <div className="space-y-2 sm:col-span-3"><C n="codEnabled" l="Enable cash on delivery" d={s.codEnabled} /><C n="artistPortal" l="Enable artist portal (/artist-portal)" d={s.artistPortal} /><C n="maintenance" l="Maintenance mode (storefront hidden from non-staff)" d={s.maintenance} /><p className="text-[12px] text-muted">GST rate is configurable; confirm the applicable rate for your product category with your tax adviser.</p></div></section>
        <button className="btn btn-green btn-lg">Publish changes</button></form>
      <section className="space-y-3 bg-white p-6 shadow-sm"><h2 className="font-serif text-2xl">Social gallery</h2>
        <ul className="divide-y divide-ink/10">{gal.map((g) => <li key={g.id} className="flex items-center justify-between py-2"><span>{g.caption || g.motif} · order {g.sortOrder}</span><form action={galleryAction}><input type="hidden" name="id" value={g.id} /><input type="hidden" name="op" value="delete" /><button className="text-vermilion underline">remove</button></form></li>)}</ul>
        <form action={galleryAction} className="grid gap-2 sm:grid-cols-4"><input name="imageUrl" placeholder="Image URL (optional)" className="box-field !py-1.5" /><select name="motif" className="box-field !py-1.5">{MOTIFS.map((m) => <option key={m}>{m}</option>)}</select><select name="palette" className="box-field !py-1.5">{PALETTE_NAMES.map((m) => <option key={m}>{m}</option>)}</select><input name="caption" placeholder="Caption" className="box-field !py-1.5" /><select name="productId" className="box-field !py-1.5 sm:col-span-2"><option value="">Linked artwork (optional)</option>{prods.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select><input name="sortOrder" type="number" defaultValue={50} className="box-field !py-1.5" /><button className="btn btn-green !py-1.5">Add tile</button></form></section>
      <section className="bg-white p-6 shadow-sm"><h2 className="font-serif text-2xl">Demonstration content</h2><p className="mt-1 text-[13px] text-muted">{demo[0].n} demonstration products are present. Removing them deletes demo products and placeholder artists (orders keep their immutable snapshots).</p>
        {me.role === "owner" || me.role === "admin" ? <form action={removeDemoContent} className="mt-3"><button className="btn btn-red !py-2" disabled={!demo[0].n}>Remove demonstration content</button></form> : <p className="text-[12px]">Admin role required.</p>}</section>
      <section className="grid gap-6 bg-white p-6 shadow-sm lg:grid-cols-2"><div><h2 className="font-serif text-2xl">Integrations</h2><ul className="mt-2 space-y-1 text-[13px]"><li>Razorpay: <b>{process.env.RAZORPAY_KEY_ID ? "configured" : "not configured"}</b> · webhook secret: <b>{process.env.RAZORPAY_WEBHOOK_SECRET ? "set" : "missing"}</b></li><li>Email: <b>{emailMode}</b></li><li>Cron secret: <b>{process.env.CRON_SECRET ? "set" : "missing (in-process job only)"}</b></li><li>Shiprocket/aggregator: manual AWB workflow active</li></ul><h3 className="mt-4 font-medium">Recent emails</h3><ul className="text-[12px] text-muted">{mails.map((m) => <li key={m.id}>{m.status} · {m.to} · {m.subject}</li>)}</ul></div>
        <div><h2 className="font-serif text-2xl">Audit log</h2><ul className="mt-2 max-h-72 overflow-auto text-[12px] text-muted">{logs.map((l) => <li key={l.id}>{l.createdAt.toLocaleString("en-IN")} · user {l.userId} · {l.action} {l.entity} {l.entityId}</li>)}</ul></div></section></div>
  );
}
