"use client";
import { useEffect, useRef, useState } from "react";
import { ArtImage } from "./ProductCard";
import type { ProductLite } from "@/lib/data";

const FRAMES: Record<string, { label: string; color: string | null }> = { none: { label: "No frame", color: null }, teak: { label: "Teak", color: "#3b2417" }, black: { label: "Black", color: "#161412" }, white: { label: "White", color: "#f4efe6" } };

export function RoomPreview({ items }: { items: ProductLite[] }) {
  const [bg, setBg] = useState("/images/room.jpg");
  const [sel, setSel] = useState(items[0]?.id);
  const [pos, setPos] = useState({ x: 55, y: 28 });
  const [wallCm, setWallCm] = useState(420);
  const [scale, setScale] = useState(100);
  const [rotY, setRotY] = useState(0); const [rotX, setRotX] = useState(0);
  const [frame, setFrame] = useState("teak");
  const [msg, setMsg] = useState("");
  const box = useRef<HTMLDivElement>(null); const art = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  const p = items.find((i) => i.id === sel) || items[0];

  useEffect(() => { try { const s = JSON.parse(localStorage.getItem("polo.roompreview") || "null"); if (s) { setPos(s.pos); setWallCm(s.wallCm); setScale(s.scale); setRotY(s.rotY); setRotX(s.rotX); setFrame(s.frame); if (s.sel) setSel(s.sel); } } catch { /* ignore */ } }, []);
  useEffect(() => () => { if (bg.startsWith("blob:")) URL.revokeObjectURL(bg); }, [bg]);
  if (!p) return null;

  const fw = FRAMES[frame].color ? 4 : 0; // frame adds ~4 cm on each side in preview
  const artCm = p.widthIn * 2.54 + fw * 2;
  const widthPct = (artCm / wallCm) * 100 * (scale / 100);

  const move = (e: React.PointerEvent) => { if (!drag.current || !box.current) return; const r = box.current.getBoundingClientRect(); setPos({ x: Math.min(98, Math.max(2, ((e.clientX - r.left) / r.width) * 100)), y: Math.min(98, Math.max(2, ((e.clientY - r.top) / r.height) * 100)) }); };
  const save = () => { localStorage.setItem("polo.roompreview", JSON.stringify({ pos, wallCm, scale, rotY, rotX, frame, sel })); setMsg("Layout saved on this device."); };
  async function download() {
    const el = box.current, a = art.current; if (!el || !a) return;
    const bgImg = el.querySelector("img.bgimg") as HTMLImageElement;
    const W = bgImg.naturalWidth || 1600, H = bgImg.naturalHeight || 1000;
    const c = document.createElement("canvas"); c.width = W; c.height = H; const ctx = c.getContext("2d")!;
    ctx.drawImage(bgImg, 0, 0, W, H);
    const svg = a.querySelector("svg"), im = a.querySelector("img");
    let src: HTMLImageElement;
    if (svg) { const s = new XMLSerializer().serializeToString(svg).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" '); src = new Image(); await new Promise<void>((ok) => { src.onload = () => ok(); src.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s.replace(/filter="url\(#wob\)"/g, "")); }); } else if (im) src = im; else return;
    const aw = (widthPct / 100) * W, ah = aw * (src.naturalHeight || 1) / (src.naturalWidth || 1);
    const fpx = FRAMES[frame].color ? aw * 0.04 : 0;
    ctx.save(); ctx.translate((pos.x / 100) * W, (pos.y / 100) * H); ctx.scale(Math.cos((rotY * Math.PI) / 180), Math.cos((rotX * Math.PI) / 180));
    ctx.shadowColor = "rgba(30,15,5,.45)"; ctx.shadowBlur = aw * 0.05; ctx.shadowOffsetY = aw * 0.02;
    if (FRAMES[frame].color) { ctx.fillStyle = FRAMES[frame].color!; ctx.fillRect(-aw / 2 - fpx, -ah / 2 - fpx, aw + fpx * 2, ah + fpx * 2); }
    ctx.shadowColor = "transparent"; ctx.drawImage(src, -aw / 2, -ah / 2, aw, ah); ctx.restore();
    const link = document.createElement("a"); link.download = `polo-art-preview-${p.slug}.png`; link.href = c.toDataURL("image/png"); link.click(); setMsg("Preview downloaded.");
  }
  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-8">
        <div ref={box} className="relative w-full touch-none select-none overflow-hidden bg-cream" onPointerMove={move} onPointerUp={() => (drag.current = false)} onPointerLeave={() => (drag.current = false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={bg} alt="Your room" className="bgimg block h-auto w-full" crossOrigin="anonymous" />
          <div ref={art} onPointerDown={(e) => { drag.current = true; (e.target as HTMLElement).setPointerCapture?.(e.pointerId); }} className="absolute cursor-move" style={{ left: `${pos.x}%`, top: `${pos.y}%`, width: `${widthPct}%`, transform: `translate(-50%,-50%) perspective(900px) rotateY(${rotY}deg) rotateX(${rotX}deg)`, filter: "drop-shadow(0 12px 14px rgba(30,15,5,.4))" }} role="img" aria-label={`${p.title} placed on your wall. Drag to move.`}>
            <div style={{ background: FRAMES[frame].color || "transparent", padding: FRAMES[frame].color ? "4%" : 0 }}><ArtImage p={p} /></div>
          </div>
        </div>
        <p className="mt-2 text-[12px] text-muted">Drag the painting to position it. Size is computed from the wall width you enter — it is an approximation and assumes the painting hangs flat on the wall plane you measured.</p>
      </div>
      <div className="space-y-6 lg:col-span-4">
        <div><label className="lbl">1 · Your room photo</label><input type="file" accept="image/*" onChange={(e) => { const f = e.target.files?.[0]; if (f) setBg(URL.createObjectURL(f)); }} /><p className="mt-1 text-[11.5px] text-muted">🔒 Your photo is processed in your browser only and never uploaded. <button className="underline" onClick={() => setBg("/images/room.jpg")}>Use sample room</button></p></div>
        <div><label className="lbl">2 · Artwork</label><select className="box-field" value={sel} onChange={(e) => setSel(+e.target.value)}>{items.map((i) => <option key={i.id} value={i.id}>{i.title} — {i.widthIn}×{i.heightIn} in</option>)}</select></div>
        <div><label className="lbl" htmlFor="wc">3 · Visible wall width (cm)</label><input id="wc" type="number" min={60} max={2000} className="box-field" value={wallCm} onChange={(e) => setWallCm(Math.max(60, +e.target.value || 60))} /><p className="mt-1 text-[11.5px] text-muted">Measure the real-world width across the photo at wall level. Painting is {Math.round(p.widthIn * 2.54)} cm wide{fw ? " (+ frame)" : ""}.</p></div>
        <div><label className="lbl" htmlFor="sc">Scale fine-tune ({scale}%)</label><input id="sc" type="range" min={40} max={200} value={scale} onChange={(e) => setScale(+e.target.value)} className="w-full accent-[#124F42]" /></div>
        <div className="grid grid-cols-2 gap-4"><div><label className="lbl" htmlFor="ry">Perspective ↔ ({rotY}°)</label><input id="ry" type="range" min={-45} max={45} value={rotY} onChange={(e) => setRotY(+e.target.value)} className="w-full accent-[#124F42]" /></div><div><label className="lbl" htmlFor="rx">Perspective ↕ ({rotX}°)</label><input id="rx" type="range" min={-30} max={30} value={rotX} onChange={(e) => setRotX(+e.target.value)} className="w-full accent-[#124F42]" /></div></div>
        <div><span className="lbl">Frame</span><div className="flex flex-wrap gap-2">{Object.entries(FRAMES).map(([k, v]) => <button key={k} aria-pressed={frame === k} onClick={() => setFrame(k)} className={`chip ${frame === k ? "on" : ""}`}>{v.color && <span className="h-3 w-3 rounded-full border border-ink/30" style={{ background: v.color }} />}{v.label}</button>)}</div></div>
        <div className="flex flex-wrap gap-3"><button className="btn btn-green" onClick={save}>Save layout</button><button className="btn btn-ghost" onClick={download}>Download image</button></div>
        <p role="status" className="text-[13px] text-forest">{msg}</p>
      </div>
    </div>
  );
}
