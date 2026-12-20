import type { Metadata } from "next";
import Link from "next/link";
import { Artwork } from "@/components/Artwork";
import { PageHeader } from "@/components/PageHeader";
import { Reveal } from "@/components/motion";
import { getCollections } from "@/lib/data";

export const metadata: Metadata = {
  title: "Madhubani Painting Collections — Styles & Themes",
  description: "Explore Madhubani painting collections by traditional style — Bharni, Kachni, Godna, Tantrik, Kohbar, Contemporary Mithila — and by theme.",
  alternates: { canonical: "/collections" },
};

export default async function Collections() {
  const cols = await getCollections();
  const styles = cols.filter((c) => c.kind === "style");
  const themes = cols.filter((c) => c.kind === "theme");
  return (
    <>
      <PageHeader eyebrow="Collections" title="Many *Expressions* of Mithila." intro="Browse by the visual language of the painting — or by the story it tells." crumbs={[["Home", "/"], ["Collections"]]} motif="kohbar" palette="burgundy" />
      <section className="wrap pb-16" aria-label="Painting styles">
        <h2 className="h-display h-md mb-8">By *style*</h2>
        <div className="grid border-t border-ink/10 sm:grid-cols-2 lg:grid-cols-3">
          {styles.map((c, i) => (
            <Reveal key={c.slug} delay={(i % 3) * 90}><Link href={`/collections/${c.slug}`} className="group flex gap-6 border-b border-ink/10 p-6 sm:border-r">
              <div className="w-28 shrink-0 transition-transform duration-700 group-hover:-rotate-3 group-hover:scale-110" style={{ filter: "drop-shadow(0 10px 10px rgba(80,40,10,.2))" }}><Artwork motif={c.motif} palette={c.palette} bare seed={i} /></div>
              <div><h3 className="font-serif text-3xl">{c.name}</h3><p className="text-[12.5px] text-terracotta">{c.tagline}</p><p className="mt-2 line-clamp-3 text-[13px] text-muted">{c.description}</p><p className="mt-2 text-[11px] uppercase tracking-widest text-forest">{c.count} artworks</p></div>
            </Link></Reveal>
          ))}
        </div>
      </section>
      <section className="bg-cream/60 py-16" aria-label="Themes"><div className="wrap">
        <h2 className="h-display h-md mb-8">By *theme*</h2>
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {themes.map((c, i) => (
            <Reveal key={c.slug} delay={(i % 4) * 70}><Link href={`/collections/${c.slug}`} className="group block">
              <div className="grid aspect-square place-items-center overflow-hidden" style={{ background: "linear-gradient(180deg,#F7F1E5,#F2E5C2)" }}><div className="w-[62%] transition-transform duration-700 group-hover:scale-110 group-hover:rotate-2"><Artwork motif={c.motif} palette={c.palette} bare seed={i + 3} /></div></div>
              <h3 className="mt-3 font-serif text-2xl">{c.name}</h3><p className="text-[12px] text-muted">{c.count} artworks · {c.tagline}</p>
            </Link></Reveal>
          ))}
        </div>
      </div></section>
    </>
  );
}
