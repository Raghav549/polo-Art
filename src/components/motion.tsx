"use client";
import { createElement, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let registered = false;
export function useGsap() {
  if (!registered && typeof window !== "undefined") { gsap.registerPlugin(ScrollTrigger); registered = true; }
  return { gsap, ScrollTrigger };
}
export const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useIn<T extends HTMLElement>(threshold = 0.15) {
  const ref = useRef<T>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced() || !("IntersectionObserver" in window)) { setOn(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold, rootMargin: "0px 0px -6% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, on] as const;
}

export function Reveal({ children, delay = 0, className = "", mask = false, as = "div", style }: { children: ReactNode; delay?: number; className?: string; mask?: boolean; as?: "div" | "section" | "li" | "p" | "span"; style?: CSSProperties }) {
  const [ref, on] = useIn<HTMLElement>();
  return createElement(as, { ref, className: `${mask ? "mask-in" : "reveal"} ${on ? "in" : ""} ${className}`, style: { "--d": `${delay}ms`, ...style } as CSSProperties }, children);
}

/** Heading with staggered word reveal. Use *word* for italic emphasis. Use \n for forced line breaks. */
export function H({ text, as = "h2", className = "", delay = 0 }: { text: string; as?: "h1" | "h2" | "h3" | "p"; className?: string; delay?: number }) {
  const [ref, on] = useIn<HTMLElement>(0.2);
  let i = 0;
  const lines = text.split("\n").map((line, li) => (
    <span key={li} className="block">
      {line.split(/(\*[^*]+\*)/).filter(Boolean).flatMap((seg, si) => {
        const em = seg.startsWith("*");
        return seg.replace(/\*/g, "").split(" ").filter(Boolean).map((w, wi) => (
          <span key={`${si}-${wi}`}>
            <span className="word"><span style={{ "--i": i++ } as CSSProperties}>{em ? <em>{w}</em> : w}</span></span>{" "}
          </span>
        ));
      })}
    </span>
  ));
  return createElement(as, { ref, className: `h-display ${on ? "in" : ""} ${className}`, style: { "--d": `${delay}ms` } as CSSProperties, "aria-label": text.replace(/\*/g, "").replace(/\n/g, " ") }, <span aria-hidden="true">{lines}</span>);
}

export function CountUp({ to, suffix = "", decimals = 0, className = "" }: { to: number; suffix?: string; decimals?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { gsap, ScrollTrigger } = useGsap();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fmt = (v: number) => new Intl.NumberFormat("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(v) + suffix;
    if (reduced()) { el.textContent = fmt(to); return; }
    const o = { v: 0 };
    const tw = gsap.to(o, { v: to, duration: 2, ease: "power2.out", onUpdate: () => { el.textContent = fmt(o.v); }, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
    return () => { tw.scrollTrigger?.kill(); tw.kill(); void ScrollTrigger; };
  }, [to, suffix, decimals, gsap, ScrollTrigger]);
  return <span ref={ref} className={className}>{new Intl.NumberFormat("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(to)}{suffix}</span>;
}

export function Magnetic({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const move = (e: MouseEvent) => { const r = el.getBoundingClientRect(); el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.22}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`; };
    const leave = () => { el.style.transform = ""; };
    el.addEventListener("mousemove", move); el.addEventListener("mouseleave", leave);
    return () => { el.removeEventListener("mousemove", move); el.removeEventListener("mouseleave", leave); };
  }, []);
  return <span ref={ref} className={`inline-block transition-transform duration-300 ease-out ${className}`}>{children}</span>;
}

/** Controlled scroll parallax for any element: data-depth is read from the `speed` prop (px travelled over the viewport). */
export function Parallax({ children, speed = 60, className = "", style }: { children: ReactNode; speed?: number; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const { gsap, ScrollTrigger } = useGsap();
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    const tw = gsap.fromTo(el, { y: speed }, { y: -speed, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.6 } });
    return () => { tw.scrollTrigger?.kill(); tw.kill(); void ScrollTrigger; };
  }, [speed, gsap, ScrollTrigger]);
  return <div ref={ref} className={className} style={style}>{children}</div>;
}

/** Horizontal rail: native momentum scroll + mouse drag with inertia + keyboard arrows + buttons. */
export function HScroll({ children, label, className = "", step = 0.8, controls = true }: { children: ReactNode; label: string; className?: string; step?: number; controls?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const upd = () => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
    upd();
    el.addEventListener("scroll", upd, { passive: true });
    let down = false, sx = 0, sl = 0, last = 0, vel = 0, raf = 0, moved = false;
    const pd = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; down = true; moved = false; sx = e.clientX; sl = el.scrollLeft; last = e.clientX; vel = 0; cancelAnimationFrame(raf); };
    const pm = (e: PointerEvent) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) { moved = true; el.style.scrollSnapType = "none"; el.style.cursor = "grabbing"; } if (moved) { el.scrollLeft = sl - dx; vel = e.clientX - last; last = e.clientX; } };
    const pu = () => {
      if (!down) return; down = false; el.style.cursor = "";
      const glide = () => { if (Math.abs(vel) < 0.5) { el.style.scrollSnapType = ""; return; } el.scrollLeft -= vel; vel *= 0.94; raf = requestAnimationFrame(glide); };
      if (moved) glide();
    };
    const click = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };
    el.addEventListener("pointerdown", pd); window.addEventListener("pointermove", pm); window.addEventListener("pointerup", pu); el.addEventListener("click", click, true);
    return () => { el.removeEventListener("scroll", upd); el.removeEventListener("pointerdown", pd); window.removeEventListener("pointermove", pm); window.removeEventListener("pointerup", pu); el.removeEventListener("click", click, true); cancelAnimationFrame(raf); };
  }, []);
  const go = (d: number) => ref.current?.scrollBy({ left: d * (ref.current.clientWidth * step), behavior: reduced() ? "auto" : "smooth" });
  return (
    <div className="relative">
      <div ref={ref} role="region" aria-label={label} tabIndex={0} onKeyDown={(e) => { if (e.key === "ArrowRight") { e.preventDefault(); go(1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); } }}
        className={`no-scrollbar flex cursor-grab select-none snap-x snap-mandatory overflow-x-auto scroll-smooth [&_a]:select-none [&_img]:pointer-events-none ${className}`} style={{ WebkitOverflowScrolling: "touch" }}>
        {children}
      </div>
      {controls && (
        <div className="mt-6 flex justify-center gap-3">
          <button type="button" onClick={() => go(-1)} disabled={edge.start} aria-label={`Scroll ${label} left`} className="grid h-10 w-10 place-items-center rounded-full bg-forest text-white transition hover:bg-[#0c3a30] disabled:opacity-35">←</button>
          <button type="button" onClick={() => go(1)} disabled={edge.end} aria-label={`Scroll ${label} right`} className="grid h-10 w-10 place-items-center rounded-full bg-forest text-white transition hover:bg-[#0c3a30] disabled:opacity-35">→</button>
        </div>
      )}
    </div>
  );
}
