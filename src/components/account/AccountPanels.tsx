"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export const STATES = ["Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi", "Jammu and Kashmir", "Ladakh", "Chandigarh", "Puducherry", "Andaman and Nicobar Islands", "Dadra and Nagar Haveli and Daman and Diu", "Lakshadweep"];

async function post(a: string, body: unknown) { const r = await fetch(`/api/account/${a}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); return { ok: r.ok, j: await r.json() }; }

type Addr = { id: number; name: string; phone: string; line1: string; line2: string | null; city: string; state: string; pincode: string; isDefault: boolean };
export function AddressManager({ list }: { list: Addr[] }) {
  const router = useRouter();
  const [show, setShow] = useState(false); const [err, setErr] = useState("");
  const [f, setF] = useState({ name: "", phone: "", line1: "", line2: "", city: "", state: "Bihar", pincode: "", isDefault: false });
  const set = (k: string, v: string | boolean) => setF({ ...f, [k]: v });
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        {list.map((a) => (
          <div key={a.id} className="border border-ink/15 p-5 text-[14px]"><p className="font-medium">{a.name} {a.isDefault && <span className="badge ml-2">Default</span>}</p><p className="text-muted">{a.line1}{a.line2 && `, ${a.line2}`}<br />{a.city}, {a.state} {a.pincode}<br />Mobile: {a.phone}</p>
            <div className="mt-3 flex gap-4 text-[12px]">{!a.isDefault && <button className="underline" onClick={async () => { await post("address-default", { id: a.id }); router.refresh(); }}>Make default</button>}<button className="underline" onClick={async () => { await post("address-delete", { id: a.id }); router.refresh(); }}>Delete</button></div></div>
        ))}
        {!list.length && <p className="text-muted">No saved addresses yet.</p>}
      </div>
      {!show ? <button className="btn btn-ghost mt-5" onClick={() => setShow(true)}>Add address</button> : (
        <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={async (e) => { e.preventDefault(); const r = await post("address", f); if (!r.ok) return setErr(r.j.error); setShow(false); setErr(""); router.refresh(); }}>
          {[["name", "Full name"], ["phone", "Mobile (10 digits)"], ["line1", "Address line 1"], ["line2", "Address line 2 (optional)"], ["city", "City"], ["pincode", "PIN code"]].map(([k, l]) => <div key={k}><label className="lbl">{l}</label><input className="box-field" required={k !== "line2"} value={(f as Record<string, string | boolean>)[k] as string} onChange={(e) => set(k, e.target.value)} /></div>)}
          <div><label className="lbl">State</label><select className="box-field" value={f.state} onChange={(e) => set("state", e.target.value)}>{STATES.map((s) => <option key={s}>{s}</option>)}</select></div>
          <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" className="accent-[#124F42]" checked={f.isDefault} onChange={(e) => set("isDefault", e.target.checked)} />Set as default</label>
          <div className="sm:col-span-2"><button className="btn btn-green">Save address</button>{err && <span className="ml-4 text-vermilion">{err}</span>}</div>
        </form>
      )}
    </div>
  );
}

export function ProfileForm({ u }: { u: { name: string; phone: string; marketing: boolean; tracking: boolean; prefs: { orders: boolean; offers: boolean; journal: boolean } } }) {
  const router = useRouter();
  const [f, setF] = useState(u); const [msg, setMsg] = useState("");
  return (
    <form className="max-w-lg space-y-5" onSubmit={async (e) => { e.preventDefault(); const r = await post("profile", { name: f.name, phone: f.phone, marketing: f.marketing, prefs: f.prefs, tracking: f.tracking }); setMsg(r.ok ? "Saved." : r.j.error); router.refresh(); }}>
      <div><label className="lbl">Name</label><input className="box-field" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required /></div>
      <div><label className="lbl">Mobile</label><input className="box-field" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
      <fieldset className="space-y-2 text-[14px]"><legend className="lbl">Notification preferences</legend>
        {([["orders", "Order and shipping updates"], ["offers", "New arrivals and offers"], ["journal", "Journal stories"]] as const).map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" className="accent-[#124F42]" checked={f.prefs[k]} onChange={(e) => setF({ ...f, prefs: { ...f.prefs, [k]: e.target.checked } })} />{l}</label>)}
        <label className="flex items-center gap-2"><input type="checkbox" className="accent-[#124F42]" checked={f.marketing} onChange={(e) => setF({ ...f, marketing: e.target.checked })} />I consent to marketing emails</label>
        <label className="flex items-center gap-2"><input type="checkbox" className="accent-[#124F42]" checked={f.tracking} onChange={(e) => setF({ ...f, tracking: e.target.checked })} />Allow personalised recommendations from my browsing</label></fieldset>
      <button className="btn btn-green">Save changes</button> <span role="status" className="text-forest">{msg}</span>
    </form>
  );
}

export function DangerZone() {
  const router = useRouter(); const [pw, setPw] = useState(""); const [msg, setMsg] = useState("");
  return (
    <div className="mt-12 max-w-lg border border-vermilion/30 p-5"><p className="font-serif text-2xl">Delete account</p><p className="text-[13px] text-muted">This removes your profile and signs you out everywhere. Order records are retained for tax and legal reasons.</p>
      <div className="mt-3 flex gap-2"><input type="password" className="box-field" placeholder="Confirm password" value={pw} onChange={(e) => setPw(e.target.value)} /><button className="btn btn-red" onClick={async () => { if (!confirm("Delete your account permanently?")) return; const r = await fetch("/api/auth/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) }); const j = await r.json(); if (r.ok) { router.push("/"); router.refresh(); } else setMsg(j.error); }}>Delete</button></div><p className="mt-2 text-vermilion">{msg}</p></div>
  );
}

export function SignOut() {
  const router = useRouter();
  return <button className="btn btn-ghost !py-2" onClick={async () => { await fetch("/api/auth/logout", { method: "POST" }); localStorage.removeItem("polo.cart"); router.push("/"); router.refresh(); }}>Sign out</button>;
}

export function OrderRequest({ orderId, type }: { orderId: number; type: "cancel" | "return" }) {
  const router = useRouter(); const [reason, setReason] = useState(""); const [open, setOpen] = useState(false); const [msg, setMsg] = useState("");
  if (!open) return <button className="btn btn-ghost !py-2" onClick={() => setOpen(true)}>{type === "cancel" ? "Request cancellation" : "Request return"}</button>;
  return <div className="mt-2 max-w-md space-y-2"><textarea className="box-field" placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} /><button className="btn btn-green !py-2" onClick={async () => { const r = await post("order-request", { orderId, type, reason }); if (r.ok) { setMsg("Request sent. We will confirm shortly."); router.refresh(); } else setMsg(r.j.error); }}>Submit request</button><p role="status" className="text-[13px] text-muted">{msg}</p></div>;
}
