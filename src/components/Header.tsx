"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Wordmark } from "./Wordmark";
import { Artwork } from "./Artwork";
import { ArtImage } from "./ProductCard";
import { useShop } from "./Providers";
import { inr } from "@/lib/format";

export type NavCol = { slug: string; name: string; kind: string; motif: string; palette: string };
export type NavProduct = { slug: string; title: string; artist: string | null; price: number; motif: string; palette: string; seed: number; orientation: string; imageUrl: string | null };

const NAV = [["Shop", "/shop", "shop"], ["Collections", "/collections", "collections"], ["Originals", "/shop?kind=original", ""], ["Artists", "/artists", ""], ["Our Story", "/our-story", ""], ["Custom Art", "/custom-art", ""], ["Contact", "/contact", ""]] as const;
const PRICES = [["Under ₹5,000", "max=5000"], ["₹5,000 – ₹15,000", "min=5000&max=15000"], ["₹15,000 – ₹30,000", "min=15000&max=30000"], ["Above ₹30,000", "min=30000"]];

const Icon = {
  search: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.500-3.500" /></svg>,
  user: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></svg>,
  heart: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 20.500s-7.500-4.600-9-9.200C1.900 8 4 5 7.200 5c1.900 0 3.500 1 4.800 2.800C13.300 6 14.900 5 16.800 5 20 5 22.100 8 21 11.300c-1.500 4.600-9 9.200-9 9.200Z" /></svg>,
  bag: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M5 8h14l-1 12H6L5 8Z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>,
};

function Badge({ n }: { n: number }) {
  if (!n) return null;
  return <motion.span key={n} initial={{ scale: 0.3 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 15 }} className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-vermilion px-1 text-[9px] font-semibold text-white">{n}</motion.span>;
}

export function Header({ cols, featured, trending, announcement }: { cols: NavCol[]; featured: NavProduct[]; trending: string[]; announcement: string }) {
  const path = usePathname();
  const router = useRouter();
  const { count, wish, user, setCartOpen } = useShop();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [mega, setMega] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const last = useRef(0);

  useEffect(() => {
    const on = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      if (y > 180 && y > last.current + 6) setHidden(true);
      else if (y < last.current - 6 || y < 100) setHidden(false);
      last.current = y;
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => { setMega(null); setDrawer(false); setSearch(false); }, [path]);
  useEffect(() => { document.body.style.overflow = drawer ? "hidden" : ""; }, [drawer]);

  const home = path === "/";
  const solid = scrolled || !!mega || search || !home;
  const light = home && !scrolled && !mega && !search;
  const styles = cols.filter((c) => c.kind === "style");
  const themes = cols.filter((c) => c.kind === "theme");

  return (
    <>
      <motion.header onMouseLeave={() => setMega(null)} animate={{ y: hidden && !mega && !search && !drawer ? "-110%" : 0 }} transition={{ duration: 0.4, ease: [0.22, 0.8, 0.2, 1] }}
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${solid ? "bg-ivory/97 text-ink shadow-[0_1px_0_rgba(33,29,25,.1)]" : light ? "text-ivory dark-surface" : "text-ink"}`}>
        <div className={`overflow-hidden text-center text-[11px] tracking-wide transition-all duration-500 ${scrolled ? "h-0 opacity-0" : "h-7 opacity-100"} ${light ? "bg-black/15" : "bg-cream"}`}>
          <p className="truncate px-3 leading-7">{announcement}</p>
        </div>
        <div className="wrap grid h-[4.5rem] grid-cols-[1fr_auto_1fr] items-center">
          <nav aria-label="Primary" className="hidden items-center gap-6 text-[12.5px] lg:flex">
            {NAV.map(([label, href, key], i) => (
              <Link key={label} href={href} onMouseEnter={() => setMega(key || null)} onFocus={() => setMega(key || null)} aria-expanded={key ? mega === key : undefined} className={`link-u ${i > 3 ? "hidden xl:inline-block" : ""} ${path === href.split("?")[0] && !href.includes("?") ? "on" : ""}`}>{label}</Link>
            ))}
          </nav>
          <button className="flex h-10 w-10 items-center lg:hidden" onClick={() => setDrawer(true)} aria-label="Open menu" aria-expanded={drawer}>
            <svg width="24" height="14" viewBox="0 0 24 14" stroke="currentColor" strokeWidth="1.5"><path d="M0 1h24M0 7h16M0 13h24" /></svg>
          </button>
          <Link href="/" aria-label="Polo Art — home" className="justify-self-center"><Wordmark tone={light ? "light" : "dark"} size="md" /></Link>
          <div className="flex items-center justify-end gap-1 sm:gap-2">
            <button onClick={() => setSearch(true)} aria-label="Search" className="grid h-10 w-10 place-items-center">{Icon.search}</button>
            <Link href={user ? "/account" : "/account/login"} aria-label="Account" className="hidden h-10 w-10 place-items-center sm:grid">{Icon.user}</Link>
            <Link href="/wishlist" aria-label={`Wishlist, ${wish.length} items`} className="relative hidden h-10 w-10 place-items-center sm:grid">{Icon.heart}<Badge n={wish.length} /></Link>
            <button onClick={() => setCartOpen(true)} aria-label={`Shopping bag, ${count} items`} className="relative grid h-10 w-10 place-items-center">{Icon.bag}<Badge n={count} /></button>
          </div>
        </div>
        <AnimatePresence>
          {mega && (
            <motion.div key="mega" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="absolute inset-x-0 top-full hidden border-t border-ink/10 bg-ivory text-ink shadow-xl lg:block" onKeyDown={(e) => e.key === "Escape" && setMega(null)}>
              <div className="wrap grid grid-cols-12 gap-10 py-9">
                {mega === "shop" ? (
                  <>
                    <div className="col-span-2"><p className="eyebrow plain mb-3">Categories</p><ul className="space-y-2 text-[14px]">{[["All artworks", "/shop"], ["Original paintings", "/shop?kind=original"], ["Fine-art prints", "/shop?kind=print"], ["Reproductions", "/shop?kind=reproduction"], ["Made to order", "/shop?kind=made_to_order"], ["New arrivals", "/shop?sort=newest"], ["Gift cards", "/gift-cards"]].map(([l, h]) => <li key={l}><Link className="link-u" href={h}>{l}</Link></li>)}</ul></div>
                    <div className="col-span-2"><p className="eyebrow plain mb-3">Painting styles</p><ul className="space-y-2 text-[14px]">{styles.map((c) => <li key={c.slug}><Link className="link-u" href={`/collections/${c.slug}`}>{c.name}</Link></li>)}</ul></div>
                    <div className="col-span-2"><p className="eyebrow plain mb-3">Price</p><ul className="space-y-2 text-[14px]">{PRICES.map(([l, q]) => <li key={l}><Link className="link-u" href={`/shop?${q}`}>{l}</Link></li>)}</ul><p className="eyebrow plain mb-3 mt-6">By room</p><ul className="space-y-2 text-[14px]">{[["Living room", "living-room"], ["Bedroom", "bedroom"], ["Meditation", "meditation"]].map(([l, r]) => <li key={r}><Link className="link-u" href={`/shop?room=${r}`}>{l}</Link></li>)}</ul></div>
                    <div className="col-span-6 grid grid-cols-2 gap-6">
                      {featured.slice(0, 2).map((p) => (
                        <Link key={p.slug} href={`/artwork/${p.slug}`} className="group block">
                          <div className="grid aspect-[5/4] place-items-center overflow-hidden" style={{ background: "linear-gradient(180deg,#F7F1E5,#F2E5C2)" }}><div className="w-[52%] transition-transform duration-700 group-hover:scale-105" style={{ filter: "drop-shadow(0 10px 12px rgba(60,30,10,.25))" }}><ArtImage p={p} /></div></div>
                          <p className="mt-2 font-serif text-lg">{p.title}</p><p className="text-[12px] text-muted">{p.artist} · {inr(p.price)}</p>
                        </Link>
                      ))}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="col-span-7"><p className="eyebrow plain mb-4">Painting styles</p>
                      <div className="grid grid-cols-6 gap-3">{styles.map((c) => <Link key={c.slug} href={`/collections/${c.slug}`} className="group text-center"><div className="mx-auto w-16 transition-transform duration-500 group-hover:-translate-y-1 group-hover:rotate-3"><Artwork motif={c.motif} palette={c.palette} bare /></div><span className="mt-1 block text-[12px]">{c.name}</span></Link>)}</div>
                    </div>
                    <div className="col-span-5"><p className="eyebrow plain mb-4">Themes</p><ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-[14px]">{themes.map((c) => <li key={c.slug}><Link className="link-u" href={`/collections/${c.slug}`}>{c.name}</Link></li>)}</ul><Link href="/collections" className="btn btn-green mt-6">View all collections</Link></div>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.header>

      <SearchPanel open={search} onClose={() => setSearch(false)} trending={trending} go={(h) => { setSearch(false); router.push(h); }} />

      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-[100] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button className="absolute inset-0 bg-ink/50" aria-label="Close menu" onClick={() => setDrawer(false)} tabIndex={-1} />
            <motion.div role="dialog" aria-modal="true" aria-label="Menu" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ type: "spring", stiffness: 300, damping: 34 }} className="absolute left-0 top-0 flex h-full w-[88%] max-w-sm flex-col overflow-y-auto bg-ivory">
              <div className="flex items-center justify-between p-5"><Wordmark size="sm" /><button onClick={() => setDrawer(false)} aria-label="Close menu" className="grid h-10 w-10 place-items-center text-2xl">×</button></div>
              <nav className="flex-1 px-5">
                {[["Shop", "/shop"], ["Collections", "/collections"]].map(([l, h]) => (
                  <div key={l} className="border-b border-ink/10">
                    <div className="flex items-center justify-between"><Link href={h} className="py-4 font-serif text-3xl">{l}</Link>
                      <button aria-label={`Toggle ${l}`} aria-expanded={open === l} onClick={() => setOpen(open === l ? null : l)} className="grid h-10 w-10 place-items-center text-xl">{open === l ? "−" : "+"}</button></div>
                    <AnimatePresence initial={false}>
                      {open === l && (
                        <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden pb-3 text-[15px]">
                          {(l === "Shop" ? [["Original paintings", "/shop?kind=original"], ["Prints & reproductions", "/shop?kind=print"], ["New arrivals", "/shop?sort=newest"], ["Shop by room", "/discover"], ["Gift cards", "/gift-cards"]] : cols.map((c) => [c.name, `/collections/${c.slug}`])).map(([n, hh]) => <li key={hh}><Link href={hh} className="block py-1.5 text-muted">{n}</Link></li>)}
                        </motion.ul>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
                {[["Originals", "/shop?kind=original"], ["Artists", "/artists"], ["Our Story", "/our-story"], ["Custom Art", "/custom-art"], ["Journal", "/journal"], ["Contact", "/contact"]].map(([l, h]) => <Link key={l} href={h} className="block border-b border-ink/10 py-4 font-serif text-3xl">{l}</Link>)}
                <div className="flex gap-5 py-5 text-[14px]"><Link href={user ? "/account" : "/account/login"}>{user ? "My account" : "Sign in"}</Link><Link href="/wishlist">Wishlist ({wish.length})</Link></div>
              </nav>
              <div className="relative mt-4 h-44 overflow-hidden bg-burgundy"><div className="absolute -bottom-8 right-2 w-48 rotate-6 opacity-95"><Artwork motif="peacock" palette="burgundy" bare /></div><p className="absolute left-5 top-5 max-w-[10rem] font-serif text-2xl leading-tight text-ivory">Stories, painted by hand.</p></div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

type Sug = { products: (NavProduct & { id: number })[]; collections: { slug: string; name: string }[]; didYouMean: string | null };

function SearchPanel({ open, onClose, trending, go }: { open: boolean; onClose: () => void; trending: string[]; go: (h: string) => void }) {
  const [q, setQ] = useState("");
  const [sug, setSug] = useState<Sug | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const [idx, setIdx] = useState(-1);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    try { setRecent(JSON.parse(localStorage.getItem("polo.searches") || "[]")); } catch { setRecent([]); }
    setQ(""); setSug(null); setIdx(-1);
    setTimeout(() => input.current?.focus(), 60);
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  useEffect(() => {
    if (q.trim().length < 2) { setSug(null); return; }
    const ac = new AbortController();
    const t = setTimeout(() => fetch(`/api/search?q=${encodeURIComponent(q)}`, { signal: ac.signal }).then((r) => r.json()).then(setSug).catch(() => {}), 150);
    return () => { clearTimeout(t); ac.abort(); };
  }, [q]);

  const links: string[] = sug ? [...sug.products.map((p) => `/artwork/${p.slug}`), ...sug.collections.map((c) => `/collections/${c.slug}`)] : [];
  const submit = useCallback((term: string) => {
    const t = term.trim(); if (!t) return;
    const next = [t, ...recent.filter((r) => r !== t)].slice(0, 6);
    localStorage.setItem("polo.searches", JSON.stringify(next));
    go(`/search?q=${encodeURIComponent(t)}`);
  }, [recent, go]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          <button className="absolute inset-0 bg-ink/50" aria-label="Close search" onClick={onClose} tabIndex={-1} />
          <motion.div role="dialog" aria-modal="true" aria-label="Search" initial={{ y: -30 }} animate={{ y: 0 }} exit={{ y: -30 }} transition={{ type: "spring", stiffness: 300, damping: 32 }} className="relative max-h-[88svh] overflow-y-auto bg-ivory pb-8 pt-6 text-ink">
            <div className="wrap max-w-4xl">
              <div className="flex items-center gap-3 border-b border-ink/30">
                <input ref={input} role="combobox" aria-expanded={links.length > 0} aria-controls="sug" aria-autocomplete="list" value={q} onChange={(e) => { setQ(e.target.value); setIdx(-1); }} placeholder="Search paintings, styles, artists…" className="w-full bg-transparent py-4 font-serif text-3xl outline-none placeholder:text-ink/35 sm:text-4xl"
                  onKeyDown={(e) => {
                    if (e.key === "Escape") onClose();
                    if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(links.length - 1, i + 1)); }
                    if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(-1, i - 1)); }
                    if (e.key === "Enter") { e.preventDefault(); if (idx >= 0 && links[idx]) { submit(q || "art"); go(links[idx]); } else submit(q); }
                  }} />
                <button onClick={onClose} aria-label="Close search" className="text-2xl">×</button>
              </div>
              {!sug ? (
                <div className="mt-6 grid gap-8 sm:grid-cols-2">
                  {recent.length > 0 && <div><p className="eyebrow plain mb-3">Recent</p><div className="flex flex-wrap gap-2">{recent.map((r) => <button key={r} className="chip" onClick={() => submit(r)}>{r}</button>)}</div></div>}
                  {trending.length > 0 && <div><p className="eyebrow plain mb-3">Trending searches</p><div className="flex flex-wrap gap-2">{trending.map((r) => <button key={r} className="chip" onClick={() => submit(r)}>{r}</button>)}</div></div>}
                  {!recent.length && !trending.length && <p className="text-muted">Try “fish”, “peacock”, “Kohbar” or “living room”.</p>}
                </div>
              ) : (
                <div id="sug" role="listbox" className="mt-4">
                  {sug.didYouMean && <p className="mb-3 text-[13px] text-muted">Did you mean <button className="underline" onClick={() => setQ(sug.didYouMean!)}>{sug.didYouMean}</button>?</p>}
                  {sug.products.length === 0 && sug.collections.length === 0 && <p className="py-6 text-muted">No artworks match “{q}”. Try a style such as Bharni or Kachni.</p>}
                  {sug.products.map((p, i) => (
                    <Link role="option" aria-selected={idx === i} key={p.slug} href={`/artwork/${p.slug}`} onClick={() => submit(q)} className={`flex items-center gap-4 border-b border-ink/10 px-2 py-3 ${idx === i ? "bg-cream" : "hover:bg-cream"}`}>
                      <div className="w-12 shrink-0"><ArtImage p={p} /></div>
                      <div className="flex-1"><p className="font-serif text-xl leading-tight">{p.title}</p><p className="text-[12px] text-muted">{p.artist}</p></div><span className="text-[13px]">{inr(p.price)}</span>
                    </Link>
                  ))}
                  {sug.collections.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{sug.collections.map((c, i) => <Link role="option" aria-selected={idx === sug.products.length + i} className={`chip ${idx === sug.products.length + i ? "on" : ""}`} key={c.slug} href={`/collections/${c.slug}`}>{c.name}</Link>)}</div>}
                  <button className="btn btn-green mt-5" onClick={() => submit(q)}>See all results for “{q}”</button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
