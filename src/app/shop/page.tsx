import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/PageHeader";
import { ProductGrid, Pager } from "@/components/shop/Grid";
import { ActiveChips, ShopFilters, SortAndView } from "@/components/shop/ShopFilters";
import { getFacets, listProducts } from "@/lib/data";
import { parseOpts, type SP } from "@/lib/params";

export const metadata: Metadata = {
  title: "Shop Madhubani Paintings Online",
  description: "Browse original Madhubani and Mithila paintings, fine-art prints and reproductions. Filter by style, theme, artist, size, colour and price.",
  alternates: { canonical: "/shop" },
};

export default async function Shop({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const opts = parseOpts(sp);
  const [{ items, total }, f] = await Promise.all([listProducts(opts), getFacets()]);
  const view = (Array.isArray(sp.view) ? sp.view[0] : sp.view) || "grid";
  const title = opts.kind?.length === 1 && opts.kind[0] === "original" ? "Original *Paintings*" : opts.room ? `Art for the *${opts.room.replace(/-/g, " ")}*` : "The *Gallery*";
  return (
    <>
      <PageHeader eyebrow="Shop" title={title} intro="Every artwork states what it is — original, print or reproduction — along with its artist, materials and size. Originals are exactly one of a kind." crumbs={[["Home", "/"], ["Shop"]]} motif="peacock" />
      <div className="wrap grid gap-10 pb-10 lg:grid-cols-[17rem_1fr]">
        <Suspense><ShopFilters f={{ ...f, artist: f.artist.map((a) => ({ value: a.value, label: a.label, n: a.n })) }} /></Suspense>
        <div>
          <Suspense><SortAndView total={total} /><ActiveChips artists={f.artist.map((a) => ({ value: a.value, label: a.label }))} /></Suspense>
          {items.length === 0 ? (
            <div className="grid place-items-center py-24 text-center"><div><p className="font-serif text-4xl">Nothing matches just yet</p><p className="mx-auto mt-2 max-w-sm text-muted">Loosen a filter or explore a collection — new paintings arrive from the studio regularly.</p><div className="mt-6 flex justify-center gap-3"><Link href="/shop" className="btn btn-green">Clear filters</Link><Link href="/collections" className="btn btn-ghost">Browse collections</Link></div></div></div>
          ) : <ProductGrid items={items} view={view} />}
          <Pager total={total} page={opts.page || 1} pageSize={opts.pageSize || 12} sp={sp} base="/shop" />
        </div>
      </div>
    </>
  );
}
