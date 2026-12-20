import { asc } from "drizzle-orm";
import { db } from "@/db";
import { artists, collections } from "@/db/schema";
import { MOTIFS, PALETTE_NAMES } from "@/components/Artwork";
import { requireAdmin } from "@/lib/auth";
import { deleteCollection, saveArtist, saveCollection } from "../actions";

const Sel = ({ name, opts, def }: { name: string; opts: string[]; def: string }) => <select name={name} defaultValue={def} className="box-field !py-1.5">{opts.map((o) => <option key={o}>{o}</option>)}</select>;

export default async function Catalog() {
  await requireAdmin("catalog");
  const [cols, arts] = await Promise.all([db.select().from(collections).orderBy(asc(collections.sortOrder), asc(collections.name)), db.select().from(artists).orderBy(asc(artists.name))]);
  return (
    <div className="space-y-12"><h1 className="font-serif text-4xl">Catalogue setup</h1>
      <section><h2 className="font-serif text-3xl">Collections</h2>
        <div className="mt-4 space-y-3">{[...cols, null].map((c) => (
          <form key={c?.id ?? "new"} action={saveCollection} className="grid gap-2 bg-white p-4 shadow-sm sm:grid-cols-6"><input type="hidden" name="id" value={c?.id ?? ""} />
            <input name="name" required defaultValue={c?.name} placeholder={c ? "" : "New collection name"} className="box-field !py-1.5 sm:col-span-2" /><Sel name="kind" opts={["style", "theme"]} def={c?.kind || "theme"} /><Sel name="motif" opts={MOTIFS} def={c?.motif || "lotus"} /><Sel name="palette" opts={PALETTE_NAMES} def={c?.palette || "vermilion"} /><input name="sortOrder" type="number" defaultValue={c?.sortOrder ?? 50} className="box-field !py-1.5" />
            <input name="tagline" defaultValue={c?.tagline} placeholder="Tagline" className="box-field !py-1.5 sm:col-span-2" /><input name="description" defaultValue={c?.description} placeholder="Description (SEO)" className="box-field !py-1.5 sm:col-span-3" />
            <div className="flex items-center gap-3"><label className="flex items-center gap-1 text-[12px]"><input type="checkbox" name="featured" defaultChecked={c?.featured} />featured</label><button className="btn btn-green !py-1.5">{c ? "Save" : "Add"}</button>{c && <button formAction={deleteCollection} className="text-[12px] text-vermilion underline">delete</button>}</div></form>))}</div></section>
      <section><h2 className="font-serif text-3xl">Artists</h2><p className="text-[12.5px] text-muted">Link an artist to a registered account by email to let them use the artist portal (when enabled in Site content).</p>
        <div className="mt-4 space-y-3">{[...arts, null].map((a) => (
          <form key={a?.id ?? "new"} action={saveArtist} className="grid gap-2 bg-white p-4 shadow-sm sm:grid-cols-6"><input type="hidden" name="id" value={a?.id ?? ""} />
            <input name="name" required defaultValue={a?.name} placeholder={a ? "" : "New artist name"} className="box-field !py-1.5 sm:col-span-2" /><input name="specialty" defaultValue={a?.specialty} placeholder="Specialty (e.g. Kachni)" className="box-field !py-1.5" /><input name="region" defaultValue={a?.region || "Mithila, Bihar"} className="box-field !py-1.5" /><Sel name="motif" opts={MOTIFS} def={a?.motif || "lotus"} /><Sel name="palette" opts={PALETTE_NAMES} def={a?.palette || "vermilion"} />
            <textarea name="bio" defaultValue={a?.bio} placeholder="Biography" rows={2} className="box-field !py-1.5 sm:col-span-4" /><input name="portraitUrl" defaultValue={a?.portraitUrl ?? ""} placeholder="Portrait URL" className="box-field !py-1.5 sm:col-span-2" />
            <input name="userEmail" placeholder="Linked account email" className="box-field !py-1.5 sm:col-span-2" /><label className="flex items-center gap-1 text-[12px]"><input type="checkbox" name="active" defaultChecked={a ? a.active : true} />active</label><button className="btn btn-green !py-1.5 sm:w-fit">{a ? "Save" : "Add"}</button></form>))}</div></section></div>
  );
}
