import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { addresses, commissions, messages, notifications, orders, users } from "@/db/schema";
import { PageHeader } from "@/components/PageHeader";
import { AddressManager, DangerZone, ProfileForm, SignOut } from "@/components/account/AccountPanels";
import { requireUser, ADMIN_ROLES } from "@/lib/auth";
import { dateLabel, inr } from "@/lib/format";

export const metadata: Metadata = { title: "My account", robots: { index: false } };
const TABS = [["orders", "Orders"], ["commissions", "Commissions"], ["addresses", "Addresses"], ["notifications", "Notifications"], ["support", "Support"], ["profile", "Profile & privacy"]];

export default async function Account({ searchParams }: { searchParams: Promise<{ tab?: string; verified?: string }> }) {
  const me = await requireUser();
  const { tab = "orders", verified } = await searchParams;
  const [u] = await db.select().from(users).where(eq(users.id, me.id));
  const [ords, addrs, notes, comms, msgs] = await Promise.all([
    db.select().from(orders).where(eq(orders.userId, me.id)).orderBy(desc(orders.createdAt)),
    db.select().from(addresses).where(eq(addresses.userId, me.id)),
    db.select().from(notifications).where(eq(notifications.userId, me.id)).orderBy(desc(notifications.createdAt)).limit(30),
    db.select().from(commissions).where(eq(commissions.userId, me.id)).orderBy(desc(commissions.createdAt)),
    db.select().from(messages).where(eq(messages.userId, me.id)).orderBy(desc(messages.createdAt)),
  ]);
  return (
    <>
      <PageHeader eyebrow="My account" title={`Namaste, *${me.name.split(" ")[0] || "friend"}.*`} intro={me.email} crumbs={[["Home", "/"], ["Account"]]} motif="lotus" palette="mustard" />
      <div className="wrap pb-10">
        {verified && <p className="mb-6 bg-forest/10 p-3 text-forest">Your email has been verified. Thank you!</p>}
        {!u.emailVerified && <p className="mb-6 bg-gold/15 p-3 text-[13px]">Please verify your email — we sent a link when you registered.</p>}
        <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-ink/10 pb-3">
          {TABS.map(([k, l]) => <Link key={k} href={`/account?tab=${k}`} className={`link-u text-[14px] ${tab === k ? "on" : ""}`}>{l}</Link>)}
          <Link href="/wishlist" className="link-u text-[14px]">Wishlist</Link>
          {ADMIN_ROLES.includes(me.role) && <Link href="/admin" className="btn btn-green !py-1.5">Admin dashboard</Link>}
          <span className="ml-auto"><SignOut /></span>
        </div>
        {tab === "orders" && (ords.length ? <ul className="divide-y divide-ink/10 border-y border-ink/10">{ords.map((o) => <li key={o.id} className="flex flex-wrap items-center justify-between gap-4 py-5"><div><Link className="font-serif text-2xl underline-offset-4 hover:underline" href={`/order/${o.number}`}>{o.number}</Link><p className="text-[12px] text-muted">{dateLabel(o.createdAt)} · {o.paymentMethod === "cod" ? "Cash on delivery" : "Online payment"}</p></div><span className="badge">{o.status.replace(/_/g, " ")}</span><b>{inr(o.total)}</b><Link href={`/order/${o.number}/invoice`} className="link-u text-[13px]">Invoice</Link></li>)}</ul> : <p className="py-10 text-muted">No orders yet. <Link className="underline" href="/shop">Explore the gallery</Link>.</p>)}
        {tab === "commissions" && (comms.length ? <ul className="divide-y divide-ink/10 border-y border-ink/10">{comms.map((c) => <li key={c.id} className="py-5"><Link href={`/account/commissions/${c.ref}`} className="font-serif text-2xl hover:underline">{c.ref} — {c.theme}</Link><p className="text-[13px] text-muted">{c.widthIn}×{c.heightIn} in · {c.technique} · <span className="badge">{c.status.replace(/_/g, " ")}</span> {c.quoteInr ? `· Quote ${inr(c.quoteInr)}` : ""}</p></li>)}</ul> : <p className="py-10 text-muted">No commissions. <Link className="underline" href="/custom-art">Commission a painting</Link>.</p>)}
        {tab === "addresses" && <AddressManager list={addrs} />}
        {tab === "notifications" && (notes.length ? <ul className="divide-y divide-ink/10 border-y border-ink/10">{notes.map((n) => <li key={n.id} className="py-4"><p className="font-medium">{n.title}</p><p className="text-[13px] text-muted">{n.body} · {dateLabel(n.createdAt)}</p>{n.href && <Link href={n.href} className="link-u text-[12px]">Open</Link>}</li>)}</ul> : <p className="py-10 text-muted">You’re all caught up.</p>)}
        {tab === "support" && <div><Link href="/contact" className="btn btn-green mb-6">New support request</Link>{msgs.length ? <ul className="divide-y divide-ink/10 border-y border-ink/10">{msgs.map((m) => <li key={m.id} className="py-4"><p className="font-medium">{m.subject || "Message"} <span className="badge ml-2">{m.status}</span></p><p className="text-[13px] text-muted">{m.body}</p>{m.reply && <p className="mt-2 border-l-2 border-gold bg-cream/60 p-3 text-[13px]"><b>Polo Art:</b> {m.reply}</p>}</li>)}</ul> : <p className="text-muted">No conversations yet.</p>}</div>}
        {tab === "profile" && <><ProfileForm u={{ name: u.name, phone: u.phone || "", marketing: u.marketingConsent, tracking: u.trackingConsent, prefs: u.notifyPrefs }} /><DangerZone /></>}
      </div>
    </>
  );
}
