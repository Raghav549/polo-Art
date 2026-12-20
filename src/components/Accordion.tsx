"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";

export function Accordion({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="divide-y divide-ink/10 border-y border-ink/10">
      {items.map(([q, a], i) => (
        <div key={q}>
          <h3><button className="flex w-full items-center justify-between py-4 text-left font-serif text-xl" aria-expanded={open === i} aria-controls={`acc-${i}`} onClick={() => setOpen(open === i ? null : i)}>{q}<motion.span animate={{ rotate: open === i ? 45 : 0 }} className="text-2xl" aria-hidden>+</motion.span></button></h3>
          <AnimatePresence initial={false}>{open === i && <motion.div id={`acc-${i}`} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 0.8, 0.2, 1] }} className="overflow-hidden"><p className="pb-5 text-[14.5px] text-muted">{a}</p></motion.div>}</AnimatePresence>
        </div>
      ))}
    </div>
  );
}
