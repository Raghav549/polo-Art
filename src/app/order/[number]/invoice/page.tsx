import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems } from "@/db/schema";
import { PrintButton } from "@/components/PrintButton";
import { Wordmark } from "@/components/Wordmark";
import { loadOrder } from "@/lib/order-access";
import { dateLabel, inr } from "@/lib/format";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Invoice", robots: { index: false } };

export default async function Invoice({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ email?: string; type?: string }> }) {
  const { number } = await params; const sp = await searchParams;
  const o = await loadOrder(number, sp.email);
  if (!o) notFound();
  const [items, s] = await Promise.all([db.select().from(orderItems).where(eq(orderItems.orderId, o.id)), getSettings()]);
  const packing = sp.type === "packing";
  const a = o.shippingAddress, b = o.billingAddress;
  return (
    <div className="min-h-svh bg-cream/40 py-10 print:bg-white print:py-0">
      <div className="mx-auto max-w-3xl bg-ivory p-8 shadow-sm sm:p-12 print:shadow-none">
        <div className="flex items-start justify-between border-b-2 border-burgundy pb-6"><div><Wordmark size="lg" /><p className="mt-3 text-[12px] text-muted">{s.address}<br />{s.contactEmail} · {s.contactPhone}{process.env.COMPANY_GSTIN && <><br />GSTIN: {process.env.COMPANY_GSTIN}</>}</p></div>
          <div className="text-right"><p className="font-serif text-3xl">{packing ? "Packing slip" : "Tax invoice"}</p><p className="text-[13px]">{o.number}</p><p className="text-[12px] text-muted">{dateLabel(o.createdAt)}</p></div></div>
        <div className="mt-6 grid gap-6 text-[13px] sm:grid-cols-2"><div><p className="lbl">Ship to</p>{a.name}<br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} {a.pincode}<br />{o.phone}</div>{!packing && <div><p className="lbl">Bill to</p>{b.name}<br />{b.line1}{b.line2 && `, ${b.line2}`}<br />{b.city}, {b.state} {b.pincode}<br />{o.email}</div>}</div>
        <table className="mt-8 w-full text-[13px]"><thead><tr className="border-b border-ink/30 text-left text-[11px] uppercase tracking-widest"><th className="py-2">Item</th><th>SKU</th><th className="text-right">Qty</th>{!packing && <th className="text-right">Amount</th>}</tr></thead>
          <tbody>{items.map((i) => <tr key={i.id} className="border-b border-ink/10 align-top"><td className="py-3"><b className="font-serif text-base font-normal">{i.title}</b><br /><span className="text-muted">{i.artistName} · {i.kind.replace("_", " ")} · {i.framing === "none" ? "unframed" : `${i.framing} frame`}</span>{i.certificateCode && <><br /><span className="text-muted">Certificate: {i.certificateCode}</span></>}{packing && <><br /><b>⚠ Fragile — handle with care, keep dry</b></>}</td><td>{i.sku}</td><td className="text-right">{i.qty}</td>{!packing && <td className="text-right">{inr((i.unitPrice + i.framingPrice) * i.qty)}</td>}</tr>)}</tbody></table>
        {!packing && <dl className="ml-auto mt-6 w-64 space-y-1.5 text-[13px]"><div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(o.subtotal)}</dd></div>{o.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{inr(o.discount)}</dd></div>}<div className="flex justify-between"><dt>Shipping / wrapping</dt><dd>{inr(o.shipping)}</dd></div>{o.giftCardAmount > 0 && <div className="flex justify-between"><dt>Gift card</dt><dd>−{inr(o.giftCardAmount)}</dd></div>}<div className="flex justify-between border-t border-ink/30 pt-2 text-lg"><dt>Total</dt><dd>{inr(o.total)}</dd></div><p className="text-[11.5px] text-muted">Total includes GST of {inr(o.gstIncluded)}. Payment: {o.paymentMethod === "cod" ? "Cash on delivery" : "Online"} ({o.paymentStatus.replace("_", " ")}).</p></dl>}
        <p className="mt-10 text-center font-serif text-xl italic text-burgundy">Thank you for collecting living art.</p>
        <div className="no-print mt-6 text-center"><PrintButton /></div>
      </div>
    </div>
  );
}
