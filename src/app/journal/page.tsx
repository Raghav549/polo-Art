import type { Metadata } from "next";
import Link from "next/link";
import { Artwork } from "@/components/Artwork";
import { PageHeader } from "@/components/PageHeader";
import { Reveal } from "@/components/motion";
import { getPosts } from "@/lib/data";
import { dateLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Journal — Madhubani Art Stories & Guides", description: "Articles on Madhubani and Mithila painting: history, styles, pigments, collecting guides and care.", alternates: { canonical: "/journal" } };

export default async function Journal() {
  const posts = await getPosts(30);
  return (
    <>
      <PageHeader eyebrow="Journal" title="Notes from *Mithila*" intro="History, technique, symbolism and practical guides for collectors." crumbs={[["Home", "/"], ["Journal"]]} motif="tree" palette="forest" />
      <div className="wrap grid gap-x-10 gap-y-14 pb-10 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((p, i) => (
          <Reveal key={p.id} delay={(i % 3) * 90}><Link href={`/journal/${p.slug}`} className="group block">
            <div className="grid aspect-[4/3] place-items-center overflow-hidden bg-cream"><div className="w-[36%] transition-transform duration-700 group-hover:scale-110 group-hover:rotate-2"><Artwork motif={p.motif} palette={p.palette} bare seed={i} /></div></div>
            <p className="eyebrow plain mt-4">{p.category} · {dateLabel(p.publishedAt)}</p><h2 className="mt-1 font-serif text-3xl leading-tight">{p.title}</h2><p className="mt-2 text-[14px] text-muted">{p.excerpt}</p>
          </Link></Reveal>
        ))}
      </div>
    </>
  );
}
