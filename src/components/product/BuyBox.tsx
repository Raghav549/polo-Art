"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Heart } from "../ProductCard";
import { useShop } from "../Providers";
import { Magnetic } from "../motion";
import type { ProductLite } from "@/lib/data";
import { inr } from "@/lib/format";

type Props = { p: ProductLite; kind: string; framingAvailable: boolean; shareUrl: string };

export function BuyBox({ p, kind, framingAvailable, shareUrl }: Props) {
  const { add, config, pushRecent, toast } = useShop();
  const router = useRouter();
  const [framing, setFraming] = useState("none");
  const [qty, setQty] = useState(1);
  const [pin, setPin] = useState("");
  const [est, setEst] = useState<{ ok: boolean; msg: string } | null>(null);
  const [sticky, setSticky] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const sold = p.stock < 1;
  const price = p.price + (framing === "none" ? 0 : config.framePrice);
  const max = kind === "original" ? 1 : Math.min(p.stock, 10);

  useEffect(() => { pushRecent(p.id); }, [p.id, pushRecent]);
  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setSticky(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el); return () => io.disconnect();
  }, []);

  async function check() {
    if (!/^[1-9][0-9]{5}$/.test(pin)) { setEst({ ok: false, msg: "Enter a valid 6-digit PIN code." }); return; }
    const r = await fetch(`/api/pincode?pin=${pin}&sub=${price * qty}`); const j = await r.json();
    setEst({ ok: r.ok, msg: r.ok ? `Delivers to ${j.label} in ${j.days} working days · Shipping ${j.shipping === 0 ? "free" : inr(j.shipping)} · Insured packaging included` : j.error });
  }
  const addNow = (open = true) => add(p, framing, qty, open);

  return (
    <div ref={box}>
      <p className="text-3xl">{inr(price)} {p.compareAt && p.compareAt > p.price && <s className="ml-2 text-base text-muted">{inr(p.compareAt)}</s>}</p>
      <p className="mt-1 text-[12px] text-muted">Inclusive of GST · shipping calculated by PIN code</p>
      <p className={`mt-3 inline-flex items-center gap-2 text-[13px] ${sold ? "text-vermilion" : "text-forest"}`}><span className={`h-2 w-2 rounded-full ${sold ? "bg-vermilion" : "bg-forest"}`} />{sold ? "Sold — this artwork has found its home" : kind === "original" ? "One of a kind · 1 available" : kind === "made_to_order" ? `Made to order · ${p.stock} slots open` : p.stock <= 5 ? `Only ${p.stock} left` : "In stock"}</p>
      {framingAvailable && !sold && kind !== "giftcard" && (
        <fieldset className="mt-6"><legend className="lbl">Framing</legend>
          <div className="flex flex-wrap gap-2" role="radiogroup">{[["none", "Unframed"], ["wood", "Handcrafted teak frame"], ["black", "Matte black frame"]].map(([v, l]) => <button type="button" key={v} role="radio" aria-checked={framing === v} onClick={() => setFraming(v)} className={`chip !px-4 !py-2 !text-[13px] ${framing === v ? "on" : ""}`}>{l}{v !== "none" && ` +${inr(config.framePrice)}`}</button>)}</div></fieldset>
      )}
      {!sold && max > 1 && (
        <div className="mt-5"><span className="lbl">Quantity</span><div className="inline-flex items-center rounded-full border border-ink/25"><button aria-label="Decrease" onClick={() => setQty(Math.max(1, qty - 1))} className="h-10 w-10">−</button><span className="w-8 text-center" aria-live="polite">{qty}</span><button aria-label="Increase" onClick={() => setQty(Math.min(max, qty + 1))} className="h-10 w-10">+</button></div></div>
      )}
      <div className="mt-7 flex flex-wrap items-center gap-3">
        <Magnetic><button disabled={sold} onClick={() => addNow()} className="btn btn-green btn-lg min-w-44">{sold ? "Sold" : "Add to bag"}</button></Magnetic>
        <button disabled={sold} onClick={() => { addNow(false); router.push("/checkout"); }} className="btn btn-red btn-lg">Buy now</button>
        <Heart id={p.id} className="!h-12 !w-12 border border-ink/20" />
      </div>
      <div className="mt-7 border-t border-ink/10 pt-5">
        <label className="lbl" htmlFor="pin">Delivery estimate</label>
        <div className="flex gap-2"><input id="pin" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="Enter PIN code" className="box-field !py-2.5" onKeyDown={(e) => e.key === "Enter" && check()} /><button onClick={check} className="btn btn-ghost">Check</button></div>
        <p role="status" className={`mt-2 min-h-5 text-[13px] ${est ? (est.ok ? "text-forest" : "text-vermilion") : ""}`}>{est?.msg}</p>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-[12.5px]">
        <span className="text-muted">Share</span>
        <button className="link-u" onClick={async () => { await navigator.clipboard?.writeText(shareUrl); toast("Link copied"); }}>Copy link</button>
        <a className="link-u" target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(`${p.title} — Polo Art ${shareUrl}`)}`}>WhatsApp</a>
        <a className="link-u" target="_blank" rel="noopener noreferrer" href={`https://pinterest.com/pin/create/button/?url=${encodeURIComponent(shareUrl)}&description=${encodeURIComponent(p.title)}`}>Pinterest</a>
      </div>
      <p className="mt-4 text-[12px] text-muted">Gifting? Add a gift message and gift wrapping ({inr(config.giftWrap)}) at checkout.</p>
      {sticky && !sold && (
        <motion.div initial={{ y: 80 }} animate={{ y: 0 }} className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-3 border-t border-ink/10 bg-ivory/97 px-4 py-3 shadow-[0_-8px_24px_rgba(0,0,0,.08)]">
          <div className="min-w-0"><p className="truncate font-serif text-lg leading-tight">{p.title}</p><p className="text-[13px]">{inr(price)}</p></div>
          <div className="flex gap-2"><button onClick={() => addNow()} className="btn btn-green !px-5">Add to bag</button><button onClick={() => { addNow(false); router.push("/checkout"); }} className="btn btn-red !px-5">Buy now</button></div>
        </motion.div>
      )}
    </div>
  );
}
