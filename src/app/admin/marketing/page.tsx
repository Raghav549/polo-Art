import { desc } from "drizzle-orm";
import { db } from "@/db";
import { coupons, giftCards, newsletter } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { dateLabel, inr } from "@/lib/format";
import { broadcast, createCoupon, issueGiftCard, toggleCoupon } from "../actions";

export default async function Marketing() {
  await requireAdmin("orders");
  const [cps, gcs, subs] = await Promise.all([db.select().from(coupons).orderBy(desc(coupons.id)), db.select().from(giftCards).orderBy(desc(giftCards.id)).limit(30), db.select().from(newsletter).orderBy(desc(newsletter.createdAt)).limit(200)]);
  return (
    <div className="space-y-10"><h1 className="font-serif text-4xl">Marketing</h1>
      <section className="bg-white p-5 shadow-sm"><h2 className="font-serif text-2xl">Coupons</h2>
        <form action={createCoupon} className="mt-3 grid gap-2 sm:grid-cols-6"><input name="code" required placeholder="CODE" className="box-field uppercase" /><select name="type" className="box-field"><option value="percent">% off</option><option value="fixed">₹ off</option></select><input name="value" type="number" required placeholder="Value" className="box-field" /><input name="min" type="number" placeholder="Min subtotal" className="box-field" /><input name="maxUses" type="number" placeholder="Max uses" className="box-field" /><input name="expires" type="date" className="box-field" /><button className="btn btn-green !py-2 sm:col-span-6 sm:w-fit">Create coupon</button></form>
        <table className="mt-4 w-full text-left"><tbody>{cps.map((c) => <tr key={c.id} className="border-b border-ink/5"><td className="py-2 font-medium">{c.code}</td><td>{c.type === "percent" ? `${c.value}%` : inr(c.value)} off</td><td>min {inr(c.minSubtotal)}</td><td>{c.used}/{c.maxUses ?? "∞"} used</td><td>{c.expiresAt ? dateLabel(c.expiresAt) : "no expiry"}</td><td><form action={toggleCoupon}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="active" value={String(c.active)} /><button className="underline">{c.active ? "Disable" : "Enable"}</button></form></td></tr>)}</tbody></table></section>
      <section className="bg-white p-5 shadow-sm"><h2 className="font-serif text-2xl">Gift cards</h2><form action={issueGiftCard} className="mt-3 flex flex-wrap gap-2"><input name="amount" type="number" min={100} required placeholder="Amount ₹" className="box-field max-w-40" /><input name="email" type="email" placeholder="Recipient email (optional)" className="box-field max-w-xs" /><button className="btn btn-green !py-2">Issue gift card</button></form>
        <table className="mt-4 w-full text-left"><tbody>{gcs.map((g) => <tr key={g.id} className="border-b border-ink/5"><td className="py-2 font-mono">{g.code}</td><td>{inr(g.balance)} / {inr(g.initial)}</td><td>{g.purchaserEmail || "—"}</td><td>{dateLabel(g.createdAt)}</td></tr>)}</tbody></table></section>
      <section className="bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><h2 className="font-serif text-2xl">Newsletter ({subs.filter((s) => s.status === "subscribed").length} subscribed)</h2><a className="btn btn-ghost !py-2" href="/admin/export?type=subscribers">Export CSV</a></div>
        <form action={broadcast} className="mt-3 space-y-2"><input name="subject" required placeholder="Subject" className="box-field" /><textarea name="body" required rows={5} placeholder="Letter body — a one-click unsubscribe link is appended automatically" className="box-field" /><button className="btn btn-green !py-2">Send to confirmed subscribers</button></form>
        <ul className="mt-4 max-h-60 divide-y divide-ink/5 overflow-auto text-[13px]">{subs.map((s) => <li key={s.id} className="flex justify-between py-1.5"><span>{s.email}</span><span className="text-muted">{s.status} · {dateLabel(s.createdAt)}</span></li>)}</ul></section></div>
  );
}
