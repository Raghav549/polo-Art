import type { MetadataRoute } from "next";
import { db } from "@/db";
import { artists, collections, posts, products } from "@/db/schema";
import { eq } from "drizzle-orm";
import { SITE_URL } from "@/lib/format";
import { PAGES } from "@/lib/pages";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // A sitemap must never 500: when the database is unreachable we still publish
  // the static routes instead of failing the request.
  let p: { slug: string; d: Date }[] = [], c: { slug: string }[] = [], a: { slug: string }[] = [], j: { slug: string; d: Date }[] = [];
  try {
    [p, c, a, j] = await Promise.all([
      db.select({ slug: products.slug, d: products.createdAt }).from(products).where(eq(products.status, "published")),
      db.select({ slug: collections.slug }).from(collections), db.select({ slug: artists.slug }).from(artists).where(eq(artists.active, true)),
      db.select({ slug: posts.slug, d: posts.publishedAt }).from(posts).where(eq(posts.status, "published")),
    ]);
  } catch (error) {
    console.error("[sitemap] database unavailable, publishing static routes only:", error instanceof Error ? error.message : error);
  }
  const u = (path: string, priority = 0.6, d?: Date) => ({ url: `${SITE_URL}${path}`, lastModified: d, priority });
  return [
    u("/", 1), u("/shop", 0.9), u("/collections", 0.9), u("/artists", 0.7), u("/journal", 0.7), u("/custom-art", 0.7), u("/gift-cards", 0.5), u("/discover", 0.6), u("/room-preview", 0.6), u("/faqs", 0.5), u("/contact", 0.5),
    ...Object.keys(PAGES).map((s) => u(`/${s}`, 0.5)),
    ...p.filter((x) => !x.slug.startsWith("gift-card")).map((x) => u(`/artwork/${x.slug}`, 0.8, x.d)), ...c.map((x) => u(`/collections/${x.slug}`, 0.8)), ...a.map((x) => u(`/artists/${x.slug}`, 0.6)), ...j.map((x) => u(`/journal/${x.slug}`, 0.6, x.d)),
  ];
}
