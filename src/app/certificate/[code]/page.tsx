import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { artists, orderItems, orders, products } from "@/db/schema";
import { Artwork } from "@/components/Artwork";
import { PrintButton } from "@/components/PrintButton";
import { Wordmark } from "@/components/Wordmark";
import { dateLabel, dimsLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Certificate of Authenticity", robots: { index: false } };

export default async function Certificate({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const [row] = await db.select({ i: orderItems, p: products, a: artists, o: orders }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).leftJoin(products, eq(products.id, orderItems.productId)).leftJoin(artists, eq(artists.id, products.artistId)).where(eq(orderItems.certificateCode, code.toUpperCase())).limit(1);
  if (!row) notFound();
  const { i, p, a, o } = row;
  return (
    <div className="min-h-svh bg-cream/40 px-4 py-14 print:bg-white print:p-0">
      <div className="mx-auto max-w-2xl border-[6px] border-double border-burgundy bg-ivory p-10 text-center">
        <Wordmark size="lg" /><p className="eyebrow mt-6">Certificate of authenticity</p>
        {p && <div className="mx-auto mt-6 w-48"><Artwork motif={p.motif} palette={p.palette} seed={p.seed} orientation={p.orientation} title={i.title} /></div>}
        <h1 className="h-display h-md mt-6">{i.title}</h1>
        <p className="mt-2 text-[14px] text-muted">An original handmade Madhubani painting{a ? ` by ${a.name}` : ""}{p ? ` · ${dimsLabel(p.widthIn, p.heightIn)}` : ""}</p>
        <p className="text-[14px] text-muted">{p?.material}</p>
        <p className="mt-6 text-[13px]">Issued {dateLabel(o.paidAt || o.createdAt)} for order {o.number.slice(0, 9)}…</p>
        <p className="mt-2 font-mono text-xl tracking-widest text-burgundy">{i.certificateCode}</p>
        <p className="mt-6 inline-block rounded-full bg-forest px-4 py-1.5 text-[12px] text-white">✓ Verified on Polo Art</p>
        {p?.isDemo && <p className="mt-4 text-[12px] text-vermilion">Note: this is a demonstration artwork used for site preview.</p>}
        <div className="no-print mt-8"><PrintButton /></div>
      </div>
    </div>
  );
}
