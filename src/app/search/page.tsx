import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { Pager, ProductGrid } from "@/components/shop/Grid";
import { listProducts, logSearch, suggestTerm } from "@/lib/data";
import type { SP } from "@/lib/params";

export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };

export default async function Search({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = ((Array.isArray(sp.q) ? sp.q[0] : sp.q) || "").trim().slice(0, 80);
  const page = Math.max(1, parseInt((Array.isArray(sp.page) ? sp.page[0] : sp.page) || "1", 10) || 1);
  let { items, total } = q ? await listProducts({ q, page, pageSize: 12 }) : { items: [], total: 0 };
  let corrected: string | null = null;
  if (q && !total) {
    corrected = await suggestTerm(q);
    if (corrected) ({ items, total } = await listProducts({ q: corrected, page, pageSize: 12 }));
  }
  if (q && page === 1) await logSearch(q);
  return (
    <>
      <PageHeader eyebrow="Search" title={q ? `Results for *“${q}”*` : "Search the *gallery*"} intro={q ? `${total} artwork${total === 1 ? "" : "s"} found.` : "Search by title, style, theme, colour or artist."} crumbs={[["Home", "/"], ["Search"]]} motif="fish" palette="indigo" />
      <div className="wrap pb-10">
        {corrected && <p className="mb-6 text-[14px]">No exact matches for “{q}”. Showing results for <Link className="underline" href={`/search?q=${encodeURIComponent(corrected)}`}>{corrected}</Link>.</p>}
        {q && total === 0 ? <div className="py-16 text-center"><p className="font-serif text-4xl">We couldn’t find “{q}”</p><p className="mt-2 text-muted">Try “fish”, “peacock”, “Kohbar”, or browse everything.</p><Link href="/shop" className="btn btn-green mt-6">Browse the gallery</Link></div> : <ProductGrid items={items} />}
        <Pager total={total} page={page} pageSize={12} sp={sp} base="/search" />
      </div>
    </>
  );
}
