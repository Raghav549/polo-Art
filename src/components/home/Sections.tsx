"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Artwork } from "../Artwork";
import { ArtImage, Heart, ProductCard } from "../ProductCard";
import { useShop } from "../Providers";
import { CountUp, H, HScroll, Magnetic, Parallax, Reveal } from "../motion";
import type { ProductLite } from "@/lib/data";
import { dimsLabel, inr } from "@/lib/format";

export type Stat = { value: number; suffix?: string; label: string };

export function Stats({ stats, note }: { stats: Stat[]; note: string }) {
  const pos = ["lg:left-[10%] lg:top-[8.5rem]", "lg:left-[19%] lg:top-[22rem]", "lg:right-[13%] lg:top-[2.5rem]", "lg:right-[19%] lg:top-[16rem]"];
  return (
    <section className="relative overflow-hidden bg-ivory pt-24 lg:pt-32" aria-label="Polo Art in numbers">
      <div className="wrap relative min-h-[980px] sm:min-h-[1000px] lg:min-h-[900px]">
        <div className="absolute left-1/2 top-4 z-0 h-[22rem] w-[min(60vw,18rem)] -translate-x-1/2 bg-[#E9D9B1]" style={{ clipPath: "url(#m-arch)" }} aria-hidden="true" />
        <div className="relative z-20 grid grid-cols-2 gap-x-6 gap-y-10 lg:block">
          {stats.slice(0, 4).map((s, i) => (
            <Reveal key={s.label} delay={i * 120} className={`lg:absolute ${pos[i]} ${i % 2 ? "text-right lg:text-left" : ""}`}>
              <p className="font-serif text-[clamp(3rem,6.5vw,6rem)] leading-none"><CountUp to={s.value} suffix={s.suffix} /></p>
              <p className="mt-2 max-w-[11rem] text-[12px] text-muted">{s.label}</p>
            </Reveal>
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 top-[24rem] z-0 sm:top-[22rem]" aria-hidden="true">
          <svg viewBox="0 0 1440 600" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <defs><linearGradient id="clay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d79a68" /><stop offset=".5" stopColor="#b8683f" /><stop offset="1" stopColor="#7e3d22" /></linearGradient></defs>
            <path fill="url(#clay)" d="M0 150 C 180 60 300 90 440 140 S 700 40 900 60 S 1250 30 1440 120 L1440 600 L0 600Z" />
            <path fill="#9a512d" opacity=".55" d="M0 330 C 260 230 420 300 620 290 S 1000 200 1440 300 L1440 600 L0 600Z" />
          </svg>
          <div className="absolute inset-0 bg-cover opacity-40 mix-blend-multiply" style={{ backgroundImage: "url(/images/paper-detail.jpg)" }} />
          <div className="absolute inset-0" style={{ background: "radial-gradient(40% 30% at 50% 36%, rgba(255,225,170,.35), transparent 70%)" }} />
        </div>
        <Parallax speed={26} className="relative z-10 mx-auto mt-[8rem] w-[min(74vw,380px)] sm:mt-[5.5rem] lg:mt-[4rem]">
          <Reveal mask>
            <div className="-rotate-[3deg]" style={{ filter: "drop-shadow(0 40px 30px rgba(50,18,6,.55))" }}>
              <div className="bg-[#3b2417] p-[11px]"><div className="bg-[#efe4cc] p-[7%]"><Artwork wobble motif="lotus" palette="mustard" seed={12} title="Demonstration Madhubani-style lotus artwork in a wooden frame" /></div></div>
            </div>
          </Reveal>
          <div className="absolute -bottom-10 left-[8%] right-[8%] -z-10 h-8 rounded-full bg-black/45 blur-xl" aria-hidden="true" />
        </Parallax>
        <p className="relative z-20 mx-auto mt-14 max-w-md px-2 pb-14 text-center text-[12.5px] text-ivory/90 [text-shadow:0_1px_8px_rgba(60,20,5,.6)]">{note}</p>
      </div>
    </section>
  );
}

type Mini = { name: string; slug: string; specialty: string; motif: string; palette: string };
export function Heritage({ title, artists }: { title: string; artists: Mini[] }) {
  return (
    <section className="relative overflow-hidden py-24 lg:py-36" aria-labelledby="heritage-h">
      <div className="pointer-events-none absolute -left-10 top-16 hidden w-[min(26vw,340px)] -rotate-[5deg] lg:block" aria-hidden="true">
        <Parallax speed={30}><Reveal mask><div style={{ filter: "drop-shadow(0 18px 18px rgba(60,30,10,.3))" }}><div className="aspect-[3/4] w-full bg-cover bg-center" style={{ backgroundImage: "url(/images/pigments.jpg)", clipPath: "url(#m-arch)" }} /></div></Reveal></Parallax>
      </div>
      <div className="pointer-events-none absolute right-[3%] top-10 hidden w-44 rotate-12 lg:block" aria-hidden="true"><Parallax speed={50}><div className="sway"><Artwork motif="lotus" palette="vermilion" bare wobble={false} /></div></Parallax></div>
      <div className="pointer-events-none absolute bottom-10 left-[6%] hidden w-[min(18vw,240px)] rotate-[6deg] lg:block" aria-hidden="true"><Parallax speed={-20}><div style={{ filter: "drop-shadow(0 14px 14px rgba(60,30,10,.3))" }}><div className="aspect-square bg-cover bg-center" style={{ backgroundImage: "url(/images/paper-detail.jpg)", clipPath: "url(#m-step)" }} /></div></Parallax></div>
      <div className="pointer-events-none absolute -right-6 bottom-6 hidden w-[min(24vw,320px)] -rotate-[4deg] lg:block" aria-hidden="true"><Parallax speed={34}><div style={{ filter: "drop-shadow(0 16px 16px rgba(60,30,10,.3))" }}><div style={{ clipPath: "url(#m-lotus)" }}><Artwork motif="kohbar" palette="burgundy" seed={4} orientation="square" /></div></div></Parallax></div>

      <div className="wrap relative z-10 text-center">
        <Reveal><span className="eyebrow">Heritage</span></Reveal>
        <H as="h2" text={title.replace(/(Painted|Hand)/, "*$1*")} className="h-lg mx-auto mt-5 max-w-3xl" />
        <div id="heritage-h" className="sr-only">{title}</div>
        <Reveal delay={150}><p className="mx-auto mt-6 max-w-xl text-[15px] text-muted">Mithila painting grew from the courtyards and walls of homes in Bihar, where women drew gods, animals and wedding blessings in double-line borders and flat colour. Today it is painted on handmade paper and cloth — pigments ground and prepared by hand, lines drawn with bamboo twigs and fine nibs.</p></Reveal>
        <Reveal delay={250}><p className="mx-auto mt-4 max-w-xl text-[15px] text-muted">Every fish, lotus, peacock and sun is a symbol: fertility, purity, love, life. To collect Madhubani art is to carry a piece of that living language home.</p></Reveal>
        <Reveal delay={350} className="mt-9 flex flex-wrap items-center justify-center gap-6"><Link href="/our-story" className="btn btn-green">Discover Our Story →</Link><Link href="/art-techniques" className="link-u text-[13px]">Explore techniques</Link></Reveal>
        {artists.length > 0 && (
          <div className="mx-auto mt-16 grid max-w-3xl grid-cols-3 gap-4 sm:gap-8">
            {artists.map((a, i) => (
              <Reveal key={a.slug} delay={i * 120}><Link href={`/artists/${a.slug}`} className="group block text-center">
                <div className="mx-auto w-[72%] bg-cream transition-transform duration-700 group-hover:-translate-y-1" style={{ clipPath: "url(#m-arch)" }}><div className="p-3 pt-8"><Artwork motif={a.motif} palette={a.palette} bare /></div></div>
                <p className="mt-3 font-serif text-lg leading-tight">{a.name}</p><p className="text-[11px] uppercase tracking-widest text-muted">{a.specialty}</p>
              </Link></Reveal>
            ))}
          </div>
        )}
        <div className="mx-auto mt-14 grid max-w-md grid-cols-2 gap-4 lg:hidden"><div className="aspect-[3/4] bg-cover" style={{ backgroundImage: "url(/images/pigments.jpg)", clipPath: "url(#m-arch)" }} /><div className="mt-10 aspect-square bg-cover" style={{ backgroundImage: "url(/images/paper-detail.jpg)", clipPath: "url(#m-step)" }} /></div>
      </div>
    </section>
  );
}

export function Featured({ main, side }: { main: ProductLite; side: ProductLite[] }) {
  const { openQuick } = useShop();
  return (
    <section className="relative py-20 lg:py-28" aria-labelledby="feat-h">
      <div className="wrap">
        <div className="text-center"><Reveal><span className="eyebrow">Featured</span></Reveal><H as="h2" text="A Little Piece of *Mithila.*" className="h-lg mt-5" /><div id="feat-h" className="sr-only">A Little Piece of Mithila</div>
          <Reveal delay={150}><p className="lead mx-auto mt-4">Chosen by our studio for composition, craft and presence — each painting arrives signed, documented and ready to hang.</p></Reveal></div>
        <div className="mt-14 grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
          <Reveal mask className="lg:col-span-6">
            <div className="group relative aspect-[4/5] overflow-hidden bg-burgundy bg-cover bg-center sm:aspect-[5/6]" style={{ backgroundImage: "url(/images/hero-silk.jpg)" }}>
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
              <Link href={`/artwork/${main.slug}`} className="absolute inset-0 grid place-items-center" aria-label={main.title}>
                <div className="w-[56%] transition-transform duration-[1200ms] group-hover:scale-[1.04]" style={{ filter: "drop-shadow(0 26px 26px rgba(20,3,3,.6))" }}><div style={{ clipPath: "url(#m-scallop)" }}><ArtImage p={main} /></div></div>
              </Link>
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-ivory sm:p-7">
                <div><p className="text-[11px] uppercase tracking-[.2em] text-ivory/75">{main.stock < 1 ? "Sold" : main.kind === "original" ? "Original · 1 available" : "Available"}</p><h3 className="font-serif text-3xl leading-none sm:text-4xl">{main.title}</h3><p className="mt-1 text-[12.5px] text-ivory/85">{main.artist} · {dimsLabel(main.widthIn, main.heightIn)}</p><p className="mt-2 text-lg">{inr(main.price)}</p></div>
                <div className="flex items-center gap-2"><button onClick={() => openQuick(main.slug)} className="btn btn-light !py-2 text-[12px]">Quick view</button><Heart id={main.id} /></div>
              </div>
            </div>
          </Reveal>
          <div className="grid grid-cols-2 gap-5 sm:gap-8 lg:col-span-6">
            {side.slice(0, 2).map((p, i) => <Reveal key={p.id} delay={i * 150} className={i === 0 ? "lg:pt-10" : "pt-14 lg:pt-52"}><ProductCard p={p} /></Reveal>)}
            <div className="col-span-2 lg:pl-[50%]"><Link href="/shop?featured=1" className="btn btn-green">The Collection →</Link></div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Campaign({ items }: { items: ProductLite[] }) {
  const [k, setK] = useState(0);
  if (!items.length) return null;
  const p = items[k];
  const land = p.orientation === "landscape";
  return (
    <section className="relative" aria-label="Madhubani art in a living space">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-cream bg-cover bg-center sm:aspect-[16/9] lg:aspect-[2/1] lg:max-h-[88svh]" style={{ backgroundImage: "url(/images/room.jpg)" }}>
        <AnimatePresence mode="wait">
          <motion.div key={p.id} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} className="absolute" style={{ left: "55%", top: "27%", width: land ? "24%" : p.orientation === "square" ? "18%" : "16%", transform: "translate(-50%,-50%)" }}>
            <div className="bg-[#3b2417] p-[3%] shadow-[0_18px_28px_rgba(40,20,5,.4)]"><div className="bg-[#f3ead8] p-[5%]"><ArtImage p={p} /></div></div>
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
        <div className="absolute inset-x-0 bottom-0 z-10 p-5 text-ivory sm:p-10">
          <div className="wrap flex flex-wrap items-end justify-between gap-6 !px-0">
            <div><span className="eyebrow plain text-[#e7c46f]">Interiors</span><H as="h2" text="Hung where *light* gathers." className="h-md mt-2" /><p className="mt-2 max-w-md text-[13px] text-ivory/85">Illustrative room scene. Choose a painting to see how it sits on a calm ivory wall — then try your own wall with our room preview.</p>
              <div className="mt-4 flex flex-wrap gap-2">{items.map((it, x) => <button key={it.id} onClick={() => setK(x)} aria-pressed={x === k} className={`chip !text-[12px] ${x === k ? "!bg-ivory !text-ink" : "!text-ivory"}`}>{it.title}</button>)}</div></div>
            <div className="flex gap-3"><Link href={`/artwork/${p.slug}`} className="btn btn-light">View {p.title.split(" ").slice(0, 2).join(" ")}…</Link><Link href="/room-preview" className="btn btn-ghost !text-ivory hover:!bg-ivory hover:!text-ink">Try on your wall</Link></div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Rail({ id, eyebrow, title, intro, items, href, hrefLabel = "View all", tone = "ivory" }: { id: string; eyebrow: string; title: string; intro?: string; items: ProductLite[]; href: string; hrefLabel?: string; tone?: "ivory" | "cream" }) {
  if (!items.length) return null;
  return (
    <section id={id} className={`py-16 lg:py-24 ${tone === "cream" ? "bg-cream/55" : ""}`} aria-labelledby={`${id}-h`}>
      <div className="wrap">
        <div className="text-center"><Reveal><span className="eyebrow">{eyebrow}</span></Reveal><H as="h2" text={title} className="h-lg mt-4" /><span id={`${id}-h`} className="sr-only">{title.replace(/\*/g, "")}</span>{intro && <Reveal delay={120}><p className="lead mx-auto mt-3 text-[14px]">{intro}</p></Reveal>}</div>
        <div className="mt-10">
          <HScroll label={eyebrow} className="gap-5 pb-2 sm:gap-7">
            {items.map((p) => <div key={p.id} className="w-[68vw] shrink-0 snap-start sm:w-[36vw] md:w-[28vw] lg:w-[calc((100%-5.25rem)/4)]"><ProductCard p={p} /></div>)}
          </HScroll>
        </div>
        <div className="mt-8 text-center"><Magnetic><Link href={href} className="btn btn-green">{hrefLabel}</Link></Magnetic></div>
      </div>
    </section>
  );
}

export function Recent() {
  const { recent } = useShop();
  const [items, setItems] = useState<ProductLite[]>([]);
  useEffect(() => {
    if (!recent.length) return;
    fetch(`/api/products?ids=${recent.join(",")}`).then((r) => r.json()).then((j: { items: ProductLite[] }) => setItems(recent.map((id) => j.items.find((p) => p.id === id)).filter((x): x is ProductLite => !!x)));
  }, [recent]);
  if (!items.length) return null;
  return <Rail id="recent" eyebrow="Recently viewed" title="Pick up *where you left off.*" items={items} href="/shop" hrefLabel="Continue browsing" />;
}
