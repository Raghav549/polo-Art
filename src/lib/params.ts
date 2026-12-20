import type { ListOpts } from "./data";

export type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";
const arr = (v: string | string[] | undefined) => one(v).split(",").map((s) => s.trim()).filter(Boolean);

export function parseOpts(sp: SP, pageSize = 12): ListOpts {
  const num = (k: string) => { const n = parseInt(one(sp[k]), 10); return Number.isFinite(n) && n > 0 ? n : undefined; };
  return {
    q: one(sp.q) || undefined, kind: arr(sp.kind), style: arr(sp.style), theme: arr(sp.theme), artist: arr(sp.artist), color: arr(sp.color),
    orientation: arr(sp.orientation), material: arr(sp.material), size: arr(sp.size), room: one(sp.room) || undefined, collection: one(sp.collection) || undefined,
    min: num("min"), max: num("max"), availability: one(sp.availability) || undefined, framing: one(sp.framing) === "1", rating: num("rating"),
    sort: one(sp.sort) || "newest", page: num("page") || 1, pageSize, featured: one(sp.featured) === "1", collectors: one(sp.collectors) === "1", limited: one(sp.limited) === "1",
  };
}

export const FILTER_KEYS = ["q", "kind", "style", "theme", "artist", "color", "orientation", "material", "size", "room", "collection", "min", "max", "availability", "framing", "rating", "featured", "collectors", "limited"];

export function toQuery(sp: SP, patch: Record<string, string | null> = {}) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) { const s = one(v); if (s) p.set(k, s); }
  for (const [k, v] of Object.entries(patch)) { if (v === null || v === "") p.delete(k); else p.set(k, v); }
  return p.toString();
}
