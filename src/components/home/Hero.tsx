"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Artwork } from "../Artwork";
import { Magnetic, Parallax, reduced } from "../motion";
import type { HeroSlide } from "@/lib/settings";

const TONE: Record<string, string> = {
  vermilion: "none",
  burgundy: "brightness(.62) saturate(1.1)",
  indigo: "hue-rotate(208deg) saturate(.9) brightness(.8)",
  forest: "hue-rotate(128deg) saturate(.85) brightness(.75)",
};
const TINT: Record<string, string> = { vermilion: "rgba(104,27,32,.25)", burgundy: "rgba(40,6,10,.35)", indigo: "rgba(14,26,44,.3)", forest: "rgba(5,30,24,.3)" };

export function Hero({ slides }: { slides: HeroSlide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const hover = useRef(false);
  const n = slides.length;

  useEffect(() => {
    if (paused || n < 2 || reduced()) return;
    const t = setInterval(() => { if (!hover.current && !document.hidden) setI((x) => (x + 1) % n); }, 7500);
    return () => clearInterval(t);
  }, [paused, n]);

  return (
    <section className="dark-surface relative z-10 text-ivory" aria-roledescription="carousel" aria-label="Featured stories" onMouseEnter={() => (hover.current = true)} onMouseLeave={() => (hover.current = false)}>
      <div className="relative grid">
        <div className="absolute inset-0 overflow-hidden bg-burgundy" aria-hidden="true">
          {slides.map((s, k) => (
            <div key={k} className="absolute inset-0 transition-opacity duration-[1400ms]" style={{ opacity: k === i ? 1 : 0 }}>
              <motion.div className="absolute -inset-[6%] bg-cover bg-center" style={{ backgroundImage: "url(/images/hero-silk.jpg)", filter: TONE[s.tone] }} animate={{ scale: [1.04, 1.12, 1.04], x: ["0%", "-2.5%", "0%"], y: ["0%", "1.2%", "0%"] }} transition={{ duration: 28, repeat: Infinity, ease: "easeInOut" }} />
              <div className="absolute inset-0" style={{ background: `linear-gradient(95deg, ${TINT[s.tone]} 0%, transparent 55%, rgba(0,0,0,.25) 100%)` }} />
            </div>
          ))}
          <motion.div className="absolute inset-0" style={{ background: "radial-gradient(60% 50% at 70% 20%, rgba(255,214,160,.28), transparent 70%)" }} animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }} />
        </div>

        {slides.map((s, k) => {
          const active = k === i;
          return (
            <div key={k} aria-hidden={!active} role="group" aria-roledescription="slide" aria-label={`${k + 1} of ${n}`} className={`relative [grid-area:1/1] transition-opacity duration-[1200ms] ${active ? "z-10 opacity-100" : "pointer-events-none z-0 opacity-0"}`}>
              <div className="wrap relative grid min-h-[max(100svh,780px)] grid-cols-12 items-center pb-60 pt-36 lg:pb-32">
                <motion.div initial="hide" animate={active ? "show" : "hide"} variants={{ show: { transition: { staggerChildren: 0.11, delayChildren: 0.25 } }, hide: {} }} className="relative z-20 col-span-12 lg:col-span-7">
                  <motion.p variants={{ hide: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }} className="eyebrow plain text-[#e7c46f]"><span className="mr-3 inline-block h-px w-8 bg-current align-middle" />{s.eyebrow}</motion.p>
                  <h1 className="h-display h-xl mt-5 uppercase" style={{ fontSize: "clamp(2.6rem,6.2vw,6.3rem)" }}>
                    {[s.headlineA, <em key="e" >{s.headlineEm}</em>, s.headlineB].map((t, x) => (
                      <motion.span key={x} className="block overflow-hidden pb-[.06em]" variants={{ hide: {}, show: {} }}>
                        <motion.span className="block" variants={{ hide: { y: "105%" }, show: { y: 0 } }} transition={{ duration: 1, ease: [0.22, 0.8, 0.2, 1] }}>{t}</motion.span>
                      </motion.span>
                    ))}
                  </h1>
                  <motion.p variants={{ hide: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }} className="mt-6 max-w-[27rem] text-[14.5px] leading-relaxed text-ivory/85">{s.body}</motion.p>
                  <motion.div variants={{ hide: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }} className="mt-8 flex flex-wrap items-center gap-6">
                    <Magnetic><Link href={s.ctaHref} tabIndex={active ? 0 : -1} className="btn btn-green !bg-forest px-6 text-[13px] ring-1 ring-white/10">{s.ctaLabel} <span aria-hidden>→</span></Link></Magnetic>
                    <Link href="/our-story" tabIndex={active ? 0 : -1} className="link-u text-[13px]">Discover Our Story</Link>
                  </motion.div>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: 60, rotate: 3 }} animate={active ? { opacity: 1, y: 0, rotate: 0 } : { opacity: 0, y: 40, rotate: 3 }} transition={{ duration: 1.4, ease: [0.22, 0.8, 0.2, 1], delay: active ? 0.35 : 0 }}
                  className="relative z-30 col-span-12 mt-14 lg:absolute lg:right-[5vw] lg:top-[19%] lg:col-span-5 lg:mt-0 lg:w-[min(36vw,490px)]">
                  <div className="relative mx-auto w-[min(78vw,380px)] lg:w-full">
                    <Parallax speed={46} className="pointer-events-none absolute -right-[16%] -top-[34%] z-0 w-[78%] rotate-[14deg]"><div className="sway"><Artwork motif="peacock" palette={s.palette === "indigo" ? "vermilion" : s.palette} bare wobble={false} /></div></Parallax>
                    <div style={{ filter: "drop-shadow(0 34px 34px rgba(25,4,4,.55)) drop-shadow(0 8px 10px rgba(25,4,4,.35))" }} className="relative z-10">
                      <div className="relative">
                        <div className="absolute inset-0 -rotate-[3.5deg] scale-[1.03] bg-[#efe2c8]" style={{ clipPath: "url(#m-scallop)" }} />
                        <div className="relative" style={{ clipPath: "url(#m-scallop)" }}>
                          <div className="p-[3.2%]"><div className="overflow-hidden" style={{ clipPath: "url(#m-step)" }}><Artwork wobble motif={s.motif} palette={s.palette} seed={7 + k} title={`Demonstration Madhubani-style artwork — ${s.motif}`} /></div></div>
                          <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(115deg,rgba(255,255,255,.22),transparent 35%,transparent 70%,rgba(0,0,0,.12))" }} />
                        </div>
                      </div>
                    </div>
                    <Parallax speed={26} className="pointer-events-none absolute -bottom-[22%] -left-[26%] z-20 w-[52%] -rotate-[10deg]"><div className="drift"><Artwork motif="lotus" palette="vermilion" bare wobble={false} /></div></Parallax>
                    <Parallax speed={-18} className="pointer-events-none absolute -bottom-[26%] right-[-10%] z-20 w-[34%] rotate-[18deg]"><Artwork motif="fish" palette="forest" bare wobble={false} /></Parallax>
                  </div>
                </motion.div>
              </div>
            </div>
          );
        })}

        <div className="wrap absolute inset-x-0 bottom-32 z-30 flex items-center gap-4 text-[12px] lg:bottom-28">
          <button onClick={() => setI((x) => (x - 1 + n) % n)} aria-label="Previous slide" className="grid h-9 w-9 place-items-center rounded-full border border-ivory/50 hover:bg-ivory/15">←</button>
          <div className="flex gap-2" role="tablist" aria-label="Choose slide">{slides.map((_, k) => <button key={k} role="tab" aria-selected={k === i} aria-label={`Slide ${k + 1}`} onClick={() => setI(k)} className={`h-[3px] rounded-full transition-all duration-500 ${k === i ? "w-10 bg-ivory" : "w-5 bg-ivory/45"}`} />)}</div>
          <button onClick={() => setI((x) => (x + 1) % n)} aria-label="Next slide" className="grid h-9 w-9 place-items-center rounded-full border border-ivory/50 hover:bg-ivory/15">→</button>
          <button onClick={() => setPaused((p) => !p)} aria-pressed={paused} aria-label={paused ? "Play slideshow" : "Pause slideshow"} className="ml-2 rounded-full border border-ivory/50 px-3 py-1.5 hover:bg-ivory/15">{paused ? "▶ Play" : "❚❚ Pause"}</button>
        </div>

        <svg className="absolute inset-x-0 -bottom-px z-20 h-[7.5rem] w-full lg:h-36" viewBox="0 0 1440 150" preserveAspectRatio="none" aria-hidden="true">
          <path fill="#F7F1E5" d="M0 92 C 140 40 260 40 420 84 S 700 150 900 108 S 1240 30 1440 78 L1440 150 L0 150Z" />
          <path fill="none" stroke="#C49336" strokeOpacity=".55" strokeWidth="1.2" d="M0 86 C 140 34 260 34 420 78 S 700 144 900 102 S 1240 24 1440 72" />
        </svg>
      </div>
    </section>
  );
}
