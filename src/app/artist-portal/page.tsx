import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { artists, commissions, orderItems, orders, products } from "@/db/schema";
import { getUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { inr, slugify } from "@/lib/format";
import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { Wordmark } from "@/components/Wordmark";

export const metadata: Metadata = { title: "Artist portal", robots: { index: false } };

async function submitWork(f: FormData) {
  "use server";
  const u = await getUser();
  const s = await getSettings();
  if (!u || !s.artistPortal) return;
  const [a] = await db.select().from(artists).where(eq(artists.userId, u.id));
  if (!a) return;
  const title = String(f.get("title") || "").trim().slice(0, 120);
  if (!title) return;
  const w = Number(f.get("widthIn")) || 12, h = Number(f.get("heightIn")) || 16;
  await db.insert(products).values({ slug: `${slugify(title)}-${randomBytes(2).toString("hex")}`, sku: `PA-AR-${randomBytes(3).toString("hex").toUpperCase()}`, title, artistId: a.id, description: String(f.get("description") || "").slice(0, 2000), kind: "original", style: a.specialty || "Bharni", priceInr: Math.max(0, Math.round(Number(f.get("price")) || 0)), stock: 1, widthIn: w, heightIn: h, orientation: w === h ? "square" : w > h ? "landscape" : "portrait", imageUrl: String(f.get("imageUrl") || "") || null, status: "draft" });
  revalidatePath("/artist-portal");
}

export default async function ArtistPortal() {
  const u = await getUser();
  const s = await getSettings();
  if (!u) redirect("/account/login?next=/artist-portal");
  if (!s.artistPortal) return <div className="grid min-h-svh place-items-center p-8 text-center"><div><Wordmark size="lg" /><p className="mt-6 text-muted">The artist portal is currently closed.</p><Link href="/" className="btn btn-green mt-4">Back to the gallery</Link></div></div>;
  const [a] = await db.select().from(artists).where(eq(artists.userId, u.id));
  if (!a) return <div className="grid min-h-svh place-items-center p-8 text-center"><div><Wordmark size="lg" /><p className="mt-6 max-w-sm text-muted">Your account is not linked to an artist profile yet. The Polo Art team approves artists manually — please contact us.</p><Link href="/contact" className="btn btn-green mt-4">Contact the studio</Link></div></div>;
  const mine = await db.select().from(products).where(eq(products.artistId, a.id)).orderBy(desc(products.createdAt));
  const ids = mine.map((m) => m.id);
  const [earn] = ids.length ? await db.select({ t: sql<number>`coalesce(sum((${orderItems.unitPrice})*${orderItems.qty}),0)::int`, n: sql<number>`coalesce(sum(${orderItems.qty}),0)::int` }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).where(sql`${orderItems.productId} in ${ids} and ${orders.status} in ('paid','confirmed','processing','shipped','delivered')`) : [{ t: 0, n: 0 }];
  const comm = await db.select().from(commissions).where(inArray(commissions.status, ["requested", "quoted", "accepted", "in_progress"])).limit(10);
  return (
    <div className="min-h-svh bg-ivory"><header className="border-b border-ink/10 py-5"><div className="wrap flex items-center justify-between"><Wordmark size="md" /><Link href="/account" className="text-[13px] underline">Account</Link></div></header>
      <div className="wrap max-w-4xl space-y-10 py-10"><h1 className="h-display h-lg">Welcome, <em>{a.name}</em></h1>
        <div className="grid gap-4 sm:grid-cols-3"><div className="bg-cream/60 p-5"><p className="lbl">Works sold</p><p className="font-serif text-4xl">{earn.n}</p></div><div className="bg-cream/60 p-5"><p className="lbl">Gross sales (before payout terms)</p><p className="font-serif text-4xl">{inr(earn.t)}</p></div><div className="bg-cream/60 p-5"><p className="lbl">Open commission requests</p><p className="font-serif text-4xl">{comm.length}</p></div></div>
        <p className="text-[12.5px] text-muted">Payout records and terms are managed by the Polo Art team and shared outside the portal.</p>
        <section><h2 className="font-serif text-3xl">Submit an artwork for review</h2><form action={submitWork} className="mt-4 grid gap-3 sm:grid-cols-2"><input name="title" required placeholder="Title" className="box-field sm:col-span-2" /><input name="price" type="number" required placeholder="Price (₹)" className="box-field" /><input name="imageUrl" placeholder="Image URL (uploaded via /api/upload)" className="box-field" /><input name="widthIn" type="number" step="0.5" placeholder="Width (in)" className="box-field" /><input name="heightIn" type="number" step="0.5" placeholder="Height (in)" className="box-field" /><textarea name="description" placeholder="Description, materials and story" className="box-field sm:col-span-2" rows={3} /><button className="btn btn-green sm:w-fit">Submit for approval</button></form></section>
        <section><h2 className="font-serif text-3xl">Your works</h2><ul className="mt-3 divide-y divide-ink/10">{mine.map((m) => <li key={m.id} className="flex justify-between py-3"><span>{m.title}</span><span className="text-muted">{inr(m.priceInr)} · stock {m.stock} · <span className="badge">{m.status === "draft" ? "awaiting approval" : m.status}</span></span></li>)}{!mine.length && <li className="py-3 text-muted">No works yet.</li>}</ul></section></div></div>
  );
}
