import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { Artwork } from "@/components/Artwork";
import { PageHeader } from "@/components/PageHeader";
import { Rail } from "@/components/home/Sections";
import { listProducts } from "@/lib/data";
import { dateLabel, SITE_URL } from "@/lib/format";

async function load(slug: string) { const [p] = await db.select().from(posts).where(eq(posts.slug, slug)); return p && p.status === "published" ? p : null; }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await load((await params).slug);
  return p ? { title: p.title, description: p.excerpt, alternates: { canonical: `/journal/${p.slug}` }, openGraph: { type: "article", title: p.title, description: p.excerpt } } : {};
}

export default async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const p = await load((await params).slug);
  if (!p) notFound();
  const { items } = await listProducts({ pageSize: 8, featured: true });
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: p.title, description: p.excerpt, datePublished: p.publishedAt.toISOString(), author: { "@type": "Organization", name: "Polo Art" }, publisher: { "@type": "Organization", name: "Polo Art" }, mainEntityOfPage: `${SITE_URL}/journal/${p.slug}` };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <PageHeader eyebrow={`${p.category} · ${dateLabel(p.publishedAt)}`} title={p.title} intro={p.excerpt} crumbs={[["Home", "/"], ["Journal", "/journal"], [p.title]]} motif={p.motif} palette={p.palette} />
      <div className="wrap grid gap-12 pb-10 lg:grid-cols-12">
        <article className="prose-art text-[16.5px] lg:col-span-8">{p.body.split("\n\n").map((t, i) => <p key={i} className={i === 0 ? "first-letter:float-left first-letter:mr-3 first-letter:font-serif first-letter:text-7xl first-letter:leading-[.8] first-letter:text-vermilion" : ""}>{t}</p>)}</article>
        <aside className="lg:col-span-4"><div className="sticky top-28 space-y-5 bg-cream/60 p-6 text-center"><div className="mx-auto w-36"><Artwork motif={p.motif} palette={p.palette} bare /></div><p className="font-serif text-2xl">See it in the gallery</p><Link href="/shop" className="btn btn-green">Shop paintings</Link><p className="text-[12.5px] text-muted">Keep reading: <Link className="underline" href="/art-techniques">Art techniques</Link> · <Link className="underline" href="/authenticity">Authenticity</Link></p></div></aside>
      </div>
      <Rail id="jr" eyebrow="From the gallery" title="Featured *artworks*" items={items} href="/shop" />
    </>
  );
}
