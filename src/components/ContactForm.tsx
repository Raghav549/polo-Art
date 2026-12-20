"use client";
import { useState } from "react";

export function ContactForm({ defaultName = "", defaultEmail = "", kind = "contact" }: { defaultName?: string; defaultEmail?: string; kind?: string }) {
  const [f, setF] = useState({ name: defaultName, email: defaultEmail, subject: "", body: "" });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  return (
    <form className="grid gap-5 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); setBusy(true); const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, kind }) }); const j = await r.json(); setMsg({ ok: r.ok, t: j.message || j.error }); setBusy(false); if (r.ok) setF({ ...f, subject: "", body: "" }); }}>
      <div><label className="lbl" htmlFor="c-n">Name</label><input id="c-n" className="field" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
      <div><label className="lbl" htmlFor="c-e">Email</label><input id="c-e" type="email" className="field" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
      <div className="sm:col-span-2"><label className="lbl" htmlFor="c-s">Subject</label><input id="c-s" className="field" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></div>
      <div className="sm:col-span-2"><label className="lbl" htmlFor="c-b">Message</label><textarea id="c-b" className="field min-h-36" required minLength={10} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></div>
      <div className="sm:col-span-2"><button disabled={busy} className="btn btn-green btn-lg">{busy ? "Sending…" : "Send message"}</button>{msg && <p role="status" className={`mt-3 ${msg.ok ? "text-forest" : "text-vermilion"}`}>{msg.t}</p>}</div>
    </form>
  );
}
