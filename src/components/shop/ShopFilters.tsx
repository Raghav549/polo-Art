"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

type Opt = { value: string; n?: number; label?: string };
export type FacetsProp = { kind: Opt[]; style: Opt[]; theme: Opt[]; artist: Opt[]; color: Opt[]; orientation: Opt[]; material: Opt[] };
const KIND_L: Record<string, string> = { original: "Original paintings", print: "Fine-art prints", reproduction: "Reproductions", made_to_order: "Made to order", accessory: "Accessories" };
const SIZE: Opt[] = [{ value: "small", label: "Small (≤ 14 in)" }, { value: "medium", label: "Medium (14–26 in)" }, { value: "large", label: "Large (> 26 in)" }];

function useQ() {
  const sp = useSearchParams(); const router = useRouter(); const path = usePathname();
  const set = (patch: Record<string, string | null>) => {
    const p = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) { if (v) p.set(k, v); else p.delete(k); }
    if (!("page" in patch)) p.delete("page");
    router.push(`${path}${p.toString() ? `?${p}` : ""}`, { scroll: false });
  };
  const list = (k: string) => (sp.get(k) || "").split(",").filter(Boolean);
  const toggle = (k: string, v: string) => { const l = list(k); set({ [k]: (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]).join(",") || null }); };
  return { sp, set, list, toggle };
}

export function SortAndView({ total }: { total: number }) {
  const { sp, set } = useQ();
  const view = sp.get("view") || "grid";
  useEffect(() => {
    const saved = localStorage.getItem("polo.prefs");
    if (saved && !sp.get("sort") && !sp.get("view")) { const j = JSON.parse(saved) as { sort?: string; view?: string }; set({ sort: j.sort || null, view: j.view || null }); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const save = (patch: { sort?: string; view?: string }) => { localStorage.setItem("polo.prefs", JSON.stringify({ sort: sp.get("sort") || undefined, view, ...patch })); set(patch); };
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-y border-ink/10 py-3 text-[13px]">
      <p aria-live="polite">{total} artwork{total === 1 ? "" : "s"}</p>
      <div className="flex items-center gap-5">
        <div className="flex items-center gap-1" role="group" aria-label="Layout">
          {[["grid", "Grid"], ["editorial", "Editorial"]].map(([v, l]) => <button key={v} aria-pressed={view === v} onClick={() => save({ view: v })} className={`rounded-full px-3 py-1 ${view === v ? "bg-ink text-ivory" : "hover:bg-cream"}`}>{l}</button>)}
        </div>
        <label className="flex items-center gap-2"><span className="text-muted">Sort</span>
          <select value={sp.get("sort") || "newest"} onChange={(e) => save({ sort: e.target.value })} className="border-b border-ink/30 bg-transparent py-1 outline-none focus:border-forest">
            <option value="newest">Newest</option><option value="popular">Most popular</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="title">Title A–Z</option>
          </select></label>
      </div>
    </div>
  );
}

export function ActiveChips({ artists }: { artists: Opt[] }) {
  const { sp, set, toggle } = useQ();
  const chips: [string, string, string][] = [];
  for (const k of ["kind", "style", "theme", "artist", "color", "orientation", "material", "size"]) for (const v of (sp.get(k) || "").split(",").filter(Boolean)) chips.push([k, v, k === "artist" ? artists.find((a) => a.value === v)?.label || v : k === "kind" ? KIND_L[v] || v : v]);
  for (const k of ["room", "collection", "q"]) if (sp.get(k)) chips.push([k, sp.get(k)!, `${k === "q" ? "“" : ""}${sp.get(k)!.replace(/-/g, " ")}${k === "q" ? "”" : ""}`]);
  if (sp.get("min") || sp.get("max")) chips.push(["price", "", `₹${sp.get("min") || 0} – ${sp.get("max") ? "₹" + sp.get("max") : "any"}`]);
  for (const [k, l] of [["availability", "In stock"], ["framing", "Framing available"], ["rating", "4★ & up"], ["limited", "Limited edition"], ["collectors", "Collector’s selection"], ["featured", "Featured"]]) if (sp.get(k)) chips.push([k, "", l]);
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 py-4" aria-label="Active filters">
      {chips.map(([k, v, l]) => <button key={k + v} className="chip on" onClick={() => (["kind", "style", "theme", "artist", "color", "orientation", "material", "size"].includes(k) ? toggle(k, v) : k === "price" ? set({ min: null, max: null }) : set({ [k]: null }))} aria-label={`Remove filter ${l}`}>{l} <span aria-hidden>×</span></button>)}
      <button className="link-u ml-2 text-[12px]" onClick={() => set(Object.fromEntries([...sp.keys()].filter((k) => k !== "sort" && k !== "view").map((k) => [k, null])))}>Clear all</button>
    </div>
  );
}

function Group({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  const [o, setO] = useState(open);
  return (
    <div className="border-b border-ink/10 py-4">
      <button className="flex w-full items-center justify-between text-left text-[12px] font-semibold uppercase tracking-[.16em]" aria-expanded={o} onClick={() => setO(!o)}>{title}<span aria-hidden>{o ? "−" : "+"}</span></button>
      <AnimatePresence initial={false}>{o && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3 }} className="overflow-hidden"><div className="space-y-2 pt-3">{children}</div></motion.div>}</AnimatePresence>
    </div>
  );
}

export function ShopFilters({ f }: { f: FacetsProp }) {
  const { sp, set, list, toggle } = useQ();
  const [open, setOpen] = useState(false);
  const [min, setMin] = useState(sp.get("min") || "");
  const [max, setMax] = useState(sp.get("max") || "");
  useEffect(() => { setMin(sp.get("min") || ""); setMax(sp.get("max") || ""); }, [sp]);
  const Check = ({ k, o, label }: { k: string; o: Opt; label?: string }) => (
    <label className="flex cursor-pointer items-center gap-2.5 text-[13.5px]"><input type="checkbox" className="h-4 w-4 accent-[#124F42]" checked={list(k).includes(o.value)} onChange={() => toggle(k, o.value)} />{label || o.label || o.value}{o.n != null && <span className="ml-auto text-[11px] text-muted">{o.n}</span>}</label>
  );
  const body = (
    <div>
      <Group title="Originality" open>{f.kind.map((o) => <Check key={o.value} k="kind" o={o} label={KIND_L[o.value] || o.value} />)}</Group>
      <Group title="Art style" open>{f.style.map((o) => <Check key={o.value} k="style" o={o} />)}</Group>
      <Group title="Theme">{f.theme.map((o) => <Check key={o.value} k="theme" o={o} />)}</Group>
      <Group title="Artist">{f.artist.map((o) => <Check key={o.value} k="artist" o={o} />)}</Group>
      <Group title="Price (₹)" open>
        <div className="flex items-center gap-2"><input aria-label="Minimum price" inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} placeholder="Min" className="box-field !py-2" /><span>–</span><input aria-label="Maximum price" inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} placeholder="Max" className="box-field !py-2" /></div>
        <button className="btn btn-ghost !py-1.5 text-[12px]" onClick={() => set({ min: min || null, max: max || null })}>Apply</button>
      </Group>
      <Group title="Size">{SIZE.map((o) => <Check key={o.value} k="size" o={o} />)}</Group>
      <Group title="Orientation">{f.orientation.map((o) => <Check key={o.value} k="orientation" o={o} label={o.value[0].toUpperCase() + o.value.slice(1)} />)}</Group>
      <Group title="Dominant colour">{f.color.map((o) => <Check key={o.value} k="color" o={o} />)}</Group>
      <Group title="Material">{f.material.map((o) => <Check key={o.value} k="material" o={o} />)}</Group>
      <Group title="More">
        {[["availability", "in-stock", "In stock now"], ["framing", "1", "Framing available"], ["rating", "4", "Rated 4★ and above"]].map(([k, v, l]) => (
          <label key={k} className="flex cursor-pointer items-center gap-2.5 text-[13.5px]"><input type="checkbox" className="h-4 w-4 accent-[#124F42]" checked={sp.get(k) === v} onChange={(e) => set({ [k]: e.target.checked ? v : null })} />{l}</label>
        ))}
        <p className="text-[11.5px] text-muted">Delivery: in-stock artworks ship within 2–4 working days; delivery estimates by PIN code on every artwork page.</p>
      </Group>
    </div>
  );
  return (
    <>
      <button className="btn btn-ghost mb-4 w-full lg:hidden" onClick={() => setOpen(true)}>Filters</button>
      <aside className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100svh-7rem)] lg:overflow-y-auto lg:pr-4" aria-label="Filters">{body}</aside>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[100] lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} aria-label="Close filters" tabIndex={-1} />
            <motion.div role="dialog" aria-modal="true" aria-label="Filters" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 300, damping: 34 }} className="absolute inset-x-0 bottom-0 max-h-[88svh] overflow-y-auto bg-ivory p-5">
              <div className="mb-2 flex items-center justify-between"><p className="font-serif text-2xl">Filters</p><button onClick={() => setOpen(false)} className="btn btn-green !py-2">Show results</button></div>
              {body}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
