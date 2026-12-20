import type { Metadata } from "next";
import { PageHeader } from "@/components/PageHeader";
import { Discover } from "@/components/home/Sections2";
import { getFacets } from "@/lib/data";

export const metadata: Metadata = { title: "Shop Madhubani Art by Room, Colour, Size & Budget", description: "Find Madhubani paintings by room, colour, size, theme, artist, budget and style.", alternates: { canonical: "/discover" } };

export default async function DiscoverPage() {
  const f = await getFacets();
  return (<><PageHeader eyebrow="Discover" title="Art for every *wall.*" intro="Shop by room, colour, size, theme, artist, budget or art style — or let us curate from your interests." crumbs={[["Home", "/"], ["Discover"]]} motif="tree" palette="forest" /><Discover f={f} /></>);
}
