"use client";
import Link from "next/link";
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { inr } from "@/lib/format";
import { ArtImage } from "./ProductCard";
import { useShop } from "./Providers";

export function CartDrawer() {
  const { cartOpen, setCartOpen, items, subtotal, remove, setQty, linePrice, config, count } = useShop();
  const live = items.filter((i) => !i.saved);
  useEffect(() => {
    if (!cartOpen) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setCartOpen(false); };
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [cartOpen, setCartOpen]);
  const left = Math.max(0, config.freeShipping - subtotal);
  return (
    <AnimatePresence>
      {cartOpen && (
        <motion.div className="fixed inset-0 z-[100]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <button aria-label="Close bag" className="absolute inset-0 bg-ink/50" onClick={() => setCartOpen(false)} tabIndex={-1} />
          <motion.aside role="dialog" aria-modal="true" aria-label="Shopping bag" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 280, damping: 32 }}
            className="absolute right-0 top-0 flex h-full w-full max-w-[26rem] flex-col bg-ivory shadow-2xl">
            <div className="flex items-center justify-between border-b border-ink/10 px-6 py-5">
              <h2 className="font-serif text-2xl">Your bag <span className="text-base text-muted">({count})</span></h2>
              <button onClick={() => setCartOpen(false)} aria-label="Close bag" className="grid h-9 w-9 place-items-center rounded-full hover:bg-cream">×</button>
            </div>
            {live.length > 0 && (
              <div className="border-b border-ink/10 px-6 py-3 text-[12px]">
                {left > 0 ? <>Add <b>{inr(left)}</b> for complimentary shipping</> : <span className="text-forest">Complimentary shipping unlocked</span>}
                <div className="mt-2 h-[3px] bg-ink/10"><div className="h-full bg-gold transition-all duration-500" style={{ width: `${Math.min(100, (subtotal / config.freeShipping) * 100)}%` }} /></div>
              </div>
            )}
            <div className="flex-1 overflow-y-auto px-6">
              {live.length === 0 ? (
                <div className="grid h-full place-items-center text-center"><div><p className="font-serif text-2xl">Your bag is empty</p><p className="mt-1 text-[13px] text-muted">A painting is waiting for your wall.</p><Link href="/shop" onClick={() => setCartOpen(false)} className="btn btn-green mt-5">Explore artworks</Link></div></div>
              ) : live.map((i) => (
                <motion.div layout key={`${i.id}-${i.framing}`} className="flex gap-4 border-b border-ink/10 py-5">
                  <div className="w-20 shrink-0 bg-cream p-1.5"><ArtImage p={i} /></div>
                  <div className="min-w-0 flex-1">
                    <Link href={`/artwork/${i.slug}`} onClick={() => setCartOpen(false)} className="font-serif text-lg leading-tight">{i.title}</Link>
                    <p className="text-[12px] text-muted">{i.artist} · {i.framing === "none" ? "Unframed" : i.framing === "wood" ? "Teak frame" : "Black frame"}</p>
                    <div className="mt-2 flex items-center justify-between">
                      {i.kind === "original" ? <span className="text-[12px] text-muted">One of a kind</span> : (
                        <div className="flex items-center rounded-full border border-ink/20 text-sm">
                          <button aria-label="Decrease quantity" onClick={() => setQty(i.id, i.framing, i.qty - 1)} className="h-8 w-8">−</button><span className="w-6 text-center" aria-live="polite">{i.qty}</span><button aria-label="Increase quantity" onClick={() => setQty(i.id, i.framing, i.qty + 1)} className="h-8 w-8">+</button>
                        </div>
                      )}
                      <span className="text-[14px] font-medium">{inr(linePrice(i))}</span>
                    </div>
                    <button onClick={() => remove(i.id, i.framing)} className="mt-1 text-[12px] text-muted underline">Remove</button>
                  </div>
                </motion.div>
              ))}
            </div>
            {live.length > 0 && (
              <div className="border-t border-ink/10 p-6">
                <div className="flex justify-between text-[15px]"><span>Subtotal</span><b>{inr(subtotal)}</b></div>
                <p className="mb-4 mt-1 text-[12px] text-muted">GST included. Shipping and coupons calculated at checkout.</p>
                <Link href="/checkout" onClick={() => setCartOpen(false)} className="btn btn-green btn-lg w-full">Checkout</Link>
                <Link href="/cart" onClick={() => setCartOpen(false)} className="mt-3 block text-center text-[13px] underline">View full bag</Link>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
