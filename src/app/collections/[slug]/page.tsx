import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { Pager, ProductGrid } from "@/components/shop/Grid";
import { getCollection, listProducts } from "@/lib/data";
import type { SP } from "@/lib/params";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const c = await getCollection((await params).slug);
  if (!c) return {};
  return { title: `${c.name} Madhubani Paintings`, description: c.description.slice(0, 158), alternates: { canonical: `/collections/${c.slug}` } };
}

export default async function CollectionPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<SP> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const c = await getCollection(slug);
  if (!c) notFound();
  const page = Math.max(1, parseInt((Array.isArray(sp.page) ? sp.page[0] : sp.page) || "1", 10) || 1);
  const sort = (Array.isArray(sp.sort) ? sp.sort[0] : sp.sort) || "newest";
  const { items, total } = await listProducts({ collection: slug, page, pageSize: 12, sort });
  return (
    <>
      <PageHeader eyebrow={c.kind === "style" ? "Painting style" : "Theme"} title={c.name.includes(" ") ? c.name.replace(/(\S+)$/, "*$1*") + "." : `*${c.name}*.`} intro={c.description} crumbs={[["Home", "/"], ["Collections", "/collections"], [c.name]]} motif={c.motif} palette={c.palette} />
      <div className="wrap pb-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-y border-ink/10 py-3 text-[13px]">
          <p>{total} artwork{total === 1 ? "" : "s"} · <i className="font-serif text-base">{c.tagline}</i></p>
          <div className="flex items-center gap-4">{[["newest", "Newest"], ["price-asc", "Price ↑"], ["price-desc", "Price ↓"], ["popular", "Popular"]].map(([v, l]) => <Link key={v} href={`/collections/${slug}?sort=${v}`} className={`link-u ${sort === v ? "on" : ""}`}>{l}</Link>)}<Link href={`/shop?collection=${slug}`} className="btn btn-ghost !py-1.5">Refine with filters</Link></div>
        </div>
        {items.length ? <ProductGrid items={items} /> : <div className="py-20 text-center"><p className="font-serif text-4xl">This collection is being curated</p><Link href="/shop" className="btn btn-green mt-6">Browse all artworks</Link></div>}
        <Pager total={total} page={page} pageSize={12} sp={sp} base={`/collections/${slug}`} />
      </div>
    </>
  );
}
