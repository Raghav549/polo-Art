"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { ProductLite } from "@/lib/data";
import { QuickView } from "./QuickView";
import { CartDrawer } from "./CartDrawer";

export type CartItem = {
  id: number; slug: string; title: string; artist: string | null; price: number; qty: number; framing: string; motif: string; palette: string;
  seed: number; orientation: string; imageUrl: string | null; kind: string; stock: number; saved?: boolean;
};
export type ShopUser = { id: number; name: string; email: string; role: string } | null;
export type ShopConfig = { framePrice: number; freeShipping: number; giftWrap: number };

type Ctx = {
  items: CartItem[]; count: number; subtotal: number; wish: number[]; user: ShopUser; config: ShopConfig;
  add: (p: ProductLite, framing?: string, qty?: number, open?: boolean) => void;
  remove: (id: number, framing: string) => void; setQty: (id: number, framing: string, qty: number) => void;
  setFraming: (id: number, from: string, to: string) => void; toggleSaved: (id: number, framing: string) => void; clear: () => void;
  toggleWish: (id: number) => void; cartOpen: boolean; setCartOpen: (b: boolean) => void;
  quick: string | null; openQuick: (slug: string | null) => void; toast: (m: string) => void;
  recent: number[]; pushRecent: (id: number) => void; linePrice: (i: CartItem) => number;
};
const C = createContext<Ctx | null>(null);
export const useShop = () => { const c = useContext(C); if (!c) throw new Error("ShopProvider missing"); return c; };

const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } };
const same = (a: CartItem, id: number, f: string) => a.id === id && a.framing === f;

export function toCartItem(p: ProductLite, framing: string, qty: number): CartItem {
  return { id: p.id, slug: p.slug, title: p.title, artist: p.artist, price: p.price, qty, framing, motif: p.motif, palette: p.palette, seed: p.seed, orientation: p.orientation, imageUrl: p.imageUrl, kind: p.kind, stock: p.stock };
}

export function Providers({ children, user, config }: { children: ReactNode; user: ShopUser; config: ShopConfig }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [wish, setWish] = useState<number[]>([]);
  const [recent, setRecent] = useState<number[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [quick, setQuick] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const ready = useRef(false);
  const synced = useRef(false);

  const toast = useCallback((m: string) => { setMsg(m); window.setTimeout(() => setMsg((x) => (x === m ? null : x)), 2600); }, []);

  useEffect(() => {
    setItems(read<CartItem[]>("polo.cart", []));
    setWish(read<number[]>("polo.wish", []));
    setRecent(read<number[]>("polo.recent", []));
    ready.current = true;
    if (user) {
      (async () => {
        try {
          const r = await fetch("/api/state");
          if (!r.ok) return;
          const s = (await r.json()) as { cart: { id: number; qty: number; framing: string }[]; wishlist: number[] };
          setWish((w) => [...new Set([...w, ...s.wishlist])]);
          const local = read<CartItem[]>("polo.cart", []);
          const missing = s.cart.filter((c) => !local.some((l) => same(l, c.id, c.framing)));
          if (missing.length) {
            const rr = await fetch(`/api/products?ids=${[...new Set(missing.map((m) => m.id))].join(",")}`);
            const lite = (await rr.json()) as { items: ProductLite[] };
            const add = missing.flatMap((m) => { const p = lite.items.find((x) => x.id === m.id); return p ? [toCartItem(p, m.framing, m.qty)] : []; });
            setItems((cur) => [...cur, ...add.filter((a) => !cur.some((c) => same(c, a.id, a.framing)))]);
          }
        } finally { synced.current = true; }
      })();
    }
  }, [user]);

  useEffect(() => { if (ready.current) localStorage.setItem("polo.cart", JSON.stringify(items)); }, [items]);
  useEffect(() => { if (ready.current) localStorage.setItem("polo.wish", JSON.stringify(wish)); }, [wish]);
  useEffect(() => { if (ready.current) localStorage.setItem("polo.recent", JSON.stringify(recent)); }, [recent]);
  useEffect(() => {
    if (!user || !synced.current) return;
    const t = window.setTimeout(() => {
      fetch("/api/state", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cart: items.map((i) => ({ id: i.id, qty: i.qty, framing: i.framing })), wishlist: wish }) }).catch(() => {});
    }, 700);
    return () => window.clearTimeout(t);
  }, [items, wish, user]);

  const add: Ctx["add"] = useCallback((p, framing = "none", qty = 1, open = true) => {
    if (p.stock < 1) { toast("This artwork is no longer available."); return; }
    setItems((cur) => {
      const ex = cur.find((c) => same(c, p.id, framing));
      const max = p.kind === "original" ? 1 : Math.min(p.stock, 10);
      if (ex) return cur.map((c) => (c === ex ? { ...c, qty: Math.min(max, c.qty + qty), saved: false } : c));
      return [...cur, toCartItem(p, framing, Math.min(max, qty))];
    });
    if (open) setCartOpen(true); else toast(`${p.title} added to your bag`);
  }, [toast]);
  const remove = useCallback((id: number, f: string) => setItems((c) => c.filter((i) => !same(i, id, f))), []);
  const setQty = useCallback((id: number, f: string, q: number) => setItems((c) => c.map((i) => (same(i, id, f) ? { ...i, qty: Math.max(1, Math.min(i.kind === "original" ? 1 : Math.min(i.stock, 10), q)) } : i))), []);
  const setFraming = useCallback((id: number, from: string, to: string) => setItems((c) => {
    const it = c.find((i) => same(i, id, from));
    if (!it) return c;
    const rest = c.filter((i) => i !== it);
    const ex = rest.find((i) => same(i, id, to));
    return ex ? rest : [...rest, { ...it, framing: to }];
  }), []);
  const toggleSaved = useCallback((id: number, f: string) => setItems((c) => c.map((i) => (same(i, id, f) ? { ...i, saved: !i.saved } : i))), []);
  const toggleWish = useCallback((id: number) => setWish((w) => { const on = w.includes(id); toast(on ? "Removed from wishlist" : "Saved to wishlist"); return on ? w.filter((x) => x !== id) : [...w, id]; }), [toast]);
  const pushRecent = useCallback((id: number) => setRecent((r) => [id, ...r.filter((x) => x !== id)].slice(0, 12)), []);
  const linePrice = useCallback((i: CartItem) => (i.price + (i.framing === "none" ? 0 : config.framePrice)) * i.qty, [config.framePrice]);

  const active = items.filter((i) => !i.saved);
  const value = useMemo<Ctx>(() => ({
    items, count: active.reduce((a, i) => a + i.qty, 0), subtotal: active.reduce((a, i) => a + linePrice(i), 0), wish, user, config,
    add, remove, setQty, setFraming, toggleSaved, clear: () => setItems((c) => c.filter((i) => i.saved)), toggleWish, cartOpen, setCartOpen, quick, openQuick: setQuick, toast, recent, pushRecent, linePrice,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [items, wish, user, config, cartOpen, quick, recent, add, remove, setQty, setFraming, toggleSaved, toggleWish, toast, pushRecent, linePrice]);

  return (
    <C.Provider value={value}>
      {children}
      <CartDrawer />
      <QuickView />
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[120] flex justify-center px-4">
        <AnimatePresence>
          {msg && <motion.div key={msg} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.25 }} className="rounded-full bg-ink px-5 py-2.5 text-[13px] text-ivory shadow-lg">{msg}</motion.div>}
        </AnimatePresence>
      </div>
    </C.Provider>
  );
}
