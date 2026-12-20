import { desc } from "drizzle-orm";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { MOTIFS, PALETTE_NAMES } from "@/components/Artwork";
import { requireAdmin } from "@/lib/auth";
import { deletePost, savePost } from "../actions";

export default async function AdminJournal() {
  await requireAdmin("content");
  const rows = await db.select().from(posts).orderBy(desc(posts.publishedAt));
  return (
    <div className="max-w-4xl space-y-4"><h1 className="font-serif text-4xl">Journal</h1><p className="text-[12.5px] text-muted">Separate paragraphs with a blank line.</p>
      {[null, ...rows].map((p) => (
        <form key={p?.id ?? "new"} action={savePost} className="grid gap-2 bg-white p-4 shadow-sm sm:grid-cols-4"><input type="hidden" name="id" value={p?.id ?? ""} />
          <input name="title" required defaultValue={p?.title} placeholder={p ? "" : "New article title"} className="box-field !py-1.5 sm:col-span-2" /><input name="category" defaultValue={p?.category || "Heritage"} className="box-field !py-1.5" /><select name="status" defaultValue={p?.status || "draft"} className="box-field !py-1.5"><option>published</option><option>draft</option></select>
          <input name="excerpt" defaultValue={p?.excerpt} placeholder="Excerpt (meta description)" className="box-field !py-1.5 sm:col-span-4" /><textarea name="body" rows={p ? 4 : 6} defaultValue={p?.body} placeholder="Article body" className="box-field sm:col-span-4" />
          <select name="motif" defaultValue={p?.motif || "lotus"} className="box-field !py-1.5">{MOTIFS.map((m) => <option key={m}>{m}</option>)}</select><select name="palette" defaultValue={p?.palette || "vermilion"} className="box-field !py-1.5">{PALETTE_NAMES.map((m) => <option key={m}>{m}</option>)}</select>
          <div className="flex gap-3 sm:col-span-2"><button className="btn btn-green !py-1.5">{p ? "Save" : "Publish"}</button>{p && <button formAction={deletePost} className="text-[12px] text-vermilion underline">delete</button>}</div></form>))}</div>
  );
}
