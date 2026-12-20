import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { GiftCards } from "@/components/GiftCards";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = { title: "Polo Art Gift Cards", description: "Give the gift of Madhubani art with a Polo Art digital gift card, delivered by email.", alternates: { canonical: "/gift-cards" } };

export default async function GiftCardPage() {
  const rows = await db.select().from(products).where(eq(products.kind, "giftcard"));
  const cards = rows.filter((r) => r.status === "published").sort((a, b) => a.priceInr - b.priceInr).map((p) => ({ id: p.id, slug: p.slug, title: p.title, artist: null, artistSlug: null, kind: p.kind, style: p.style, theme: "", motif: p.motif, palette: p.palette, seed: p.seed, imageUrl: null, price: p.priceInr, compareAt: null, stock: p.stock, widthIn: 10, heightIn: 10, orientation: "square", signed: false, rating: 0, reviewCount: 0, isDemo: false, editionSize: null }));
  return (<><PageHeader eyebrow="Gift cards" title="Give a *painting’s* worth of choice." intro="A digital gift card is emailed the moment payment is confirmed and can be redeemed on any artwork at checkout." crumbs={[["Home", "/"], ["Gift cards"]]} motif="lotus" palette="mustard" /><div className="wrap pb-10"><GiftCards cards={cards} /></div></>);
}
