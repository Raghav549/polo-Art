"use client";
import { useState } from "react";

/** Main image + gallery with upload and drag-and-drop ordering. Emits hidden inputs `imageUrl` and `gallery`. */
export function GalleryEditor({ main, gallery }: { main: string; gallery: string[] }) {
  const [list, setList] = useState<string[]>([...(main ? [main] : []), ...gallery]);
  const [drag, setDrag] = useState<number | null>(null); const [err, setErr] = useState("");
  async function upload(files: FileList | null) {
    for (const f of Array.from(files || [])) {
      const fd = new FormData(); fd.append("file", f);
      const r = await fetch("/api/upload", { method: "POST", body: fd }); const j = await r.json();
      if (r.ok) setList((l) => [...l, j.url]); else setErr(j.error);
    }
  }
  const drop = (to: number) => { if (drag === null || drag === to) return; const l = [...list]; const [m] = l.splice(drag, 1); l.splice(to, 0, m); setList(l); setDrag(null); };
  return (
    <div>
      <input type="hidden" name="imageUrl" value={list[0] || ""} /><input type="hidden" name="gallery" value={JSON.stringify(list.slice(1))} />
      <ul className="flex flex-wrap gap-3">{list.map((u, i) => (
        <li key={u + i} draggable onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => drop(i)} className="relative cursor-grab border border-ink/15 bg-cream/50 p-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}<img src={u} alt="" className="h-28 w-28 object-cover" />{i === 0 && <span className="absolute left-1 top-1 badge">Main</span>}
          <button type="button" className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-ink text-ivory" aria-label="Remove image" onClick={() => setList(list.filter((_, x) => x !== i))}>×</button></li>
      ))}</ul>
      <div className="mt-3 flex flex-wrap items-center gap-3"><input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(e) => upload(e.target.files)} /><span className="text-[12px] text-muted">or paste URL:</span><input className="box-field max-w-xs !py-1.5" placeholder="https://…" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); const v = e.currentTarget.value.trim(); if (/^https?:\/\//.test(v) || v.startsWith("/")) { setList([...list, v]); e.currentTarget.value = ""; } } }} /></div>
      {err && <p className="text-vermilion">{err}</p>}
    </div>
  );
}
