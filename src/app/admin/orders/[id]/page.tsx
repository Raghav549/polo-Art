import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orderEvents, orderItems, orders, paymentEvents } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { dateLabel, inr } from "@/lib/format";
import { orderAction } from "../../actions";

const Btn = ({ id, op, label, danger, confirmMsg }: { id: number; op: string; label: string; danger?: boolean; confirmMsg?: string }) => (
  <form action={orderAction}><input type="hidden" name="id" value={id} /><input type="hidden" name="op" value={op} /><button className={`btn !py-2 ${danger ? "btn-red" : "btn-ghost"}`} title={confirmMsg}>{label}</button></form>
);

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("orders");
  const id = Number((await params).id);
  const [o] = await db.select().from(orders).where(eq(orders.id, id));
  if (!o) notFound();
  const [items, events, pays] = await Promise.all([db.select().from(orderItems).where(eq(orderItems.orderId, id)), db.select().from(orderEvents).where(eq(orderEvents.orderId, id)).orderBy(asc(orderEvents.createdAt)), db.select().from(paymentEvents).where(eq(paymentEvents.orderId, id))]);
  const a = o.shippingAddress;
  const volKg = items.reduce((t, i) => { const s = i.snapshot as { widthIn?: number; heightIn?: number }; return t + (((s.widthIn || 12) * 2.54 * (s.heightIn || 16) * 2.54 * 6) / 5000) * i.qty; }, 0);
  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><Link href="/admin/orders" className="text-[12px] underline">← Orders</Link><h1 className="font-serif text-4xl">{o.number}</h1><p className="text-muted">{dateLabel(o.createdAt)} · <span className="badge">{o.status.replace(/_/g, " ")}</span> · {o.paymentMethod} / {o.paymentStatus}</p></div>
        <div className="flex flex-wrap gap-2"><Link className="btn btn-ghost !py-2" href={`/order/${o.number}/invoice`}>Invoice</Link><Link className="btn btn-ghost !py-2" href={`/order/${o.number}/invoice?type=packing`}>Packing slip</Link></div></div>
      {(o.cancelRequested || o.returnRequest) && <div className="border border-gold bg-gold/15 p-4"><b>Customer request:</b> {o.cancelRequested ? "Cancellation requested. " : ""}{o.returnRequest && `Return: ${o.returnRequest}`}<div className="mt-3 flex gap-2">{o.cancelRequested && <Btn id={id} op="approve-cancel" label="Approve cancellation" danger />}</div></div>}
      <div className="grid gap-6 xl:grid-cols-3">
        <section className="space-y-4 bg-white p-5 shadow-sm xl:col-span-2"><h2 className="font-serif text-2xl">Items</h2>
          <table className="w-full text-left"><tbody>{items.map((i) => <tr key={i.id} className="border-b border-ink/5"><td className="py-2">{i.title}<br /><span className="text-[12px] text-muted">{i.sku} · {i.kind} · {i.framing} · {i.certificateCode ? `cert ${i.certificateCode}` : ""}</span></td><td>×{i.qty}</td><td className="text-right">{inr((i.unitPrice + i.framingPrice) * i.qty)}</td></tr>)}</tbody></table>
          <dl className="ml-auto w-64 space-y-1"><div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(o.subtotal)}</dd></div><div className="flex justify-between"><dt>Discount</dt><dd>−{inr(o.discount)}</dd></div><div className="flex justify-between"><dt>Shipping</dt><dd>{inr(o.shipping)}</dd></div><div className="flex justify-between"><dt>Gift card</dt><dd>−{inr(o.giftCardAmount)}</dd></div><div className="flex justify-between border-t pt-1 text-lg font-medium"><dt>Total</dt><dd>{inr(o.total)}</dd></div></dl>
          <p className="text-[12px] text-muted">GST included {inr(o.gstIncluded)} · Volumetric weight ≈ {volKg.toFixed(1)} kg · Razorpay order {o.razorpayOrderId || "—"} · payment {o.razorpayPaymentId || "—"}</p></section>
        <section className="space-y-2 bg-white p-5 text-[14px] shadow-sm"><h2 className="font-serif text-2xl">Customer</h2><p>{a.name}<br />{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} {a.pincode}<br />{o.phone}<br />{o.email}</p>{o.giftMessage && <p className="italic">Gift message: “{o.giftMessage}”</p>}{o.giftWrap && <p>🎁 Gift wrap requested</p>}{o.customerNote && <p>Note: {o.customerNote}</p>}</section>
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <section className="space-y-4 bg-white p-5 shadow-sm"><h2 className="font-serif text-2xl">Update status</h2>
          <form action={orderAction} className="space-y-2"><input type="hidden" name="id" value={id} /><input type="hidden" name="op" value="status" /><select name="status" defaultValue={o.status} className="box-field">{["confirmed", "paid", "processing", "shipped", "delivered", "cancelled"].map((s) => <option key={s}>{s}</option>)}</select><input name="note" placeholder="Note to customer (optional)" className="box-field" /><button className="btn btn-green !py-2">Update</button></form>
          <div className="flex flex-wrap gap-2 border-t pt-4">{o.paymentMethod === "cod" && o.paymentStatus !== "paid" && <Btn id={id} op="mark-paid" label="Record COD payment" />}{["paid", "confirmed", "processing", "shipped", "delivered", "needs_refund"].includes(o.status) && <Btn id={id} op="refund" label="Refund & restock" danger confirmMsg="Refunds via Razorpay when configured" />}</div></section>
        <section className="bg-white p-5 shadow-sm"><h2 className="font-serif text-2xl">Shipment</h2>
          <form action={orderAction} className="mt-2 space-y-2"><input type="hidden" name="id" value={id} /><input type="hidden" name="op" value="ship" /><input name="carrier" required defaultValue={o.carrier || ""} placeholder="Carrier (e.g. Delhivery, India Post)" className="box-field" /><input name="tracking" required defaultValue={o.trackingNumber || ""} placeholder="Tracking / AWB number" className="box-field" /><input name="url" defaultValue={o.trackingUrl || ""} placeholder="Tracking URL (optional)" className="box-field" /><button className="btn btn-green !py-2">Mark shipped &amp; notify</button></form>
          <p className="mt-3 text-[12px] text-muted">Manual shipping workflow. To use Shiprocket or another aggregator, create the shipment in its dashboard and paste the AWB here.</p></section>
        <section className="bg-white p-5 shadow-sm"><h2 className="font-serif text-2xl">Internal note</h2><form action={orderAction} className="mt-2 space-y-2"><input type="hidden" name="id" value={id} /><input type="hidden" name="op" value="note" /><textarea name="note" defaultValue={o.adminNote || ""} className="box-field" rows={4} /><button className="btn btn-ghost !py-2">Save note</button></form></section>
      </div>
      <section className="bg-white p-5 shadow-sm"><h2 className="font-serif text-2xl">History</h2><ol className="mt-3 space-y-2 text-[13.5px]">{events.map((e) => <li key={e.id}><b>{e.status.replace(/_/g, " ")}</b> <span className="text-muted">{e.createdAt.toLocaleString("en-IN")} — {e.note}</span></li>)}</ol>{pays.length > 0 && <><h3 className="mt-5 font-medium">Payment events</h3><ul className="text-[12px] text-muted">{pays.map((p) => <li key={p.id}>{p.type} · {p.eventId}</li>)}</ul></>}</section>
    </div>
  );
}
