import Link from "next/link";
import type { ProductLite } from "@/lib/data";
import { ProductCard } from "../ProductCard";
import { Reveal } from "../motion";
import { toQuery, type SP } from "@/lib/params";

export function ProductGrid({ items, view = "grid" }: { items: ProductLite[]; view?: string }) {
  if (view === "editorial") {
    const spans = ["lg:col-span-7", "lg:col-span-5 lg:mt-24", "lg:col-span-4", "lg:col-span-4 lg:mt-16", "lg:col-span-4 lg:mt-6", "lg:col-span-5", "lg:col-span-7 lg:mt-20"];
    return (
      <ul className="grid grid-cols-2 gap-x-5 gap-y-12 lg:grid-cols-12 lg:gap-x-8">
        {items.map((p, i) => <li key={p.id} className={`col-span-2 sm:col-span-1 ${spans[i % spans.length]}`}><Reveal><ProductCard p={p} ratio={i % 7 === 0 || i % 7 === 6 ? "aspect-[5/4]" : "aspect-[4/5]"} /></Reveal></li>)}
      </ul>
    );
  }
  return <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-3 xl:gap-x-8">{items.map((p, i) => <li key={p.id}><Reveal delay={(i % 3) * 80}><ProductCard p={p} /></Reveal></li>)}</ul>;
}

export function Pager({ total, page, pageSize, sp, base }: { total: number; page: number; pageSize: number; sp: SP; base: string }) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  const href = (n: number) => `${base}?${toQuery(sp, { page: n === 1 ? null : String(n) })}`;
  return (
    <nav aria-label="Pagination" className="mt-14 flex items-center justify-center gap-2 text-[13px]">
      {page > 1 && <Link href={href(page - 1)} className="btn btn-ghost !py-2" rel="prev">← Previous</Link>}
      {Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1).map((n, i, a) => (
        <span key={n} className="flex items-center gap-2">{i > 0 && a[i - 1] !== n - 1 && <span>…</span>}<Link href={href(n)} aria-current={n === page ? "page" : undefined} className={`grid h-9 w-9 place-items-center rounded-full ${n === page ? "bg-forest text-white" : "hover:bg-cream"}`}>{n}</Link></span>
      ))}
      {page < pages && <Link href={href(page + 1)} className="btn btn-ghost !py-2" rel="next">Next →</Link>}
    </nav>
  );
}
