import "server-only";
import { and, asc, desc, eq, gte, ilike, inArray, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { databaseRecentlyUnavailable, db, noteDatabaseFailure, noteDatabaseSuccess } from "@/db";
import { artists, collections, orders, productCollections, products, reviews, searches, users, gallery, posts } from "@/db/schema";

export type ProductLite = {
  id: number; slug: string; title: string; artist: string | null; artistSlug: string | null; kind: string; style: string; theme: string;
  motif: string; palette: string; seed: number; imageUrl: string | null; price: number; compareAt: number | null; stock: number;
  widthIn: number; heightIn: number; orientation: string; signed: boolean; rating: number; reviewCount: number; isDemo: boolean; editionSize: number | null;
};

const LIVE = "('paid','confirmed','processing','shipped','delivered')";
export const visible = () => and(eq(products.status, "published"), or(isNull(products.publishAt), lte(products.publishAt, new Date())), sql`${products.kind} <> 'giftcard'`);

const liteCols = () => ({
  id: products.id, slug: products.slug, title: products.title, artist: artists.name, artistSlug: artists.slug, kind: products.kind,
  style: products.style, theme: products.theme, motif: products.motif, palette: products.palette, seed: products.seed, imageUrl: products.imageUrl,
  price: products.priceInr, compareAt: products.compareAtInr, stock: products.stock, widthIn: products.widthIn, heightIn: products.heightIn,
  orientation: products.orientation, signed: products.signed, isDemo: products.isDemo, editionSize: products.editionSize,
  rating: sql<number>`coalesce((select avg(r.rating)::float from reviews r where r.product_id = ${products.id} and r.status = 'approved'), 0)`,
  reviewCount: sql<number>`(select count(*)::int from reviews r where r.product_id = ${products.id} and r.status = 'approved')`,
});

export type ListOpts = {
  q?: string; kind?: string[]; style?: string[]; theme?: string[]; artist?: string[]; color?: string[]; orientation?: string[]; material?: string[];
  size?: string[]; room?: string; collection?: string; min?: number; max?: number; availability?: string; framing?: boolean; originalOnly?: boolean;
  rating?: number; sort?: string; page?: number; pageSize?: number; ids?: number[]; featured?: boolean; collectors?: boolean; limited?: boolean; budgetMax?: number;
};

async function listProductsUnsafe(o: ListOpts = {}): Promise<{ items: ProductLite[]; total: number }> {
  const conds: (SQL | undefined)[] = [visible()];
  if (o.ids) conds.push(o.ids.length ? inArray(products.id, o.ids) : sql`false`);
  if (o.q) {
    const t = `%${o.q.replace(/[%_]/g, "")}%`;
    conds.push(or(ilike(products.title, t), ilike(products.style, t), ilike(products.theme, t), ilike(products.motif, t), ilike(products.description, t), ilike(artists.name, t), ilike(products.dominantColor, t)));
  }
  if (o.kind?.length) conds.push(inArray(products.kind, o.kind));
  if (o.style?.length) conds.push(inArray(products.style, o.style));
  if (o.theme?.length) conds.push(inArray(products.theme, o.theme));
  if (o.artist?.length) conds.push(inArray(artists.slug, o.artist));
  if (o.color?.length) conds.push(inArray(products.dominantColor, o.color));
  if (o.orientation?.length) conds.push(inArray(products.orientation, o.orientation));
  if (o.material?.length) conds.push(inArray(products.material, o.material));
  if (o.size?.length) {
    const parts = o.size.map((s) => s === "small" ? sql`greatest(${products.widthIn}, ${products.heightIn}) <= 14` : s === "medium" ? sql`greatest(${products.widthIn}, ${products.heightIn}) between 14.01 and 26` : sql`greatest(${products.widthIn}, ${products.heightIn}) > 26`);
    conds.push(or(...parts));
  }
  if (o.room) conds.push(ilike(products.rooms, `%${o.room}%`));
  if (o.collection) conds.push(sql`${products.id} in (select pc.product_id from product_collections pc join collections c on c.id = pc.collection_id where c.slug = ${o.collection})`);
  if (o.min) conds.push(gte(products.priceInr, o.min));
  if (o.max) conds.push(lte(products.priceInr, o.max));
  if (o.budgetMax) conds.push(lte(products.priceInr, o.budgetMax));
  if (o.availability === "in-stock") conds.push(sql`${products.stock} > 0`);
  if (o.framing) conds.push(eq(products.framingAvailable, true));
  if (o.originalOnly) conds.push(eq(products.kind, "original"));
  if (o.featured) conds.push(eq(products.featured, true));
  if (o.collectors) conds.push(eq(products.collectors, true));
  if (o.limited) conds.push(sql`${products.editionSize} is not null`);
  if (o.rating) conds.push(sql`coalesce((select avg(r.rating) from reviews r where r.product_id = ${products.id} and r.status='approved'),0) >= ${o.rating}`);
  const where = and(...conds);
  const order =
    o.sort === "price-asc" ? [asc(products.priceInr)] :
    o.sort === "price-desc" ? [desc(products.priceInr)] :
    o.sort === "title" ? [asc(products.title)] :
    o.sort === "popular" ? [desc(sql`(select coalesce(sum(oi.qty),0) from order_items oi join orders od on od.id = oi.order_id where oi.product_id = ${products.id} and od.status in ${sql.raw(LIVE)})`), desc(products.featured), desc(products.createdAt)] :
    [desc(products.createdAt), desc(products.id)];
  const pageSize = o.pageSize ?? 12;
  const page = Math.max(1, o.page ?? 1);
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(products).leftJoin(artists, eq(artists.id, products.artistId)).where(where);
  const items = await db.select(liteCols()).from(products).leftJoin(artists, eq(artists.id, products.artistId)).where(where).orderBy(...order).limit(pageSize).offset((page - 1) * pageSize);
  return { items, total: n };
}

async function getBestsellersUnsafe(limit = 8): Promise<ProductLite[]> {
  const sold = await db.execute<{ product_id: number; n: number }>(sql`select oi.product_id, sum(oi.qty)::int as n from order_items oi join orders o on o.id = oi.order_id where o.status in ('paid','confirmed','processing','shipped','delivered') and oi.product_id is not null group by oi.product_id order by n desc limit ${limit}`);
  const ids = sold.rows.map((r) => r.product_id);
  const real = ids.length ? (await listProducts({ ids, pageSize: limit })).items : [];
  real.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  if (real.length >= limit) return real;
  // Until enough real sales exist, fill with the editor's featured picks.
  const fill = (await listProducts({ featured: true, pageSize: limit + real.length })).items.filter((p) => !ids.includes(p.id));
  return [...real, ...fill].slice(0, limit);
}

async function getProductUnsafe(slug: string) {
  const rows = await db.select({ p: products, artist: artists }).from(products).leftJoin(artists, eq(artists.id, products.artistId)).where(and(eq(products.slug, slug), or(eq(products.status, "published"), eq(products.status, "archived")))).limit(1);
  return rows[0] || null;
}

async function getFacetsUnsafe() {
  const rows = await db.select({
    style: products.style, theme: products.theme, color: products.dominantColor, material: products.material, orientation: products.orientation, kind: products.kind, artist: artists.name, artistSlug: artists.slug,
  }).from(products).leftJoin(artists, eq(artists.id, products.artistId)).where(visible());
  const count = (k: "style" | "theme" | "color" | "material" | "orientation" | "kind") => {
    const m = new Map<string, number>();
    for (const r of rows) if (r[k]) m.set(r[k], (m.get(r[k]) || 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([value, n]) => ({ value, n }));
  };
  const am = new Map<string, { value: string; label: string; n: number }>();
  for (const r of rows) if (r.artistSlug) { const e = am.get(r.artistSlug) || { value: r.artistSlug, label: r.artist || "", n: 0 }; e.n++; am.set(r.artistSlug, e); }
  return { style: count("style"), theme: count("theme"), color: count("color"), material: count("material"), orientation: count("orientation"), kind: count("kind"), artist: [...am.values()] };
}

async function getCollectionsUnsafe() {
  const cols = await db.select().from(collections).orderBy(asc(collections.sortOrder), asc(collections.name));
  const counts = await db.execute<{ collection_id: number; n: number }>(sql`select pc.collection_id, count(*)::int as n from product_collections pc join products p on p.id = pc.product_id where p.status = 'published' group by pc.collection_id`);
  const m = new Map(counts.rows.map((r) => [r.collection_id, r.n]));
  return cols.map((c) => ({ ...c, count: m.get(c.id) || 0 }));
}

async function getCollectionUnsafe(slug: string) {
  const [c] = await db.select().from(collections).where(eq(collections.slug, slug)).limit(1);
  return c || null;
}

async function getArtistsUnsafe() {
  return db.select({ a: artists, count: sql<number>`(select count(*)::int from products p where p.artist_id = ${artists.id} and p.status='published')` }).from(artists).where(eq(artists.active, true)).orderBy(asc(artists.name));
}

async function getStatsUnsafe() {
  const [a] = await db.select({ n: sql<number>`count(*)::int` }).from(products).where(and(visible(), sql`${products.stock} > 0`));
  const [ar] = await db.select({ n: sql<number>`count(*)::int` }).from(artists).where(eq(artists.active, true));
  const [c] = await db.select({ n: sql<number>`count(*)::int` }).from(collections);
  const [o] = await db.select({ n: sql<number>`count(*)::int` }).from(orders).where(inArray(orders.status, ["delivered"]));
  const [r] = await db.select({ n: sql<number>`count(*)::int`, avg: sql<number>`coalesce(avg(rating)::float,0)` }).from(reviews).where(eq(reviews.status, "approved"));
  const [cu] = await db.select({ n: sql<number>`count(*)::int` }).from(users).where(eq(users.role, "customer"));
  return { artworks: a.n, artists: ar.n, collections: c.n, delivered: o.n, reviews: r.n, avgRating: r.avg, customers: cu.n };
}

async function getReviewsUnsafe(productId: number, sort = "recent") {
  const order = sort === "helpful" ? desc(reviews.helpful) : sort === "high" ? desc(reviews.rating) : sort === "low" ? asc(reviews.rating) : desc(reviews.createdAt);
  return db.select({ r: reviews, name: users.name }).from(reviews).innerJoin(users, eq(users.id, reviews.userId)).where(and(eq(reviews.productId, productId), eq(reviews.status, "approved"))).orderBy(order);
}

async function getSiteReviewsUnsafe(limit = 8) {
  return db.select({ r: reviews, name: users.name, product: products.title, slug: products.slug }).from(reviews).innerJoin(users, eq(users.id, reviews.userId)).innerJoin(products, eq(products.id, reviews.productId)).where(and(eq(reviews.status, "approved"), gte(reviews.rating, 4))).orderBy(desc(reviews.helpful), desc(reviews.createdAt)).limit(limit);
}

async function trendingSearchesUnsafe(limit = 6) {
  const rows = await db.execute<{ term: string; n: number }>(sql`select lower(term) as term, count(*)::int as n from searches where created_at > now() - interval '30 days' group by lower(term) order by n desc limit ${limit}`);
  return rows.rows.map((r) => r.term);
}

async function logSearchUnsafe(term: string) {
  const t = term.trim().toLowerCase().slice(0, 60);
  if (t.length >= 3) await db.insert(searches).values({ term: t });
}

async function getGalleryUnsafe() {
  return db.select({ g: gallery, slug: products.slug, title: products.title, price: products.priceInr }).from(gallery).leftJoin(products, eq(products.id, gallery.productId)).orderBy(asc(gallery.sortOrder));
}

async function getPostsUnsafe(limit = 20) {
  return db.select().from(posts).where(eq(posts.status, "published")).orderBy(desc(posts.publishedAt)).limit(limit);
}

async function getCollectionIdsForProductUnsafe(productId: number) {
  const rows = await db.select({ c: collections }).from(productCollections).innerJoin(collections, eq(collections.id, productCollections.collectionId)).where(eq(productCollections.productId, productId));
  return rows.map((r) => r.c);
}

// Levenshtein for typo tolerant suggestions
function lev(a: string, b: string) {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

async function suggestTermUnsafe(q: string) {
  const words = new Set<string>();
  const rows = await db.select({ t: products.title, s: products.style, th: products.theme, m: products.motif }).from(products).where(visible());
  for (const r of rows) for (const w of `${r.t} ${r.s} ${r.th} ${r.m}`.toLowerCase().split(/[^a-z]+/)) if (w.length > 3) words.add(w);
  let best = "", bd = 3;
  for (const w of words) { const d = lev(q.toLowerCase(), w); if (d < bd) { bd = d; best = w; } }
  return best || null;
}


/* -------------------------------------------------------------------------- */
/*  Fail-soft read layer                                                      */
/* -------------------------------------------------------------------------- */
/*
 * Public reads must never take a page down. Before this layer existed, a missing
 * or unreachable database made the root layout throw, and an error inside the
 * root layout cannot be caught by app/error.tsx — Next.js answered with a bare
 * `__next_error__` document (the "This page couldn't load" screen on Vercel).
 * Every read now degrades to an empty result, records the failure, and logs it
 * at most once a minute per query so serverless logs stay readable.
 */

const loggedAt = new Map<string, number>();

async function safeRead<T>(label: string, fallback: T, run: () => Promise<T>): Promise<T> {
  // Known outage: answer immediately instead of queueing another doomed query.
  if (databaseRecentlyUnavailable()) return fallback;
  try {
    const result = await run();
    noteDatabaseSuccess();
    return result;
  } catch (error) {
    noteDatabaseFailure(error);
    const now = Date.now();
    const last = loggedAt.get(label) ?? 0;
    if (now - last > 60_000) {
      loggedAt.set(label, now);
      console.error(`[data] ${label} failed, serving an empty result:`, error instanceof Error ? error.message : error);
    }
    return fallback;
  }
}

const EMPTY_FACETS = { style: [], theme: [], color: [], material: [], orientation: [], kind: [], artist: [] } as Awaited<ReturnType<typeof getFacetsUnsafe>>;
const EMPTY_STATS = { artworks: 0, artists: 0, collections: 0, delivered: 0, reviews: 0, avgRating: 0, customers: 0 };

export function listProducts(o: ListOpts = {}): Promise<{ items: ProductLite[]; total: number }> {
  return safeRead("listProducts", { items: [], total: 0 }, () => listProductsUnsafe(o));
}
export function getBestsellers(limit = 8): Promise<ProductLite[]> {
  return safeRead("getBestsellers", [], () => getBestsellersUnsafe(limit));
}
export function getProduct(slug: string): Promise<Awaited<ReturnType<typeof getProductUnsafe>> | null> {
  return safeRead<Awaited<ReturnType<typeof getProductUnsafe>> | null>("getProduct", null, () => getProductUnsafe(slug));
}
export function getFacets(): ReturnType<typeof getFacetsUnsafe> {
  return safeRead("getFacets", EMPTY_FACETS, () => getFacetsUnsafe());
}
export function getCollections(): ReturnType<typeof getCollectionsUnsafe> {
  return safeRead("getCollections", [], () => getCollectionsUnsafe());
}
export function getCollection(slug: string): Promise<Awaited<ReturnType<typeof getCollectionUnsafe>> | null> {
  return safeRead<Awaited<ReturnType<typeof getCollectionUnsafe>> | null>("getCollection", null, () => getCollectionUnsafe(slug));
}
export function getArtists(): ReturnType<typeof getArtistsUnsafe> {
  return safeRead("getArtists", [], () => getArtistsUnsafe());
}
export function getStats(): Promise<typeof EMPTY_STATS> {
  return safeRead("getStats", EMPTY_STATS, () => getStatsUnsafe());
}
export function getReviews(productId: number, sort = "recent"): ReturnType<typeof getReviewsUnsafe> {
  return safeRead("getReviews", [], () => getReviewsUnsafe(productId, sort));
}
export function getSiteReviews(limit = 8): ReturnType<typeof getSiteReviewsUnsafe> {
  return safeRead("getSiteReviews", [], () => getSiteReviewsUnsafe(limit));
}
export function trendingSearches(limit = 6): Promise<string[]> {
  return safeRead("trendingSearches", [], () => trendingSearchesUnsafe(limit));
}
export function logSearch(term: string): Promise<void> {
  return safeRead<void>("logSearch", undefined, () => logSearchUnsafe(term));
}
export function getGallery(): ReturnType<typeof getGalleryUnsafe> {
  return safeRead("getGallery", [], () => getGalleryUnsafe());
}
export function getPosts(limit = 20): ReturnType<typeof getPostsUnsafe> {
  return safeRead("getPosts", [], () => getPostsUnsafe(limit));
}
export function getCollectionIdsForProduct(productId: number): ReturnType<typeof getCollectionIdsForProductUnsafe> {
  return safeRead("getCollectionIdsForProduct", [], () => getCollectionIdsForProductUnsafe(productId));
}
export function suggestTerm(q: string): Promise<string | null> {
  return safeRead("suggestTerm", null, () => suggestTermUnsafe(q));
}
