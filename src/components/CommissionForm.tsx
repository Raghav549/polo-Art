"use client";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { inr } from "@/lib/format";

const SIZES = [["12 × 16 in", 12, 16], ["16 × 20 in", 16, 20], ["22 × 30 in", 22, 30], ["30 × 22 in", 30, 22], ["36 × 48 in", 36, 48]] as const;
const COLORS = ["Vermilion red", "Mustard gold", "Indigo blue", "Forest green", "Terracotta", "Black & white linework", "Burgundy"];
const STEPS = ["Size", "Theme & style", "Colours & artist", "Budget & timing", "References", "Your details"];

export function CommissionForm({ themes, user }: { themes: string[]; user: { name: string; email: string } | null }) {
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ widthIn: 16, heightIn: 20, theme: themes[0] || "Radha Krishna", technique: "Bharni", colors: [] as string[], artistPref: "No preference", framing: "Unframed", budgetInr: 15000, deadline: "", notes: "", name: user?.name || "", email: user?.email || "", phone: "" });
  const [refs, setRefs] = useState<string[]>([]); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [done, setDone] = useState<{ ref: string } | null>(null);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  async function upload(files: FileList | null) {
    if (!files) return;
    for (const file of Array.from(files).slice(0, 4 - refs.length)) {
      const fd = new FormData(); fd.append("file", file);
      const r = await fetch("/api/upload", { method: "POST", body: fd }); const j = await r.json();
      if (r.ok) setRefs((x) => [...x, j.url]); else setErr(j.error);
    }
  }
  async function submit() {
    setBusy(true); setErr("");
    const r = await fetch("/api/commissions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, colors: f.colors.join(", "), referenceUrls: refs }) });
    const j = await r.json(); setBusy(false);
    if (!r.ok) return setErr(j.error); setDone(j);
  }
  const next = () => { setErr(""); if (step === 5) return submit(); if (step === 0 && (f.widthIn < 6 || f.heightIn < 6 || f.widthIn > 96 || f.heightIn > 96)) return setErr("Size must be between 6 and 96 inches."); setStep(step + 1); };

  if (done) return <div className="max-w-xl py-10"><p className="eyebrow plain">Request received</p><h2 className="h-display h-lg mt-3">Thank you — <em>{done.ref}</em></h2><p className="lead mt-4">Our studio will review your brief and send a quotation by email within 2–3 working days. Painting begins only after you approve the quote.</p><Link href={user ? `/account/commissions/${done.ref}` : `/account/commissions/${done.ref}?email=${encodeURIComponent(f.email)}`} className="btn btn-green mt-6">Track this commission</Link></div>;
  return (
    <div>
      <ol className="mb-10 grid grid-cols-6 gap-1.5 text-[11px]" aria-label="Progress">{STEPS.map((s, i) => <li key={s}><div className={`h-1 ${i <= step ? "bg-forest" : "bg-ink/15"}`} /><span className={`mt-1.5 hidden sm:block ${i === step ? "text-ink" : "text-muted"}`}>{i + 1}. {s}</span></li>)}</ol>
      <AnimatePresence mode="wait"><motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.3 }} className="min-h-[18rem] max-w-2xl">
        {step === 0 && <div><h2 className="font-serif text-4xl">How large?</h2><div className="mt-5 flex flex-wrap gap-2">{SIZES.map(([l, w, h]) => <button key={l} className={`chip !px-4 !py-2 !text-[13px] ${f.widthIn === w && f.heightIn === h ? "on" : ""}`} onClick={() => setF({ ...f, widthIn: w, heightIn: h })}>{l}</button>)}</div>
          <div className="mt-6 grid max-w-xs grid-cols-2 gap-4"><div><label className="lbl">Width (in)</label><input type="number" className="box-field" value={f.widthIn} onChange={(e) => set("widthIn", +e.target.value)} /></div><div><label className="lbl">Height (in)</label><input type="number" className="box-field" value={f.heightIn} onChange={(e) => set("heightIn", +e.target.value)} /></div></div><p className="mt-2 text-[12px] text-muted">{(f.widthIn * 2.54).toFixed(0)} × {(f.heightIn * 2.54).toFixed(0)} cm</p></div>}
        {step === 1 && <div><h2 className="font-serif text-4xl">Theme &amp; tradition</h2><div className="mt-5 grid gap-4 sm:grid-cols-2"><div><label className="lbl">Theme</label><select className="box-field" value={f.theme} onChange={(e) => set("theme", e.target.value)}>{themes.map((t) => <option key={t}>{t}</option>)}<option>Something else (describe in notes)</option></select></div><div><label className="lbl">Traditional technique</label><select className="box-field" value={f.technique} onChange={(e) => set("technique", e.target.value)}>{["Bharni", "Kachni", "Godna", "Tantrik", "Kohbar", "Contemporary Mithila", "Studio’s recommendation"].map((t) => <option key={t}>{t}</option>)}</select></div></div></div>}
        {step === 2 && <div><h2 className="font-serif text-4xl">Colours &amp; artist</h2><div className="mt-5 flex flex-wrap gap-2">{COLORS.map((c) => <button key={c} aria-pressed={f.colors.includes(c)} className={`chip !px-4 !py-2 !text-[13px] ${f.colors.includes(c) ? "on" : ""}`} onClick={() => set("colors", f.colors.includes(c) ? f.colors.filter((x) => x !== c) : [...f.colors, c])}>{c}</button>)}</div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2"><div><label className="lbl">Artist preference</label><select className="box-field" value={f.artistPref} onChange={(e) => set("artistPref", e.target.value)}>{["No preference", "Bharni specialist", "Kachni specialist", "Godna specialist", "Tantrik specialist", "Kohbar specialist", "Contemporary artist"].map((t) => <option key={t}>{t}</option>)}</select></div><div><label className="lbl">Framing</label><select className="box-field" value={f.framing} onChange={(e) => set("framing", e.target.value)}>{["Unframed", "Teak frame", "Black frame"].map((t) => <option key={t}>{t}</option>)}</select></div></div></div>}
        {step === 3 && <div><h2 className="font-serif text-4xl">Budget &amp; timing</h2><div className="mt-5 grid gap-4 sm:grid-cols-2"><div><label className="lbl">Approximate budget (₹)</label><input type="number" min={2000} step={500} className="box-field" value={f.budgetInr} onChange={(e) => set("budgetInr", +e.target.value)} /><p className="mt-1 text-[12px] text-muted">{inr(f.budgetInr)} — a final quotation follows.</p></div><div><label className="lbl">Needed by (optional)</label><input type="date" className="box-field" value={f.deadline} onChange={(e) => set("deadline", e.target.value)} /></div></div><p className="mt-4 text-[13px] text-muted">Handpainted commissions usually take 3–8 weeks depending on size and detail.</p></div>}
        {step === 4 && <div><h2 className="font-serif text-4xl">References &amp; notes</h2><textarea className="box-field mt-5 min-h-28" placeholder="Describe the story, symbols, family details or wall you have in mind" maxLength={2000} value={f.notes} onChange={(e) => set("notes", e.target.value)} /><div className="mt-4"><label className="lbl">Reference images (up to 4, JPG/PNG/WebP, 4 MB each)</label><input type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(e.target.files)} /><p className="mt-1 text-[12px] text-forest">{refs.length} uploaded</p></div></div>}
        {step === 5 && <div><h2 className="font-serif text-4xl">Your details</h2><div className="mt-5 grid gap-4 sm:grid-cols-2"><div><label className="lbl">Name</label><input className="box-field" value={f.name} onChange={(e) => set("name", e.target.value)} /></div><div><label className="lbl">Email</label><input type="email" className="box-field" value={f.email} onChange={(e) => set("email", e.target.value)} /></div><div><label className="lbl">Mobile (optional)</label><input className="box-field" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></div></div>
          <div className="mt-6 border border-ink/15 p-4 text-[13px] text-muted">{f.widthIn}×{f.heightIn} in · {f.theme} · {f.technique} · {f.colors.join(", ") || "colours open"} · {f.framing} · budget {inr(f.budgetInr)}</div></div>}
      </motion.div></AnimatePresence>
      {err && <p role="alert" className="mt-4 text-vermilion">{err}</p>}
      <div className="mt-8 flex gap-3">{step > 0 && <button className="btn btn-ghost" onClick={() => setStep(step - 1)}>← Back</button>}<button disabled={busy} className="btn btn-green" onClick={next}>{step === 5 ? (busy ? "Sending…" : "Send request") : "Continue →"}</button></div>
    </div>
  );
}
