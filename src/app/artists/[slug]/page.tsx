import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { artists } from "@/db/schema";
import { PageHeader } from "@/components/PageHeader";
import { ProductGrid } from "@/components/shop/Grid";
import { listProducts } from "@/lib/data";
import { SITE_URL } from "@/lib/format";

async function load(slug: string) {
  const [a] = await db.select().from(artists).where(eq(artists.slug, slug)).limit(1);
  return a;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = await load((await params).slug);
  if (!a) return {};
  return { title: `${a.name} — ${a.specialty} Artist`, description: a.bio.slice(0, 158), alternates: { canonical: `/artists/${a.slug}` } };
}

export default async function ArtistPage({ params }: { params: Promise<{ slug: string }> }) {
  const a = await load((await params).slug);
  if (!a || !a.active) notFound();
  const { items } = await listProducts({ artist: [a.slug], pageSize: 24 });
  const ld = { "@context": "https://schema.org", "@type": "Person", name: a.name, description: a.bio, url: `${SITE_URL}/artists/${a.slug}`, jobTitle: "Mithila painter", workLocation: a.region };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <PageHeader eyebrow={`${a.specialty} · ${a.region}`} title={a.name} intro={a.bio} crumbs={[["Home", "/"], ["Artists", "/artists"], [a.name]]} motif={a.motif} palette={a.palette} />
      <div className="wrap pb-10">
        {a.isDemo && <p className="mb-8 border-l-2 border-gold bg-cream/60 p-4 text-[13px] text-muted">Demonstration placeholder profile — not a real artist.</p>}
        <h2 className="h-display h-md mb-8">Available *works*</h2>
        {items.length ? <ProductGrid items={items} /> : <p className="py-12 text-muted">No works are listed at the moment.</p>}
      </div>
    </>
  );
}
