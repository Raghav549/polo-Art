"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { ProductLite } from "@/lib/data";
import { dimsLabel, inr, KIND_LABEL } from "@/lib/format";
import { ArtImage, Heart } from "./ProductCard";
import { useShop } from "./Providers";

type Detail = { lite: ProductLite; description: string; material: string; kind: string };

export function QuickView() {
  const { quick, openQuick, add } = useShop();
  const [d, setD] = useState<Detail | null>(null);
  const [framing, setFraming] = useState("none");
  const closeRef = useRef<HTMLButtonElement>(null);
  const { config } = useShop();

  useEffect(() => {
    setD(null); setFraming("none");
    if (!quick) return;
    let live = true;
    fetch(`/api/products/${quick}`).then((r) => r.json()).then((j) => { if (live) setD(j); }).catch(() => {});
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") openQuick(null); };
    window.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    setTimeout(() => closeRef.current?.focus(), 50);
    return () => { live = false; window.removeEventListener("keydown", key); document.body.style.overflow = ""; };
  }, [quick, openQuick]);

  return (
    <AnimatePresence>
      {quick && (
        <motion.div className="fixed inset-0 z-[100] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <button aria-label="Close quick view" className="absolute inset-0 bg-ink/60" onClick={() => openQuick(null)} tabIndex={-1} />
          <motion.div role="dialog" aria-modal="true" aria-label="Quick view" initial={{ y: 30, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 28 }}
            className="relative grid max-h-[92svh] w-full max-w-4xl overflow-auto bg-ivory md:grid-cols-2">
            <button ref={closeRef} onClick={() => openQuick(null)} className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-ivory/90 text-lg" aria-label="Close">×</button>
            {!d ? <div className="col-span-2 grid h-80 place-items-center text-muted">Loading artwork…</div> : (
              <>
                <div className="grid place-items-center p-8" style={{ background: "linear-gradient(180deg,#F7F1E5,#F2E5C2)" }}>
                  <div className="w-[86%]" style={{ filter: "drop-shadow(0 14px 16px rgba(60,30,10,.28))" }}><ArtImage p={d.lite} /></div>
                </div>
                <div className="flex flex-col justify-center p-7 md:p-10">
                  <span className="eyebrow plain">{KIND_LABEL[d.kind] || d.kind}</span>
                  <h2 className="h-display h-md mt-2">{d.lite.title}</h2>
                  <p className="mt-1 text-[13px] text-muted">by {d.lite.artist || "Polo Art"} · {dimsLabel(d.lite.widthIn, d.lite.heightIn)}</p>
                  <p className="mt-4 line-clamp-4 text-[14px] text-muted">{d.description}</p>
                  <p className="mt-4 text-2xl">{inr(d.lite.price + (framing === "none" ? 0 : config.framePrice))}</p>
                  <p className="mt-1 text-[12px] text-forest">{d.lite.stock < 1 ? "Sold" : d.kind === "original" ? "One of a kind — 1 available" : `${d.lite.stock} available`}</p>
                  {d.lite.stock > 0 && d.kind !== "giftcard" && (
                    <div className="mt-4 flex flex-wrap gap-2" role="radiogroup" aria-label="Framing">
                      {[["none", "Unframed"], ["wood", "Teak frame"], ["black", "Black frame"]].map(([v, l]) => (
                        <button key={v} role="radio" aria-checked={framing === v} onClick={() => setFraming(v)} className={`chip ${framing === v ? "on" : ""}`}>{l}{v !== "none" && ` +${inr(config.framePrice)}`}</button>
                      ))}
                    </div>
                  )}
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button className="btn btn-green" disabled={d.lite.stock < 1} onClick={() => { add(d.lite, framing); openQuick(null); }}>{d.lite.stock < 1 ? "Sold" : "Add to bag"}</button>
                    <Link href={`/artwork/${d.lite.slug}`} onClick={() => openQuick(null)} className="link-u text-[13px]">Full details →</Link>
                    <Heart id={d.lite.id} className="border border-ink/15" />
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
