"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function HelpfulButton({ id, n }: { id: number; n: number }) {
  const [c, setC] = useState(n); const [done, setDone] = useState(false);
  return <button disabled={done} className="text-[12px] text-muted underline disabled:no-underline" onClick={async () => { const r = await fetch(`/api/reviews/${id}/helpful`, { method: "POST" }); const j = await r.json(); if (r.ok) { setC(j.helpful); setDone(true); } }}>{done ? "Thanks for voting" : "Helpful"} ({c})</button>;
}

export function ReviewForm({ productId }: { productId: number }) {
  const router = useRouter();
  const [rating, setRating] = useState(5); const [title, setTitle] = useState(""); const [body, setBody] = useState("");
  const [photo, setPhoto] = useState<string | null>(null); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  async function upload(f: File | undefined) {
    if (!f) return; const fd = new FormData(); fd.append("file", f);
    const r = await fetch("/api/upload", { method: "POST", body: fd }); const j = await r.json();
    if (r.ok) setPhoto(j.url); else setMsg({ ok: false, t: j.error });
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    const r = await fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, rating, title, body, photoUrl: photo }) });
    const j = await r.json(); setMsg({ ok: r.ok, t: j.message || j.error }); setBusy(false); if (r.ok) router.refresh();
  }
  return (
    <form onSubmit={submit} className="mt-6 space-y-4 border border-ink/15 p-6">
      <p className="font-serif text-2xl">Write a review</p>
      <div role="radiogroup" aria-label="Rating" className="flex gap-1 text-2xl">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} role="radio" aria-checked={rating === n} aria-label={`${n} stars`} onClick={() => setRating(n)} className={n <= rating ? "text-gold" : "text-ink/20"}>★</button>)}</div>
      <input className="box-field" placeholder="Headline" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
      <textarea className="box-field min-h-28" placeholder="Share your experience with this artwork" required minLength={10} maxLength={1500} value={body} onChange={(e) => setBody(e.target.value)} />
      <div><label className="lbl">Photo (optional, JPG/PNG/WebP up to 4 MB)</label><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(e.target.files?.[0])} />{photo && <p className="text-[12px] text-forest">Photo attached ✓</p>}</div>
      <button disabled={busy} className="btn btn-green">{busy ? "Submitting…" : "Submit review"}</button>
      {msg && <p role="status" className={msg.ok ? "text-forest" : "text-vermilion"}>{msg.t}</p>}
    </form>
  );
}

export function InquiryForm({ productId, title, defaultEmail = "", defaultName = "" }: { productId: number; title: string; defaultEmail?: string; defaultName?: string }) {
  const [f, setF] = useState({ name: defaultName, email: defaultEmail, body: "" }); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, subject: `Inquiry: ${title}`, kind: "inquiry", productId }) });
    const j = await r.json(); setMsg({ ok: r.ok, t: j.message || j.error }); setBusy(false); if (r.ok) setF({ ...f, body: "" });
  }
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div><label className="lbl" htmlFor="iq-n">Name</label><input id="iq-n" className="field" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
      <div><label className="lbl" htmlFor="iq-e">Email</label><input id="iq-e" type="email" className="field" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
      <div className="sm:col-span-2"><label className="lbl" htmlFor="iq-b">Your question</label><textarea id="iq-b" className="field min-h-24" required minLength={10} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} placeholder="Ask about size, framing, shipping or commission a similar piece…" /></div>
      <div className="sm:col-span-2"><button disabled={busy} className="btn btn-green">{busy ? "Sending…" : "Send inquiry"}</button>{msg && <span role="status" className={`ml-4 text-[13px] ${msg.ok ? "text-forest" : "text-vermilion"}`}>{msg.t}</span>}</div>
    </form>
  );
}
