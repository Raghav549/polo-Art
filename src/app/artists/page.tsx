import type { Metadata } from "next";
import Link from "next/link";
import { Artwork } from "@/components/Artwork";
import { PageHeader } from "@/components/PageHeader";
import { Reveal } from "@/components/motion";
import { getArtists } from "@/lib/data";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Mithila Artists — Directory", description: "Meet the Madhubani and Mithila artists whose hands paint the works on Polo Art.", alternates: { canonical: "/artists" } };

export default async function Artists() {
  const [list, s] = await Promise.all([getArtists(), getSettings()]);
  return (
    <>
      <PageHeader eyebrow="Artists" title="The *hands* behind the lines." intro="Every painting is credited to its artist. Profiles are managed by the studio and by approved artists themselves." crumbs={[["Home", "/"], ["Artists"]]} motif="peacock" />
      <div className="wrap pb-16">
        {list.some(({ a }) => a.isDemo) && <p className="mb-8 border-l-2 border-gold bg-cream/60 p-4 text-[13px] text-muted">The profiles below are <b>demonstration placeholders</b>, shown so you can preview the experience. Replace them with real artists in the admin dashboard.</p>}
        <div className="grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {list.map(({ a, count }, i) => (
            <Reveal key={a.id} delay={(i % 3) * 90}><Link href={`/artists/${a.slug}`} className="group block">
              <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-cream"><div className="w-[34%] transition-transform duration-700 group-hover:scale-110 group-hover:-rotate-3" style={{ filter: "drop-shadow(0 10px 10px rgba(80,40,10,.2))" }}><Artwork motif={a.motif} palette={a.palette} bare seed={i} /></div></div>
              <h2 className="mt-4 font-serif text-3xl">{a.name}</h2><p className="text-[12px] uppercase tracking-[.16em] text-terracotta">{a.specialty} · {a.region}</p><p className="mt-2 line-clamp-2 text-[13.5px] text-muted">{a.bio}</p><p className="mt-2 text-[12px] text-forest">{count} artworks →</p>
            </Link></Reveal>
          ))}
        </div>
        {list.length === 0 && <p className="py-20 text-center text-muted">Artist profiles are coming soon.</p>}
        {s.artistPortal && <div className="mt-16 bg-cream/60 p-8 text-center"><p className="font-serif text-3xl">Are you a Mithila artist?</p><p className="mt-1 text-muted">Apply to list your work on Polo Art.</p><Link href="/artist-portal" className="btn btn-green mt-4">Artist portal</Link></div>}
      </div>
    </>
  );
}
