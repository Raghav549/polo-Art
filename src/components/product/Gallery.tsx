"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Artwork } from "../Artwork";

type P = { title: string; motif: string; palette: string; seed: number; orientation: string; imageUrl: string | null; extra: string[] };

function Art({ p, className = "" }: { p: P; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return p.imageUrl ? <img src={p.imageUrl} alt={p.title} className={`block w-full ${className}`} /> : <Artwork wobble motif={p.motif} palette={p.palette} seed={p.seed} orientation={p.orientation} title={`${p.title} — Madhubani-style artwork`} className={className} />;
}

export function Gallery({ p }: { p: P }) {
  const [view, setView] = useState(0);
  const [full, setFull] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const closeRef = useRef<HTMLButtonElement>(null);
  const views = ["Artwork", "Texture detail", "Framed", "In a room", ...p.extra.map((_, i) => `Photo ${i + 1}`)];
  useEffect(() => {
    if (!full) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    window.addEventListener("keydown", k); document.body.style.overflow = "hidden"; closeRef.current?.focus();
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [full]);

  const stage = (large = false) => {
    if (view >= 4) { /* eslint-disable-next-line @next/next/no-img-element */ return <img src={p.extra[view - 4]} alt={`${p.title} photo ${view - 3}`} className="block w-full" />; }
    if (view === 1) return <div className="overflow-hidden"><div style={{ transform: "scale(2.4)", transformOrigin: "35% 40%" }}><Art p={p} /></div></div>;
    if (view === 2) return <div className="bg-[#3b2417] p-[4%] shadow-xl"><div className="bg-[#f3ead8] p-[7%]"><Art p={p} /></div></div>;
    if (view === 3) return (
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-cover bg-center" style={{ backgroundImage: "url(/images/room.jpg)" }}>
        <div className="absolute" style={{ left: "55%", top: "28%", width: p.orientation === "landscape" ? "30%" : "20%", transform: "translate(-50%,-50%)" }}><div className="bg-[#3b2417] p-[3%] shadow-[0_14px_20px_rgba(40,20,5,.4)]"><div className="bg-[#f3ead8] p-[5%]"><Art p={p} /></div></div></div>
        <span className="absolute bottom-2 right-3 text-[10px] text-ivory/90 [text-shadow:0_1px_3px_#000]">Illustrative scale</span>
      </div>
    );
    return (
      <div className={large ? "" : "cursor-zoom-in overflow-hidden"} onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }}>
        <div className={large ? "" : "transition-transform duration-300 ease-out hover:scale-[1.9]"} style={large ? undefined : { transformOrigin: origin }}><Art p={p} /></div>
      </div>
    );
  };

  return (
    <div>
      <div className="relative grid place-items-center p-6 sm:p-10" style={{ background: "linear-gradient(180deg,#F7F1E5,#F2E5C2)" }}>
        <div className={`w-full ${view === 3 || view >= 4 ? "max-w-none" : p.orientation === "landscape" ? "max-w-[34rem]" : "max-w-[28rem]"}`} style={{ filter: view === 3 ? undefined : "drop-shadow(0 22px 22px rgba(60,30,10,.3))" }}>
          <AnimatePresence mode="wait"><motion.div key={view} initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>{stage()}</motion.div></AnimatePresence>
        </div>
        <button onClick={() => setFull(true)} className="absolute right-3 top-3 rounded-full bg-ivory/90 px-3 py-1.5 text-[12px] shadow hover:bg-white" aria-label="Open fullscreen gallery">⤢ Fullscreen</button>
      </div>
      <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar" role="tablist" aria-label="Artwork views">
        {views.map((v, i) => <button key={v} role="tab" aria-selected={view === i} onClick={() => setView(i)} className={`shrink-0 rounded-full border px-4 py-1.5 text-[12px] ${view === i ? "border-forest bg-forest text-white" : "border-ink/20 hover:border-forest"}`}>{v}</button>)}
      </div>
      <p className="mt-2 text-[11.5px] text-muted">Hover to magnify · tap Fullscreen to zoom and pan. Colours may vary slightly by screen.</p>
      <AnimatePresence>
        {full && (
          <motion.div className="fixed inset-0 z-[110] bg-ink/95" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Fullscreen artwork">
            <div className="absolute right-4 top-4 z-10 flex gap-2"><button onClick={() => setZoom(!zoom)} className="rounded-full bg-ivory px-4 py-2 text-[13px]">{zoom ? "Fit to screen" : "Zoom in"}</button><button ref={closeRef} onClick={() => setFull(false)} className="rounded-full bg-ivory px-4 py-2 text-[13px]" aria-label="Close fullscreen">Close ×</button></div>
            <div className="h-full w-full overflow-auto p-8 pt-20" style={{ touchAction: "pan-x pan-y pinch-zoom" }}>
              <div className="mx-auto transition-[width] duration-500" style={{ width: zoom ? "min(240vw,2000px)" : "min(100%, 70svh)" }}>{view === 3 || view >= 4 || view === 2 ? stage(true) : <Art p={p} />}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
