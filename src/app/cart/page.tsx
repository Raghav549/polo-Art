"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArtImage } from "@/components/ProductCard";
import { useShop } from "@/components/Providers";
import { H } from "@/components/motion";
import { inr } from "@/lib/format";

type Q = { subtotal: number; discount: number; couponMsg: string; couponOk: boolean; shipping: number; wrap: number; giftCardAmount: number; giftMsg: string; giftOk: boolean; total: number; gstIncluded: number; gstPercent: number; issues: string[]; freeThreshold: number };

export default function CartPage() {
  const { items, remove, setQty, setFraming, toggleSaved, linePrice, config } = useShop();
  const live = items.filter((i) => !i.saved), saved = items.filter((i) => i.saved);
  const [coupon, setCoupon] = useState(""); const [gift, setGift] = useState(""); const [pin, setPin] = useState(""); const [wrap, setWrap] = useState(false);
  const [q, setQ] = useState<Q | null>(null);
  const key = JSON.stringify(live.map((i) => [i.id, i.qty, i.framing]));
  useEffect(() => { const c = sessionStorage.getItem("polo.coupon"), g = sessionStorage.getItem("polo.gift"); if (c) setCoupon(c); if (g) setGift(g); }, []);
  useEffect(() => {
    if (!live.length) { setQ(null); return; }
    const t = setTimeout(async () => {
      const r = await fetch("/api/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: live.map((i) => ({ productId: i.id, qty: i.qty, framing: i.framing })), coupon: coupon || undefined, giftCode: gift || undefined, pincode: pin.length === 6 ? pin : undefined, giftWrap: wrap }) });
      if (r.ok) { const j = await r.json(); setQ(j); sessionStorage.setItem("polo.coupon", j.couponOk ? coupon : ""); sessionStorage.setItem("polo.gift", j.giftOk ? gift : ""); }
    }, 350);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, coupon, gift, pin, wrap]);

  return (
    <div className="page-top wrap pb-10">
      <H as="h1" text="Your *bag*" className="h-xl" />
      {!live.length && !saved.length ? (
        <div className="py-24 text-center"><p className="font-serif text-4xl">Your bag is empty</p><p className="mt-2 text-muted">A painting is waiting for your wall.</p><Link href="/shop" className="btn btn-green mt-6">Explore the gallery</Link></div>
      ) : (
        <div className="mt-10 grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            {q?.issues.map((m) => <p key={m} className="mb-3 bg-vermilion/10 p-3 text-[13px] text-vermilion" role="alert">{m}</p>)}
            <AnimatePresence initial={false}>
              {live.map((i) => (
                <motion.div layout exit={{ opacity: 0, height: 0 }} key={`${i.id}-${i.framing}`} className="flex gap-5 border-b border-ink/10 py-6">
                  <Link href={`/artwork/${i.slug}`} className="w-28 shrink-0 bg-cream p-2 sm:w-36"><ArtImage p={i} /></Link>
                  <div className="flex-1">
                    <div className="flex justify-between gap-4"><div><Link href={`/artwork/${i.slug}`} className="font-serif text-2xl leading-tight">{i.title}</Link><p className="text-[12.5px] text-muted">{i.artist}</p></div><b>{inr(linePrice(i))}</b></div>
                    <div className="mt-3 flex flex-wrap items-center gap-4 text-[13px]">
                      <label>Framing <select className="ml-1 border-b border-ink/30 bg-transparent py-0.5" value={i.framing} onChange={(e) => setFraming(i.id, i.framing, e.target.value)}><option value="none">Unframed</option><option value="wood">Teak frame +{inr(config.framePrice)}</option><option value="black">Black frame +{inr(config.framePrice)}</option></select></label>
                      {i.kind === "original" ? <span className="text-muted">One of a kind</span> : <div className="flex items-center rounded-full border border-ink/25"><button aria-label="Decrease" className="h-8 w-8" onClick={() => setQty(i.id, i.framing, i.qty - 1)}>−</button><span className="w-6 text-center">{i.qty}</span><button aria-label="Increase" className="h-8 w-8" onClick={() => setQty(i.id, i.framing, i.qty + 1)}>+</button></div>}
                    </div>
                    <div className="mt-3 flex gap-5 text-[12.5px]"><button className="underline" onClick={() => toggleSaved(i.id, i.framing)}>Save for later</button><button className="underline" onClick={() => remove(i.id, i.framing)}>Remove</button></div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {saved.length > 0 && <div className="mt-12"><h2 className="font-serif text-3xl">Saved for later</h2>{saved.map((i) => <div key={`${i.id}-${i.framing}`} className="flex items-center gap-4 border-b border-ink/10 py-4"><div className="w-16 bg-cream p-1"><ArtImage p={i} /></div><div className="flex-1"><p className="font-serif text-xl">{i.title}</p><p className="text-[12px] text-muted">{inr(i.price)}</p></div><button className="btn btn-ghost !py-1.5" onClick={() => toggleSaved(i.id, i.framing)}>Move to bag</button><button className="text-[12px] underline" onClick={() => remove(i.id, i.framing)}>Remove</button></div>)}</div>}
          </div>
          <aside className="lg:col-span-5"><div className="bg-cream/70 p-6 lg:sticky lg:top-28">
            <h2 className="font-serif text-3xl">Summary</h2>
            <div className="mt-5 space-y-4">
              <div><label className="lbl" htmlFor="cp">Coupon code</label><input id="cp" className="box-field uppercase" value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="e.g. WELCOME10" />{q?.couponMsg && coupon && <p className={`mt-1 text-[12px] ${q.couponOk ? "text-forest" : "text-vermilion"}`}>{q.couponMsg}</p>}</div>
              <div><label className="lbl" htmlFor="gc">Gift card</label><input id="gc" className="box-field uppercase" value={gift} onChange={(e) => setGift(e.target.value)} />{q?.giftMsg && gift && <p className={`mt-1 text-[12px] ${q.giftOk ? "text-forest" : "text-vermilion"}`}>{q.giftMsg}</p>}</div>
              <div><label className="lbl" htmlFor="pin">Delivery PIN code</label><input id="pin" className="box-field" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="Estimate shipping" /></div>
              <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" className="accent-[#124F42]" checked={wrap} onChange={(e) => setWrap(e.target.checked)} />Gift wrapping (+{inr(config.giftWrap)})</label>
            </div>
            <dl className="mt-6 space-y-2 border-t border-ink/15 pt-5 text-[14px]">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(q?.subtotal ?? 0)}</dd></div>
              {!!q?.discount && <div className="flex justify-between text-forest"><dt>Discount</dt><dd>−{inr(q.discount)}</dd></div>}
              <div className="flex justify-between"><dt>Shipping</dt><dd>{q ? (q.shipping ? inr(q.shipping) : "Free") : "—"}</dd></div>
              {!!q?.wrap && <div className="flex justify-between"><dt>Gift wrapping</dt><dd>{inr(q.wrap)}</dd></div>}
              {!!q?.giftCardAmount && <div className="flex justify-between text-forest"><dt>Gift card</dt><dd>−{inr(q.giftCardAmount)}</dd></div>}
              <div className="flex justify-between border-t border-ink/15 pt-3 text-xl font-medium"><dt>Total</dt><dd>{inr(q?.total ?? 0)}</dd></div>
              <p className="text-[11.5px] text-muted">Includes {q?.gstPercent ?? 5}% GST of {inr(q?.gstIncluded ?? 0)}. Free shipping above {inr(q?.freeThreshold ?? config.freeShipping)}.</p>
            </dl>
            <Link href="/checkout" aria-disabled={!live.length || !!q?.issues.length} className={`btn btn-green btn-lg mt-6 w-full ${!live.length || q?.issues.length ? "pointer-events-none opacity-50" : ""}`}>Proceed to checkout</Link>
            <p className="mt-3 text-center text-[12px] text-muted">Guest checkout available — no account required.</p>
          </div></aside>
        </div>
      )}
    </div>
  );
}
