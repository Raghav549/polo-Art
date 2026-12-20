import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { artists, collections, productCollections, products } from "@/db/schema";
import { GalleryEditor } from "@/components/admin/GalleryEditor";
import { MOTIFS, PALETTE_NAMES } from "@/components/Artwork";
import { requireAdmin } from "@/lib/auth";
import { KIND_LABEL } from "@/lib/format";
import { saveProduct } from "../../actions";

const L = ({ t, children }: { t: string; children: React.ReactNode }) => <label className="block"><span className="lbl">{t}</span>{children}</label>;

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("catalog");
  const { id } = await params;
  const isNew = id === "new";
  const [p] = isNew ? [] : await db.select().from(products).where(eq(products.id, Number(id)));
  if (!isNew && !p) notFound();
  const [arts, cols, links] = await Promise.all([db.select().from(artists).orderBy(asc(artists.name)), db.select().from(collections).orderBy(asc(collections.name)), isNew ? [] : db.select().from(productCollections).where(eq(productCollections.productId, Number(id)))]);
  const sel = new Set(links.map((l) => l.collectionId));
  const d = p || ({ title: "", description: "", story: "", kind: "original", style: "Bharni", theme: "", motif: "lotus", palette: "vermilion", seed: 1, imageUrl: "", gallery: [], priceInr: 5000, compareAtInr: null, stock: 1, widthIn: 12, heightIn: 16, material: "Natural pigments on handmade paper", dominantColor: "Red", year: new Date().getFullYear(), signed: true, framingAvailable: true, editionSize: null, weightGrams: 600, rooms: "living-room", status: "draft", publishAt: null, featured: false, collectors: false, seoTitle: "", seoDescription: "", artistId: null, sku: "" } as unknown as typeof products.$inferSelect);
  return (
    <form action={saveProduct} className="max-w-4xl space-y-8">
      <h1 className="font-serif text-4xl">{isNew ? "New product" : `Edit: ${d.title}`}</h1>
      <input type="hidden" name="id" value={isNew ? "" : id} />
      <section className="grid gap-4 bg-white p-6 shadow-sm sm:grid-cols-2">
        <div className="sm:col-span-2"><L t="Title"><input name="title" required defaultValue={d.title} className="box-field" /></L></div>
        <L t="Type"><select name="kind" defaultValue={d.kind} className="box-field">{Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></L>
        <L t="Artist"><select name="artistId" defaultValue={d.artistId ?? ""} className="box-field"><option value="">— none —</option>{arts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></L>
        <L t="Price (₹)"><input name="priceInr" type="number" min={0} required defaultValue={d.priceInr} className="box-field" /></L>
        <L t="Compare-at price (₹)"><input name="compareAtInr" type="number" min={0} defaultValue={d.compareAtInr ?? ""} className="box-field" /></L>
        <L t="Stock (originals are capped at 1)"><input name="stock" type="number" min={0} defaultValue={d.stock} className="box-field" /></L>
        {!isNew && <L t="SKU (read-only)"><input value={d.sku} readOnly className="box-field bg-cream/60" /></L>}
        <div className="sm:col-span-2"><L t="Description"><textarea name="description" rows={3} defaultValue={d.description} className="box-field" /></L></div>
        <div className="sm:col-span-2"><L t="Cultural story"><textarea name="story" rows={3} defaultValue={d.story} className="box-field" /></L></div>
      </section>
      <section className="grid gap-4 bg-white p-6 shadow-sm sm:grid-cols-3">
        <L t="Style"><input name="style" defaultValue={d.style} className="box-field" list="styles" /></L><L t="Theme"><input name="theme" defaultValue={d.theme} className="box-field" /></L><L t="Dominant colour"><input name="dominantColor" defaultValue={d.dominantColor} className="box-field" /></L>
        <L t="Width (in)"><input name="widthIn" type="number" step="0.5" defaultValue={d.widthIn} className="box-field" /></L><L t="Height (in)"><input name="heightIn" type="number" step="0.5" defaultValue={d.heightIn} className="box-field" /></L><L t="Packed weight (g)"><input name="weightGrams" type="number" defaultValue={d.weightGrams} className="box-field" /></L>
        <div className="sm:col-span-2"><L t="Materials"><input name="material" defaultValue={d.material} className="box-field" /></L></div><L t="Year"><input name="year" type="number" defaultValue={d.year ?? ""} className="box-field" /></L>
        <L t="Edition size (blank = none)"><input name="editionSize" type="number" defaultValue={d.editionSize ?? ""} className="box-field" /></L><L t="Rooms (comma separated)"><input name="rooms" defaultValue={d.rooms} className="box-field" placeholder="living-room,bedroom" /></L>
        <div className="flex flex-wrap items-end gap-5 pb-2 text-[13px]">{[["signed", "Signed", d.signed], ["framingAvailable", "Framing available", d.framingAvailable], ["featured", "Featured", d.featured], ["collectors", "Collector’s selection", d.collectors]].map(([k, l, v]) => <label key={String(k)} className="flex items-center gap-1.5"><input type="checkbox" name={String(k)} defaultChecked={!!v} className="accent-[#124F42]" />{String(l)}</label>)}</div>
      </section>
      <section className="space-y-4 bg-white p-6 shadow-sm"><h2 className="font-serif text-2xl">Images</h2><p className="text-[12.5px] text-muted">Leave the main image empty to use the generated demonstration artwork below. Upload real photographs (JPG/PNG/WebP, up to 4 MB) and drag to reorder.</p>
        <GalleryEditor main={d.imageUrl || ""} gallery={d.gallery} />
        <div className="grid gap-4 sm:grid-cols-3"><L t="Demo motif"><select name="motif" defaultValue={d.motif} className="box-field">{MOTIFS.map((m) => <option key={m}>{m}</option>)}</select></L><L t="Demo palette"><select name="palette" defaultValue={d.palette} className="box-field">{PALETTE_NAMES.map((m) => <option key={m}>{m}</option>)}</select></L><L t="Demo seed"><input name="seed" type="number" min={1} defaultValue={d.seed} className="box-field" /></L></div></section>
      <section className="bg-white p-6 shadow-sm"><h2 className="font-serif text-2xl">Collections</h2><div className="mt-3 grid gap-2 sm:grid-cols-3">{cols.map((c) => <label key={c.id} className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="collections" value={c.id} defaultChecked={sel.has(c.id)} className="accent-[#124F42]" />{c.name} <span className="text-muted">({c.kind})</span></label>)}</div></section>
      <section className="grid gap-4 bg-white p-6 shadow-sm sm:grid-cols-2"><h2 className="font-serif text-2xl sm:col-span-2">Publishing &amp; SEO</h2>
        <L t="Status"><select name="status" defaultValue={d.status} className="box-field"><option>published</option><option>draft</option><option>archived</option></select></L><L t="Scheduled publish date (optional)"><input name="publishAt" type="datetime-local" defaultValue={d.publishAt ? new Date(d.publishAt).toISOString().slice(0, 16) : ""} className="box-field" /></L>
        <L t="SEO title"><input name="seoTitle" defaultValue={d.seoTitle ?? ""} className="box-field" /></L><L t="SEO description"><input name="seoDescription" defaultValue={d.seoDescription ?? ""} className="box-field" /></L></section>
      <button className="btn btn-green btn-lg">Save product</button>
      <datalist id="styles">{["Bharni", "Kachni", "Godna", "Tantrik", "Kohbar", "Contemporary Mithila"].map((s) => <option key={s} value={s} />)}</datalist>
    </form>
  );
}
