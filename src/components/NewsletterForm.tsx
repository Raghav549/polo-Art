"use client";
import { useState } from "react";

export function NewsletterForm({ dark = false }: { dark?: boolean }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<{ ok: boolean; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setState(null);
    try {
      const r = await fetch("/api/newsletter", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, consent }) });
      const j = await r.json();
      setState({ ok: r.ok, msg: j.message || j.error || "Something went wrong." });
      if (r.ok) setEmail("");
    } catch { setState({ ok: false, msg: "Network error. Please try again." }); }
    setBusy(false);
  }
  return (
    <form onSubmit={submit} className="w-full max-w-xl" noValidate>
      <div className={`flex flex-col gap-3 sm:flex-row sm:items-center ${dark ? "text-ivory" : ""}`}>
        <label className="sr-only" htmlFor="nl-email">Your email address</label>
        <input id="nl-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address" autoComplete="email"
          className={`w-full rounded-full border px-5 py-3 text-[14px] outline-none ${dark ? "border-ivory/40 bg-black/20 text-ivory placeholder:text-ivory/60 focus:border-ivory" : "border-ink/25 bg-white/60 focus:border-forest"}`} />
        <button disabled={busy} className="btn btn-green shrink-0 !bg-forest">{busy ? "Sending…" : "Subscribe →"}</button>
      </div>
      <label className={`mt-3 flex items-start gap-2 text-[12px] ${dark ? "text-ivory/85" : "text-muted"}`}>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required className="mt-0.5 accent-[#124F42]" />
        <span>I agree to receive Polo Art letters about new artworks and stories. I can unsubscribe at any time.</span>
      </label>
      <p role="status" aria-live="polite" className={`mt-2 min-h-5 text-[13px] ${state ? (state.ok ? (dark ? "text-[#bfe6c8]" : "text-forest") : (dark ? "text-[#ffd3cf]" : "text-vermilion")) : ""}`}>{state?.msg}</p>
    </form>
  );
}
