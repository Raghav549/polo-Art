"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Wordmark } from "./Wordmark";

/** Optional first-visit intro: the wordmark is revealed by an ink stroke. Shown once, skippable, never blocks content for long. */
export function Intro() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (localStorage.getItem("polo.intro") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setShow(true);
    localStorage.setItem("polo.intro", "1");
    const t = setTimeout(() => setShow(false), 2600);
    return () => clearTimeout(t);
  }, []);
  return (
    <AnimatePresence>
      {show && (
        <motion.div role="dialog" aria-label="Welcome to Polo Art" className="dark-surface fixed inset-0 z-[300] grid place-items-center bg-burgundy" exit={{ clipPath: "inset(0 0 100% 0)" }} transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }} initial={{ clipPath: "inset(0 0 0 0)" }}>
          <div className="relative">
            <motion.div initial={{ clipPath: "inset(0 100% 0 0)" }} animate={{ clipPath: "inset(0 0% 0 0)" }} transition={{ duration: 1.5, ease: [0.65, 0, 0.35, 1], delay: 0.2 }}><Wordmark tone="light" size="xl" /></motion.div>
            <svg className="absolute -bottom-6 left-0 w-full" viewBox="0 0 400 20" fill="none" aria-hidden="true"><path className="ink-path" d="M2 12 C60 0 100 22 160 10 S280 0 340 12 S390 14 398 8" stroke="#C49336" strokeWidth="1.5" strokeLinecap="round" /></svg>
          </div>
          <button onClick={() => setShow(false)} className="absolute bottom-8 right-8 text-[12px] uppercase tracking-[.2em] text-ivory/70 hover:text-ivory">Skip</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
