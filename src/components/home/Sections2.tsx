"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Artwork } from "../Artwork";
import { NewsletterForm } from "../NewsletterForm";
import { useShop } from "../Providers";
import { H, HScroll, Magnetic, Parallax, Reveal } from "../motion";
import type { ProductLite } from "@/lib/data";
import { inr } from "@/lib/format";

const Flower = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#A52A24" strokeWidth="1.1" aria-hidden="true"><path d="M12 3c2 3 2 6 0 9-2-3-2-6 0-9ZM12 12c3-2 6-2 9 0-3 2-6 2-9 0ZM12 12c-3-2-6-2-9 0 3 2 6 2 9 0ZM12 12c2 3 2 6 0 9-2-3-2-6 0-9Z" /><circle cx="12" cy="12" r="1.6" fill="#C49336" stroke="none" /></svg>;

export function Marquee({ words }: { words: string[] }) {
  const row = [...words, ...words];
  return (
    <div className="relative z-0 overflow-hidden border-y border-ink/10 bg-cream/60 py-5" aria-label="Styles of Mithila painting">
      <div className="marquee" aria-hidden="true">{[0, 1].map((k) => <div key={k} className="flex shrink-0 items-center gap-10 pr-10">{row.map((w, i) => <span key={`${k}-${i}`} className="flex items-center gap-10 text-[13px] uppercase tracking-[.3em]">{w}<Flower /></span>)}</div>)}</div>
    </div>
  );
}

type Col = { slug: string; name: string; tagline: string; motif: string; palette: string; count: number };
export function CollectionShowcase({ cols }: { cols: Col[] }) {
  return (
    <section className="relative pt-20 lg:pt-28" aria-labelledby="cols-h">
      <div className="text-center"><Reveal><span className="eyebrow">Featured</span></Reveal><H as="h2" text="Many *Expressions* of Mithila." className="h-lg mt-4" /><span id="cols-h" className="sr-only">Many Expressions of Mithila</span></div>
      <div className="mt-12 border-t border-ink/10">
        <div className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto lg:grid lg:grid-cols-6 lg:overflow-visible vlines" style={{ background: "linear-gradient(180deg,#F7F1E5 0%,#F7F1E5 45%,#F1E3B8 100%)" }}>
          {cols.slice(0, 6).map((c, i) => (
            <Link key={c.slug} href={`/collections/${c.slug}`} className="group relative flex min-w-[62vw] shrink-0 snap-start flex-col items-center px-4 pb-9 pt-12 sm:min-w-[36vw] md:min-w-[28vw] lg:min-w-0">
              <Reveal delay={i * 90} className="flex h-[19rem] w-full items-end justify-center">
                <div className="w-[78%] transition-all duration-[900ms] ease-out group-hover:-translate-y-3 group-hover:rotate-[2.5deg] group-hover:scale-[1.08]" style={{ filter: "drop-shadow(0 14px 12px rgba(80,40,10,.22))" }}><Artwork motif={c.motif} palette={c.palette} seed={i} bare /></div>
              </Reveal>
              <h3 className="mt-6 font-serif text-[1.7rem] leading-none transition-transform duration-500 group-hover:-translate-y-0.5">{c.name}</h3>
              <p className="mt-1.5 text-center text-[12px] text-muted">{c.tagline}</p>
              <span className="mt-3 text-[11px] uppercase tracking-[.18em] text-forest opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">{c.count} artworks →</span>
            </Link>
          ))}
        </div>
      </div>
      <div className="relative -mt-7 text-center"><Magnetic><Link href="/collections" className="btn btn-green">View All Collections</Link></Magnetic></div>
    </section>
  );
}

type Facets = { style: { value: string }[]; theme: { value: string }[]; color: { value: string }[]; artist: { value: string; label: string }[] };
const ROOMS: [string, string, string, string][] = [["Living room", "living-room", "peacock", "#E8D6AE"], ["Bedroom", "bedroom", "lotus", "#EAD3C4"], ["Office", "office", "tree", "#D9DFCB"], ["Dining room", "dining-room", "fish", "#D5DCE3"], ["Meditation space", "meditation", "sun", "#EBD7A8"], ["Gifting", "gifting", "wedding", "#E9CFC7"]];
const SWATCH: Record<string, string> = { Red: "#A52A24", Blue: "#233B53", Yellow: "#C49336", Green: "#124F42", Orange: "#B85C3D", Neutral: "#d8ccb4" };

export function Discover({ f }: { f: Facets }) {
  const router = useRouter();
  const [tab, setTab] = useState("Color");
  const [themes, setThemes] = useState<string[]>([]);
  const [colors, setColors] = useState<string[]>([]);
  const [useHistory, setUseHistory] = useState(false);
  const { recent } = useShop();
  const tog = (arr: string[], v: string, set: (a: string[]) => void) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const tabs: Record<string, [string, string][]> = {
    Color: f.color.map((c) => [c.value, `/shop?color=${encodeURIComponent(c.value)}`]),
    Size: [["Small · up to 14 in", "/shop?size=small"], ["Medium · 14–26 in", "/shop?size=medium"], ["Large · over 26 in", "/shop?size=large"]],
    Theme: f.theme.map((t) => [t.value, `/shop?theme=${encodeURIComponent(t.value)}`]),
    Artist: f.artist.map((a) => [a.label, `/artists/${a.value}`]),
    Budget: [["Under ₹3,000", "/shop?max=3000"], ["₹3,000 – ₹10,000", "/shop?min=3000&max=10000"], ["₹10,000 – ₹25,000", "/shop?min=10000&max=25000"], ["₹25,000 and above", "/shop?min=25000"]],
    "Art style": f.style.map((s) => [s.value, `/shop?style=${encodeURIComponent(s.value)}`]),
  };
  async function recommend() {
    const p = new URLSearchParams();
    if (themes.length) p.set("theme", themes.join(","));
    if (colors.length) p.set("color", colors.join(","));
    if (useHistory && recent.length) {
      try {
        const j = (await (await fetch(`/api/products?ids=${recent.join(",")}`)).json()) as { items: ProductLite[] };
        const count = new Map<string, number>(); j.items.forEach((x) => count.set(x.style, (count.get(x.style) || 0) + 1));
        const top = [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
        if (top) p.set("style", top);
      } catch { /* ignore */ }
    }
    p.set("availability", "in-stock"); p.set("sort", "popular");
    router.push(`/shop?${p.toString()}`);
  }
  return (
    <section className="py-20 lg:py-28" aria-labelledby="disc-h">
      <div className="wrap">
        <div className="text-center"><Reveal><span className="eyebrow">Discover</span></Reveal><H as="h2" text="Find the painting *for your wall.*" className="h-lg mt-4" /><span id="disc-h" className="sr-only">Find the painting for your wall</span></div>
        <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {ROOMS.map(([l, r, m, bg], i) => (
            <Reveal key={r} delay={i * 70}><Link href={`/shop?room=${r}`} className="group relative block aspect-[3/4] overflow-hidden" style={{ background: bg }}>
              <div className="absolute inset-x-[16%] top-[14%] transition-transform duration-700 group-hover:scale-110 group-hover:-rotate-3" style={{ filter: "drop-shadow(0 8px 8px rgba(60,30,10,.2))" }}><Artwork motif={m} palette="vermilion" bare seed={i} /></div>
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ivory/90 to-transparent p-3 pt-10 text-center font-serif text-xl">{l}</span>
            </Link></Reveal>
          ))}
        </div>
        <div className="mt-16 grid gap-12 lg:grid-cols-2">
          <div>
            <div role="tablist" aria-label="Shop by" className="flex flex-wrap gap-x-6 gap-y-2 border-b border-ink/15">
              {Object.keys(tabs).map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`-mb-px border-b-2 pb-3 text-[13px] ${tab === t ? "border-vermilion text-ink" : "border-transparent text-muted"}`}>Shop by {t.toLowerCase()}</button>)}
            </div>
            <div role="tabpanel" className="mt-6 flex flex-wrap gap-2.5">
              {tabs[tab].map(([l, h]) => <Link key={l} href={h} className="chip !px-4 !py-2 !text-[13px]">{tab === "Color" && <span className="h-3 w-3 rounded-full border border-ink/20" style={{ background: SWATCH[l] || "#ccc" }} />}{l}</Link>)}
              {tabs[tab].length === 0 && <p className="text-muted">Nothing here yet.</p>}
            </div>
            <div className="mt-10 bg-cream/70 p-6">
              <p className="font-serif text-2xl">See it on your own wall</p>
              <p className="mt-1 text-[13px] text-muted">Upload a photo of your room, place any painting, adjust scale, perspective and frame. Your photo is processed in your browser and never uploaded.</p>
              <Link href="/room-preview" className="btn btn-green mt-4">Open room preview</Link>
            </div>
          </div>
          <div className="border border-ink/15 p-6 sm:p-8">
            <p className="font-serif text-3xl">Curated for you</p>
            <p className="mt-1 text-[13px] text-muted">Tell us what you love and we will filter the live inventory.</p>
            <p className="eyebrow plain mt-5">Interests</p>
            <div className="mt-2 flex flex-wrap gap-2">{f.theme.slice(0, 9).map((t) => <button type="button" key={t.value} aria-pressed={themes.includes(t.value)} onClick={() => tog(themes, t.value, setThemes)} className={`chip ${themes.includes(t.value) ? "on" : ""}`}>{t.value}</button>)}</div>
            <p className="eyebrow plain mt-5">Colours</p>
            <div className="mt-2 flex flex-wrap gap-2">{f.color.map((c) => <button type="button" key={c.value} aria-pressed={colors.includes(c.value)} onClick={() => tog(colors, c.value, setColors)} className={`chip ${colors.includes(c.value) ? "on" : ""}`}><span className="h-3 w-3 rounded-full border border-ink/20" style={{ background: SWATCH[c.value] || "#ccc" }} />{c.value}</button>)}</div>
            <label className="mt-5 flex items-start gap-2 text-[12px] text-muted"><input type="checkbox" className="mt-0.5 accent-[#124F42]" checked={useHistory} onChange={(e) => setUseHistory(e.target.checked)} /><span>Also use the artworks I viewed on this device ({recent.length}). This stays in your browser and is never sent to our servers as a profile.</span></label>
            <button onClick={recommend} className="btn btn-green mt-5">Show my picks →</button>
          </div>
        </div>
      </div>
    </section>
  );
}

export type Tile = { id: string; imageUrl: string | null; motif: string; palette: string; crop: string; caption: string; product: { slug: string; title: string; price: number } | null; photo?: string };
export function SocialGallery({ handle, url, tiles }: { handle: string; url: string; tiles: Tile[] }) {
  const [sel, setSel] = useState<Tile | null>(null);
  const { openQuick } = useShop();
  useEffect(() => {
    if (!sel) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setSel(null);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [sel]);
  const widths = ["w-[46vw] sm:w-[26vw] lg:w-[17vw]", "w-[56vw] sm:w-[32vw] lg:w-[22vw]", "w-[40vw] sm:w-[22vw] lg:w-[15vw]", "w-[50vw] sm:w-[28vw] lg:w-[19vw]"];
  return (
    <section className="py-16 lg:py-24" aria-labelledby="soc-h">
      <div className="text-center"><Reveal><span className="eyebrow">Follow the studio</span></Reveal><h2 id="soc-h" className="h-display h-lg mt-4"><a href={url} target="_blank" rel="noopener noreferrer" className="link-u">{handle}</a></h2></div>
      <div className="mt-10"><HScroll label="Studio gallery" controls={false} className="gap-0">
        {tiles.map((t, i) => (
          <button key={t.id} onClick={() => setSel(t)} aria-label={`Open ${t.caption || "gallery image"}`} className={`group relative aspect-[4/5] shrink-0 snap-start overflow-hidden bg-cream ${widths[i % 4]}`}>
            {t.photo ? <div className="h-full w-full bg-cover bg-center transition-transform duration-[1200ms] group-hover:scale-110" style={{ backgroundImage: `url(${t.photo})`, backgroundPosition: t.crop }} />
              : <div className="h-full w-full" style={{ background: "#F2E8D6" }}><div className="h-full w-full transition-transform duration-[1200ms] group-hover:scale-[1.15]" style={{ transform: "scale(2.2)", transformOrigin: t.crop }}><div className="grid h-full place-items-center"><Artwork motif={t.motif} palette={t.palette} seed={i + 2} wobble={false} /></div></div></div>}
            <span className="absolute inset-0 grid place-items-center bg-burgundy/0 text-[12px] uppercase tracking-[.2em] text-ivory opacity-0 transition duration-500 group-hover:bg-burgundy/45 group-hover:opacity-100">{t.product ? "Shop this" : "View"}</span>
          </button>
        ))}
      </HScroll></div>
      <AnimatePresence>
        {sel && (
          <motion.div className="fixed inset-0 z-[100] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button className="absolute inset-0 bg-ink/70" aria-label="Close" onClick={() => setSel(null)} tabIndex={-1} />
            <motion.div role="dialog" aria-modal="true" aria-label="Gallery image" initial={{ scale: 0.96, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.97, opacity: 0 }} className="relative grid max-h-[90svh] w-full max-w-3xl overflow-auto bg-ivory md:grid-cols-2">
              <button onClick={() => setSel(null)} aria-label="Close" className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-ivory/90 text-xl">×</button>
              <div className="bg-cream p-6">{sel.photo ? <div className="aspect-square bg-cover bg-center" style={{ backgroundImage: `url(${sel.photo})` }} /> : <Artwork motif={sel.motif} palette={sel.palette} seed={3} title={sel.caption} />}</div>
              <div className="flex flex-col justify-center p-8"><p className="eyebrow plain">{handle}</p><p className="mt-2 font-serif text-3xl">{sel.product?.title || sel.caption}</p><p className="mt-1 text-[13px] text-muted">{sel.caption}</p>
                {sel.product ? <><p className="mt-3 text-xl">{inr(sel.product.price)}</p><div className="mt-5 flex flex-wrap gap-3"><button className="btn btn-green" onClick={() => { const s = sel.product!.slug; setSel(null); openQuick(s); }}>Quick view &amp; buy</button><Link className="btn btn-ghost" href={`/artwork/${sel.product.slug}`}>Artwork page</Link></div></> : <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost mt-5 self-start">Visit our social page</a>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export type ReviewItem = { id: number | string; name: string; rating: number; body: string; product: string; slug: string; photo: string | null };
const Stars = ({ n }: { n: number }) => <span aria-label={`${n} out of 5`} className="text-gold">{"★".repeat(n)}<span className="text-ink/20">{"★".repeat(5 - n)}</span></span>;

export function Reviews({ reviews }: { reviews: ReviewItem[] }) {
  const real = reviews.length > 0;
  const promises = [
    ["Every painting states plainly what it is — an original, a print or a reproduction — and how it was made.", "Honest labelling"],
    ["One-of-a-kind originals are reserved at checkout so no painting is ever sold twice.", "Never oversold"],
    ["Originals are signed and ship with a certificate of authenticity you can verify online.", "Certified originals"],
    ["Artwork travels in rigid, moisture-guarded packaging, with insured shipping options for fragile pieces.", "Packed with care"],
  ];
  const items = real ? reviews.map((r) => ({ key: r.id, text: r.body, name: r.name, sub: r.product, rating: r.rating, href: `/artwork/${r.slug}`, photo: r.photo })) : promises.map(([t, n], i) => ({ key: i, text: t, name: n, sub: "Our promise", rating: 0, href: "/authenticity", photo: null as string | null }));
  return (
    <section className="relative bg-gradient-to-b from-ivory via-ivory to-[#f1e3b8]/70 pt-16 lg:pt-24" aria-labelledby="rev-h">
      <div className="wrap text-center"><Reveal><span className="eyebrow">{real ? "In their words" : "Our promises"}</span></Reveal><H as="h2" text={real ? "From our *collectors*" : "What we *promise* every collector"} className="h-lg mt-4" /><span id="rev-h" className="sr-only">Customer reviews</span>
        {!real && <Reveal delay={150}><p className="lead mx-auto mt-3 text-[13.5px]">Verified customer reviews will appear here as soon as collectors share them. Only buyers of an artwork can review it — we never publish invented testimonials.</p></Reveal>}</div>
      <div className="mt-12 border-t border-ink/10">
        <HScroll label="Reviews" className="vlines" step={0.9}>
          {items.map((r) => (
            <figure key={r.key} className="w-[82vw] shrink-0 snap-start px-6 pb-4 pt-10 sm:w-[46vw] lg:w-[33.333%] lg:px-10">
              <span className="font-serif text-6xl leading-none text-forest" aria-hidden="true">“</span>
              <blockquote className="mt-1 min-h-28 font-serif text-[1.45rem] leading-snug">{r.text}</blockquote>
              {r.photo && /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.photo} alt="Customer photo" className="mt-4 h-24 w-24 object-cover" loading="lazy" />}
              <figcaption className="mt-5 text-[13px]"><span className="font-medium">{r.name}</span>{real && <span className="badge ml-2 !text-forest">Verified purchase</span>}<br /><Link className="text-muted underline" href={r.href}>{r.sub}</Link>{r.rating > 0 && <> · <Stars n={r.rating} /></>}</figcaption>
            </figure>
          ))}
        </HScroll>
      </div>
    </section>
  );
}

export function NewsletterBanner({ headline }: { headline: string }) {
  return (
    <section className="dark-surface wrap py-14 lg:py-20" aria-labelledby="nl-h">
      <div className="relative overflow-hidden rounded-[1.4rem] bg-burgundy text-ivory">
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url(/images/hero-silk.jpg)", filter: "brightness(.9) saturate(1.1)" }} aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-black/10 to-black/25" aria-hidden="true" />
        <div className="relative grid min-h-[30rem] items-center gap-10 px-6 py-14 sm:px-12 lg:grid-cols-12 lg:py-16">
          <div className="lg:col-span-7">
            <span className="eyebrow !text-[#e7c46f]">Newsletter</span>
            <h2 id="nl-h" className="h-display h-xl mt-5" style={{ fontSize: "clamp(2.6rem,6vw,5.6rem)" }}>{headline.split(" ").slice(0, -1).join(" ")} <em>{headline.split(" ").slice(-1)}</em></h2>
            <p className="mb-8 mt-4 max-w-md text-[14px] text-ivory/85">Private previews of new paintings, stories of the artists and techniques, and early access to one-of-a-kind originals. No spam — unsubscribe in one click.</p>
            <NewsletterForm dark />
          </div>
          <div className="relative hidden lg:col-span-5 lg:block">
            <Parallax speed={22} className="relative mx-auto w-[min(26vw,340px)]"><div className="rotate-[5deg]" style={{ filter: "drop-shadow(0 30px 30px rgba(20,3,3,.55))" }}><div className="relative bg-[#efe2c8] p-[3%]" style={{ clipPath: "url(#m-scallop)" }}><Artwork motif="fish" palette="mustard" seed={9} title="Demonstration Madhubani-style fish artwork" /></div></div>
              <div className="absolute -left-20 bottom-4 w-36 -rotate-12"><Artwork motif="lotus" palette="vermilion" bare wobble={false} /></div></Parallax>
          </div>
        </div>
      </div>
    </section>
  );
}
