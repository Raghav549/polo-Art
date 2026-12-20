import Link from "next/link";
import { desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { artists, products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { inr } from "@/lib/format";
import { importProducts, productAction } from "../actions";

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requireAdmin("catalog");
  const { q, status } = await searchParams;
  const rows = await db.select({ p: products, a: artists.name }).from(products).leftJoin(artists, eq(artists.id, products.artistId)).where(q ? or(ilike(products.title, `%${q}%`), ilike(products.sku, `%${q}%`)) : status ? eq(products.status, status) : undefined).orderBy(desc(products.createdAt)).limit(200);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-serif text-4xl">Products</h1><div className="flex gap-2"><a className="btn btn-ghost !py-2" href="/admin/export?type=products">Export CSV</a><Link className="btn btn-green !py-2" href="/admin/products/new">+ New product</Link></div></div>
      <form className="flex flex-wrap gap-2"><input name="q" defaultValue={q} placeholder="Search title or SKU" className="box-field max-w-xs !py-2" /><select name="status" defaultValue={status} className="box-field max-w-40 !py-2"><option value="">Any status</option><option>published</option><option>draft</option><option>archived</option></select><button className="btn btn-ghost !py-2">Filter</button></form>
      <div className="overflow-x-auto bg-white shadow-sm"><table className="w-full text-left"><thead className="border-b border-ink/10 text-[11px] uppercase tracking-widest text-muted"><tr><th className="p-3">Title</th><th>SKU</th><th>Type</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead>
        <tbody>{rows.map(({ p, a }) => <tr key={p.id} className="border-b border-ink/5"><td className="p-3"><Link className="font-medium underline-offset-2 hover:underline" href={`/admin/products/${p.id}`}>{p.title}</Link>{p.isDemo && <span className="badge ml-2">demo</span>}<br /><span className="text-[12px] text-muted">{a}</span></td><td>{p.sku}</td><td>{p.kind}</td><td>{inr(p.priceInr)}</td><td className={p.stock === 0 ? "text-vermilion" : ""}>{p.stock}</td><td><span className="badge">{p.status}</span></td>
          <td className="whitespace-nowrap p-3 text-right">{(["duplicate", "archive", "delete"] as const).map((op) => <form key={op} action={productAction} className="inline"><input type="hidden" name="id" value={p.id} /><input type="hidden" name="op" value={op} /><button className="ml-3 text-[12px] underline">{op === "archive" && p.status === "archived" ? "unarchive" : op}</button></form>)}</td></tr>)}</tbody></table></div>
      <details className="bg-white p-5 shadow-sm"><summary className="cursor-pointer font-medium">Bulk import (CSV)</summary><form action={importProducts} className="mt-3 space-y-3"><p className="text-[12px] text-muted">Header row: title,priceInr,kind,style,theme,motif,palette,widthIn,heightIn,stock,sku,description,imageUrl. Imported products are created as drafts.</p><textarea name="csv" rows={6} className="box-field font-mono text-[12px]" placeholder="title,priceInr,kind,widthIn,heightIn&#10;Monsoon Fish,9800,original,16,20" /><button className="btn btn-green !py-2">Import</button></form></details>
    </div>
  );
}
