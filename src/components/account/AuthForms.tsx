"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function AuthForms({ mode, token, next }: { mode: string; token?: string; next?: string }) {
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", password: "", marketing: false });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const act = mode === "register" ? "register" : mode === "forgot" ? "forgot" : mode === "reset" ? "reset" : "login";
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await fetch(`/api/auth/${act}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(act === "reset" ? { token, password: f.password } : f) });
    const j = await r.json(); setBusy(false);
    if (!r.ok) return setMsg({ ok: false, t: j.error });
    if (act === "login" || act === "register") { router.push(next && next.startsWith("/") ? next : j.role && j.role !== "customer" ? "/admin" : "/account"); router.refresh(); }
    else setMsg({ ok: true, t: j.message });
  }
  const title = { login: "Welcome back", register: "Create your account", forgot: "Forgot password", reset: "Choose a new password" }[act];
  return (
    <div className="mx-auto w-full max-w-md">
      <h1 className="h-display h-md">{title}</h1>
      <form onSubmit={submit} className="mt-8 space-y-5">
        {act === "register" && <div><label className="lbl" htmlFor="a-n">Full name</label><input id="a-n" className="field" required autoComplete="name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>}
        {act !== "reset" && <div><label className="lbl" htmlFor="a-e">Email</label><input id="a-e" type="email" className="field" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>}
        {act !== "forgot" && <div><label className="lbl" htmlFor="a-p">{act === "reset" ? "New password" : "Password"}</label><input id="a-p" type="password" className="field" required minLength={act === "login" ? 1 : 8} autoComplete={act === "login" ? "current-password" : "new-password"} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />{act !== "login" && <p className="mt-1 text-[11.5px] text-muted">At least 8 characters.</p>}</div>}
        {act === "register" && <label className="flex items-start gap-2 text-[12.5px] text-muted"><input type="checkbox" className="mt-0.5 accent-[#124F42]" checked={f.marketing} onChange={(e) => setF({ ...f, marketing: e.target.checked })} />Send me occasional letters about new artworks (optional).</label>}
        <button disabled={busy} className="btn btn-green btn-lg w-full">{busy ? "Please wait…" : act === "login" ? "Sign in" : act === "register" ? "Create account" : act === "forgot" ? "Send reset link" : "Update password"}</button>
        {msg && <p role="status" className={msg.ok ? "text-forest" : "text-vermilion"}>{msg.t}</p>}
      </form>
      <div className="mt-6 space-y-2 text-[13px] text-muted">
        {act === "login" && <><p>New to Polo Art? <Link className="underline" href="/account/login?mode=register">Create an account</Link> · <Link className="underline" href="/account/login?mode=forgot">Forgot password?</Link></p><p>You can also <Link className="underline" href="/shop">shop as a guest</Link> — no account needed at checkout.</p></>}
        {act === "register" && <p>Already registered? <Link className="underline" href="/account/login">Sign in</Link></p>}
        {(act === "forgot" || act === "reset") && <p><Link className="underline" href="/account/login">Back to sign in</Link></p>}
      </div>
      {act === "login" && <div className="mt-8 border-t border-ink/10 pt-5 text-[12px] text-muted"><p className="mb-2 font-medium text-ink">Other sign-in methods</p><button disabled className="btn btn-ghost !py-2 opacity-50">Continue with Google</button> <button disabled className="btn btn-ghost !py-2 opacity-50">Phone OTP</button><p className="mt-2">Google sign-in and phone OTP are not configured on this store. Set the provider credentials described in the README to enable them.</p></div>}
    </div>
  );
}
