import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orderEvents, orderItems, orders } from "@/db/schema";
import { PageHeader } from "@/components/PageHeader";
import { ArtImage } from "@/components/ProductCard";
import { OrderRequest } from "@/components/account/AccountPanels";
import { RetryPayment } from "@/components/checkout/RetryPayment";
import { ClearCart } from "@/components/checkout/ClearCart";
import { getUser } from "@/lib/auth";
import { dateLabel, inr } from "@/lib/format";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };
const LABEL: Record<string, string> = { pending_payment: "Awaiting payment", confirmed: "Confirmed", paid: "Paid", processing: "Being prepared", shipped: "Shipped", delivered: "Delivered", cancelled: "Cancelled", expired: "Expired", refunded: "Refunded", needs_refund: "Refund pending", payment_failed: "Payment failed" };

import { loadOrder } from "@/lib/order-access";

export default async function OrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ email?: string; new?: string }> }) {
  const { number } = await params; const sp = await searchParams;
  const o = await loadOrder(number, sp.email);
  if (!o) notFound();
  const [items, events] = await Promise.all([db.select().from(orderItems).where(eq(orderItems.orderId, o.id)), db.select().from(orderEvents).where(eq(orderEvents.orderId, o.id)).orderBy(asc(orderEvents.createdAt))]);
  const q = sp.email ? `?email=${encodeURIComponent(sp.email)}` : "";
  const steps = ["confirmed", "processing", "shipped", "delivered"];
  const cur = o.status === "paid" ? 0 : steps.indexOf(o.status);
  return (
    <>
      {sp.new && <ClearCart />}
      <PageHeader eyebrow={sp.new ? "Thank you" : "Order"} title={sp.new && ["confirmed", "paid"].includes(o.status) ? "Your order is *confirmed.*" : `Order *${o.number}*`} intro={`${dateLabel(o.createdAt)} · ${LABEL[o.status] || o.status}${o.status === "pending_payment" ? " — your artworks are reserved while payment completes." : ""}`} crumbs={[["Home", "/"], ["Order"]]} motif="lotus" palette="mustard" />
      <div className="wrap grid gap-12 pb-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {cur >= 0 && <ol className="mb-10 grid grid-cols-4 gap-2 text-center text-[12px]" aria-label="Order progress">{steps.map((s, i) => <li key={s}><div className={`h-1.5 ${i <= cur ? "bg-forest" : "bg-ink/15"}`} /><span className={`mt-2 block ${i <= cur ? "text-ink" : "text-muted"}`}>{LABEL[s]}</span></li>)}</ol>}
          {o.status === "pending_payment" && <div className="mb-8 border border-gold bg-gold/10 p-4"><p className="font-medium">Payment not completed yet</p><p className="text-[13px] text-muted">Your artwork is held until {o.reservedUntil ? o.reservedUntil.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "the reservation expires"}.</p><RetryPayment number={o.number} email={o.email} /></div>}
          {o.status === "needs_refund" && <p className="mb-8 border border-vermilion/40 bg-vermilion/10 p-4 text-[14px]">Your payment arrived after the reservation expired and the artwork was sold to another collector. A full refund is being processed.</p>}
          <ul className="divide-y divide-ink/10 border-y border-ink/10">{items.map((it) => { const s = it.snapshot as { motif?: string; palette?: string; seed?: number; orientation?: string; imageUrl?: string | null; slug?: string }; return (
            <li key={it.id} className="flex gap-4 py-5"><div className="w-20 shrink-0 bg-cream p-1.5"><ArtImage p={{ motif: s.motif || "lotus", palette: s.palette || "vermilion", seed: s.seed || 1, orientation: s.orientation || "portrait", imageUrl: s.imageUrl || null, title: it.title }} /></div>
              <div className="flex-1"><p className="font-serif text-2xl leading-tight">{s.slug ? <Link href={`/artwork/${s.slug}`}>{it.title}</Link> : it.title}</p><p className="text-[12.5px] text-muted">{it.artistName} · {it.framing === "none" ? "Unframed" : `${it.framing} frame`} · Qty {it.qty}</p>{it.certificateCode && <p className="text-[12.5px]">Certificate <Link className="underline" href={`/certificate/${it.certificateCode}`}>{it.certificateCode}</Link></p>}</div><b>{inr((it.unitPrice + it.framingPrice) * it.qty)}</b></li>); })}</ul>
          <h2 className="mt-10 font-serif text-3xl">Tracking</h2>
          {o.trackingNumber ? <p className="mt-2 text-[14px]">{o.carrier} · <b>{o.trackingNumber}</b> {o.trackingUrl && <a className="underline" href={o.trackingUrl} target="_blank" rel="noopener noreferrer">Track shipment</a>}</p> : <p className="mt-2 text-[14px] text-muted">Tracking details will appear here and in your email once your artwork ships.</p>}
          <ol className="mt-5 space-y-3 border-l border-gold pl-5">{events.map((e) => <li key={e.id} className="relative text-[13.5px]"><span className="absolute -left-[1.65rem] top-1.5 h-2 w-2 rounded-full bg-gold" /><b>{LABEL[e.status] || e.status.replace(/_/g, " ")}</b> <span className="text-muted">· {dateLabel(e.createdAt)}</span>{e.note && <p className="text-muted">{e.note}</p>}</li>)}</ol>
        </div>
        <aside className="space-y-8 lg:col-span-5">
          <div className="bg-cream/70 p-6"><h2 className="font-serif text-3xl">Summary</h2>
            <dl className="mt-4 space-y-2 text-[14px]"><div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(o.subtotal)}</dd></div>{o.discount > 0 && <div className="flex justify-between text-forest"><dt>Discount {o.couponCode}</dt><dd>−{inr(o.discount)}</dd></div>}<div className="flex justify-between"><dt>Shipping &amp; wrapping</dt><dd>{o.shipping ? inr(o.shipping) : "Free"}</dd></div>{o.giftCardAmount > 0 && <div className="flex justify-between text-forest"><dt>Gift card</dt><dd>−{inr(o.giftCardAmount)}</dd></div>}<div className="flex justify-between border-t border-ink/15 pt-3 text-xl"><dt>Total</dt><dd>{inr(o.total)}</dd></div><p className="text-[12px] text-muted">Includes GST {inr(o.gstIncluded)} · {o.paymentMethod === "cod" ? "Cash on delivery" : o.paymentMethod === "giftcard" ? "Gift card" : "Online payment"} · {o.paymentStatus.replace("_", " ")}</p></dl>
            <div className="mt-5 flex flex-wrap gap-3"><Link href={`/order/${o.number}/invoice${q}`} className="btn btn-ghost !py-2">Invoice</Link></div></div>
          <div className="text-[14px]"><h2 className="font-serif text-2xl">Delivering to</h2><p className="mt-2 text-muted">{o.shippingAddress.name}<br />{o.shippingAddress.line1}{o.shippingAddress.line2 && `, ${o.shippingAddress.line2}`}<br />{o.shippingAddress.city}, {o.shippingAddress.state} {o.shippingAddress.pincode}<br />{o.phone} · {o.email}</p>{o.giftMessage && <p className="mt-3 italic">“{o.giftMessage}”</p>}</div>
          {["confirmed", "paid", "processing"].includes(o.status) && !o.cancelRequested && (await getUser())?.id === o.userId && <OrderRequest orderId={o.id} type="cancel" />}
          {o.cancelRequested && <p className="text-[13px] text-muted">Cancellation requested — we will confirm shortly.</p>}
          {o.status === "delivered" && !o.returnRequest && (await getUser())?.id === o.userId && <OrderRequest orderId={o.id} type="return" />}
          {o.returnRequest && <p className="text-[13px] text-muted">Return requested: {o.returnRequest}</p>}
          <p className="text-[12.5px] text-muted">Need help? <Link className="underline" href="/contact">Contact support</Link> with order number {o.number}.</p>
        </aside>
      </div>
    </>
  );
}
