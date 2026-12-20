"use client";
import Link from "next/link";
import { motion } from "motion/react";
import type { ProductLite } from "@/lib/data";
import { dimsLabel, inr } from "@/lib/format";
import { Artwork } from "./Artwork";
import { useShop } from "./Providers";

type ArtLike = { motif: string; palette: string; seed: number; orientation: string; imageUrl: string | null; title: string };
export function ArtImage({ p, className = "" }: { p: ArtLike; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (p.imageUrl) return <img src={p.imageUrl} alt={p.title} loading="lazy" className={`block h-auto w-full ${className}`} />;
  return <Artwork motif={p.motif} palette={p.palette} seed={p.seed} orientation={p.orientation} title={`${p.title} — Madhubani-style artwork`} className={className} />;
}

export function Heart({ id, className = "" }: { id: number; className?: string }) {
  const { wish, toggleWish } = useShop();
  const on = wish.includes(id);
  return (
    <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleWish(id); }} aria-pressed={on} aria-label={on ? "Remove from wishlist" : "Add to wishlist"}
      className={`grid h-9 w-9 place-items-center rounded-full bg-ivory/85 text-ink shadow-sm transition hover:bg-white ${className}`}>
      <motion.svg key={String(on)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14 }} width="17" height="17" viewBox="0 0 24 24" fill={on ? "#A52A24" : "none"} stroke={on ? "#A52A24" : "currentColor"} strokeWidth="1.6"><path d="M12 20.5s-7.5-4.6-9-9.2C1.9 8 4 5 7.2 5c1.9 0 3.5 1 4.8 2.8C13.300 6 14.900 5 16.800 5 20 5 22.100 8 21 11.300c-1.500 4.600-9 9.200-9 9.200Z" /></motion.svg>
    </button>
  );
}

export function ProductCard({ p, className = "", ratio = "aspect-[4/5]" }: { p: ProductLite; className?: string; ratio?: string }) {
  const { openQuick } = useShop();
  const sold = p.stock < 1;
  return (
    <article className={`group relative ${className}`}>
      <Link href={`/artwork/${p.slug}`} className="block" draggable={false}>
        <div className={`relative grid ${ratio} place-items-center overflow-hidden`} style={{ background: "linear-gradient(180deg,#F7F1E5 0%,#F2E5C2 100%)" }}>
          <div className="w-[80%] transition-transform duration-[900ms] ease-out group-hover:-rotate-[.7deg] group-hover:scale-[1.06]" style={{ filter: "drop-shadow(0 14px 16px rgba(60,30,10,.28))" }}>
            <ArtImage p={p} />
          </div>
          {(sold || p.editionSize || p.isDemo) && (
            <div className="absolute left-3 top-3 flex flex-col gap-1">
              {sold && <span className="badge bg-ink text-ivory">Sold</span>}
              {p.editionSize && <span className="badge">Edition of {p.editionSize}</span>}
              {p.isDemo && <span className="badge" title="Demonstration artwork for preview">Demo</span>}
            </div>
          )}
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-3">
          <h3 className="font-serif text-[1.25rem] leading-tight">{p.title}</h3>
          <span className="shrink-0 text-[13px] font-medium">{inr(p.price)}</span>
        </div>
        <p className="mt-0.5 text-[12px] text-muted">{p.artist || "Polo Art"} · {p.widthIn}×{p.heightIn} in</p>
      </Link>
      <Heart id={p.id} className="absolute right-3 top-3" />
      <button type="button" onClick={() => openQuick(p.slug)} aria-label={`Quick view ${p.title}`} className="hover-only absolute inset-x-6 top-[calc(80%-3rem)] translate-y-3 rounded-full bg-ink/90 py-2 text-[12px] text-ivory opacity-0 transition duration-300 focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100">Quick view</button>
      <span className="sr-only">{dimsLabel(p.widthIn, p.heightIn)}</span>
    </article>
  );
}
