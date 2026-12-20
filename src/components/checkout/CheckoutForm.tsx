"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useShop } from "../Providers";
import { ArtImage } from "../ProductCard";
import { STATES } from "../account/AccountPanels";
import { payWithRazorpay } from "./razorpay";
import { inr } from "@/lib/format";

type Addr = { name: string; phone: string; line1: string; line2: string; city: string; state: string; pincode: string };
const blank: Addr = { name: "", phone: "", line1: "", line2: "", city: "", state: "Bihar", pincode: "" };
type Saved = Addr & { id: number; isDefault: boolean };
type Q = { lines: { id: number; title: string; qty: number; framing: string; lineTotal: number }[]; subtotal: number; discount: number; couponMsg: string; couponOk: boolean; shipping: number; wrap: number; giftCardAmount: number; giftMsg: string; giftOk: boolean; total: number; gstIncluded: number; gstPercent: number; issues: string[]; hasGift: boolean; zone: { label: string; days: string } };

async function sha(s: string) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].slice(0, 6).map((x) => x.toString(16).padStart(2, "0")).join(""); }

export function CheckoutForm({ user, saved }: { user: { email: string; name: string; phone: string } | null; saved: Saved[] }) {
  const router = useRouter();
  const { items, clear, linePrice } = useShop();
  const live = items.filter((i) => !i.saved);
  const [email, setEmail] = useState(user?.email || ""); const [phone, setPhone] = useState(user?.phone || "");
  const def = saved.find((s) => s.isDefault) || saved[0];
  const [ship, setShip] = useState<Addr>(def ? { name: def.name, phone: def.phone, line1: def.line1, line2: def.line2 || "", city: def.city, state: def.state, pincode: def.pincode } : { ...blank, name: user?.name || "" });
  const [same, setSame] = useState(true); const [bill, setBill] = useState<Addr>(blank);
  const [coupon, setCoupon] = useState(""); const [gift, setGift] = useState(""); const [wrap, setWrap] = useState(false); const [giftMsg, setGiftMsg] = useState(""); const [note, setNote] = useState("");
  const [cfg, setCfg] = useState<{ razorpay: boolean; cod: boolean; codMax: number; giftWrap: number } | null>(null);
  const [method, setMethod] = useState<"razorpay" | "cod">("cod");
  const [q, setQ] = useState<Q | null>(null);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [pending, setPending] = useState<{ number: string; email: string } | null>(null);
  const pinOk = /^[1-9][0-9]{5}$/.test(ship.pincode);

  useEffect(() => { setCoupon(sessionStorage.getItem("polo.coupon") || ""); setGift(sessionStorage.getItem("polo.gift") || ""); fetch("/api/checkout/config").then((r) => r.json()).then((c) => { setCfg(c); setMethod(c.razorpay ? "razorpay" : "cod"); }); }, []);
  const key = JSON.stringify(live.map((i) => [i.id, i.qty, i.framing]));
  useEffect(() => {
    if (!live.length) return;
    const t = setTimeout(async () => {
      const r = await fetch("/api/quote", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: live.map((i) => ({ productId: i.id, qty: i.qty, framing: i.framing })), coupon: coupon || undefined, giftCode: gift || undefined, pincode: pinOk ? ship.pincode : undefined, giftWrap: wrap }) });
      if (r.ok) setQ(await r.json());
    }, 300);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, coupon, gift, ship.pincode, wrap]);

  const codBlocked = !cfg?.cod || !!q?.hasGift || (q ? q.total > (cfg?.codMax ?? 0) : false);
  const noMethod = cfg && !cfg.razorpay && codBlocked;
  const sub = useMemo(() => live.reduce((a, i) => a + linePrice(i), 0), [live, linePrice]);

  async function place(e: React.FormEvent) {
    e.preventDefault(); setErr("");
    if (!live.length) return setErr("Your bag is empty.");
    if (!/^[6-9]\d{9}$/.test(phone)) return setErr("Enter a valid 10-digit mobile number.");
    if (!pinOk) return setErr("Enter a valid 6-digit PIN code.");
    setBusy(true);
    const idemBase = sessionStorage.getItem("polo.idem") || crypto.randomUUID(); sessionStorage.setItem("polo.idem", idemBase);
    const idempotencyKey = `${idemBase}-${await sha(key + method + ship.pincode + coupon + gift + wrap)}`;
    const toApi = (a: Addr) => ({ ...a, line2: a.line2 || undefined });
    const r = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ items: live.map((i) => ({ productId: i.id, qty: i.qty, framing: i.framing })), email, phone, shipping: toApi({ ...ship, phone: ship.phone || phone }), billing: same ? undefined : toApi(bill), method, coupon: q?.couponOk ? coupon : undefined, giftCode: q?.giftOk ? gift : undefined, giftWrap: wrap, giftMessage: giftMsg || undefined, note: note || undefined, idempotencyKey }) });
    const j = await r.json(); setBusy(false);
    if (!r.ok) return setErr(j.error || "Could not place your order.");
    const done = () => { clear(); sessionStorage.removeItem("polo.idem"); sessionStorage.removeItem("polo.coupon"); sessionStorage.removeItem("polo.gift"); router.push(`/order/${j.number}?email=${encodeURIComponent(j.email)}&new=1`); };
    if (j.razorpay) {
      setPending({ number: j.number, email: j.email });
      await payWithRazorpay(j.razorpay, { onPaid: done, onFail: setErr, onDismiss: () => setErr("Payment was not completed. Your artworks are held for 20 minutes — you can retry below.") });
    } else done();
  }
  const addrFields = ({ a, set, p }: { a: Addr; set: (a: Addr) => void; p: string }) => (
    <div className="grid gap-4 sm:grid-cols-2">
      <div><label className="lbl" htmlFor={`${p}n`}>Full name</label><input id={`${p}n`} className="box-field" required autoComplete="name" value={a.name} onChange={(e) => set({ ...a, name: e.target.value })} /></div>
      <div><label className="lbl" htmlFor={`${p}ph`}>Mobile</label><input id={`${p}ph`} className="box-field" inputMode="numeric" maxLength={10} autoComplete="tel-national" value={a.phone} onChange={(e) => set({ ...a, phone: e.target.value.replace(/\D/g, "") })} /></div>
      <div className="sm:col-span-2"><label className="lbl" htmlFor={`${p}l1`}>Address</label><input id={`${p}l1`} className="box-field" required autoComplete="address-line1" value={a.line1} onChange={(e) => set({ ...a, line1: e.target.value })} /></div>
      <div className="sm:col-span-2"><label className="lbl" htmlFor={`${p}l2`}>Apartment, landmark (optional)</label><input id={`${p}l2`} className="box-field" autoComplete="address-line2" value={a.line2} onChange={(e) => set({ ...a, line2: e.target.value })} /></div>
      <div><label className="lbl" htmlFor={`${p}pc`}>PIN code</label><input id={`${p}pc`} className="box-field" inputMode="numeric" maxLength={6} required autoComplete="postal-code" aria-invalid={a.pincode.length > 0 && !/^[1-9][0-9]{5}$/.test(a.pincode)} value={a.pincode} onChange={(e) => set({ ...a, pincode: e.target.value.replace(/\D/g, "") })} /></div>
      <div><label className="lbl" htmlFor={`${p}c`}>City</label><input id={`${p}c`} className="box-field" required autoComplete="address-level2" value={a.city} onChange={(e) => set({ ...a, city: e.target.value })} /></div>
      <div><label className="lbl" htmlFor={`${p}s`}>State</label><select id={`${p}s`} className="box-field" value={a.state} onChange={(e) => set({ ...a, state: e.target.value })}>{STATES.map((s) => <option key={s}>{s}</option>)}</select></div>
      <div><label className="lbl">Country</label><input className="box-field bg-cream/60" value="India" readOnly /></div>
    </div>
  );

  if (!live.length && !pending) return <div className="py-24 text-center"><p className="font-serif text-4xl">Your bag is empty</p><Link href="/shop" className="btn btn-green mt-6">Explore the gallery</Link></div>;
  return (
    <form onSubmit={place} className="grid gap-12 lg:grid-cols-12">
      <div className="space-y-12 lg:col-span-7">
        <section><h2 className="font-serif text-3xl">Contact</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2"><div><label className="lbl" htmlFor="ce">Email</label><input id="ce" type="email" required autoComplete="email" className="box-field" value={email} onChange={(e) => setEmail(e.target.value)} /></div><div><label className="lbl" htmlFor="cph">Mobile</label><input id="cph" required inputMode="numeric" maxLength={10} autoComplete="tel-national" className="box-field" value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} /></div></div>
          {!user && <p className="mt-2 text-[12.5px] text-muted">Checking out as a guest. <Link className="underline" href="/account/login?next=/checkout">Sign in</Link> to use saved addresses.</p>}</section>
        <section><h2 className="font-serif text-3xl">Shipping address</h2>
          {saved.length > 0 && <div className="mt-3 flex flex-wrap gap-2">{saved.map((s) => <button type="button" key={s.id} className="chip" onClick={() => setShip({ name: s.name, phone: s.phone, line1: s.line1, line2: s.line2 || "", city: s.city, state: s.state, pincode: s.pincode })}>{s.name}, {s.pincode}</button>)}</div>}
          <div className="mt-4">{addrFields({ a: ship, set: setShip, p: "s" })}</div>
          {pinOk && q && <p className="mt-3 text-[13px] text-forest">Delivering to {q.zone.label} · estimated {q.zone.days} working days</p>}
          <label className="mt-5 flex items-center gap-2 text-[14px]"><input type="checkbox" className="accent-[#124F42]" checked={same} onChange={(e) => setSame(e.target.checked)} />Billing address is the same as shipping</label>
          {!same && <div className="mt-4"><h3 className="mb-3 font-serif text-2xl">Billing address</h3>{addrFields({ a: bill, set: setBill, p: "b" })}</div>}</section>
        <section><h2 className="font-serif text-3xl">Gifting</h2>
          <label className="mt-3 flex items-center gap-2 text-[14px]"><input type="checkbox" className="accent-[#124F42]" checked={wrap} onChange={(e) => setWrap(e.target.checked)} />Gift wrap my order (+{inr(cfg?.giftWrap ?? 300)})</label>
          <textarea className="box-field mt-3" maxLength={300} placeholder="Gift message (optional, printed on a handwritten card)" value={giftMsg} onChange={(e) => setGiftMsg(e.target.value)} />
          <input className="box-field mt-3" maxLength={500} placeholder="Delivery notes (optional)" value={note} onChange={(e) => setNote(e.target.value)} /></section>
        <section><h2 className="font-serif text-3xl">Payment</h2>
          <div className="mt-4 space-y-3" role="radiogroup" aria-label="Payment method">
            <label className={`flex cursor-pointer items-start gap-3 border p-4 ${method === "razorpay" ? "border-forest bg-forest/5" : "border-ink/20"} ${!cfg?.razorpay ? "opacity-60" : ""}`}><input type="radio" name="pm" className="mt-1 accent-[#124F42]" disabled={!cfg?.razorpay} checked={method === "razorpay"} onChange={() => setMethod("razorpay")} /><span><b>UPI, cards &amp; net banking</b><br /><span className="text-[12.5px] text-muted">{cfg?.razorpay ? "Secure payment via Razorpay. Your artwork is reserved for 20 minutes." : "Online payments are not enabled on this store yet (Razorpay keys not configured)."}</span></span></label>
            <label className={`flex cursor-pointer items-start gap-3 border p-4 ${method === "cod" ? "border-forest bg-forest/5" : "border-ink/20"} ${codBlocked ? "opacity-60" : ""}`}><input type="radio" name="pm" className="mt-1 accent-[#124F42]" disabled={codBlocked} checked={method === "cod"} onChange={() => setMethod("cod")} /><span><b>Cash on delivery</b><br /><span className="text-[12.5px] text-muted">{!cfg?.cod ? "Not available." : q?.hasGift ? "Not available for gift cards." : q && q.total > cfg.codMax ? `Available for orders up to ${inr(cfg.codMax)}.` : "Pay when your artwork arrives."}</span></span></label>
          </div>
          {q?.total === 0 && <p className="mt-3 text-[13px] text-forest">Your gift card covers the full amount — no payment needed.</p>}
          {noMethod && q?.total !== 0 && <p className="mt-3 text-vermilion" role="alert">No payment method is currently available. Please contact us to complete your order.</p>}</section>
      </div>
      <aside className="lg:col-span-5"><div className="bg-cream/70 p-6 lg:sticky lg:top-8">
        <h2 className="font-serif text-3xl">Order summary</h2>
        <ul className="mt-4 divide-y divide-ink/10">{live.map((i) => <li key={`${i.id}-${i.framing}`} className="flex gap-3 py-3"><div className="w-14 shrink-0 bg-ivory p-1"><ArtImage p={i} /></div><div className="flex-1 text-[13.5px]"><p className="font-serif text-lg leading-tight">{i.title}</p><p className="text-muted">{i.framing === "none" ? "Unframed" : i.framing === "wood" ? "Teak frame" : "Black frame"} · Qty {i.qty}</p></div><b className="text-[14px]">{inr(linePrice(i))}</b></li>)}</ul>
        <div className="mt-4 grid grid-cols-2 gap-3"><div><label className="lbl" htmlFor="co">Coupon</label><input id="co" className="box-field uppercase !py-2" value={coupon} onChange={(e) => setCoupon(e.target.value)} /></div><div><label className="lbl" htmlFor="gcd">Gift card</label><input id="gcd" className="box-field uppercase !py-2" value={gift} onChange={(e) => setGift(e.target.value)} /></div></div>
        {coupon && q?.couponMsg && <p className={`mt-1 text-[12px] ${q.couponOk ? "text-forest" : "text-vermilion"}`}>{q.couponMsg}</p>}{gift && q?.giftMsg && <p className={`mt-1 text-[12px] ${q.giftOk ? "text-forest" : "text-vermilion"}`}>{q.giftMsg}</p>}
        <dl className="mt-5 space-y-2 border-t border-ink/15 pt-4 text-[14px]">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{inr(q?.subtotal ?? sub)}</dd></div>
          {!!q?.discount && <div className="flex justify-between text-forest"><dt>Discount</dt><dd>−{inr(q.discount)}</dd></div>}
          <div className="flex justify-between"><dt>Shipping</dt><dd>{q ? (q.shipping ? inr(q.shipping) : "Free") : "—"}</dd></div>
          {!!q?.wrap && <div className="flex justify-between"><dt>Gift wrapping</dt><dd>{inr(q.wrap)}</dd></div>}
          {!!q?.giftCardAmount && <div className="flex justify-between text-forest"><dt>Gift card</dt><dd>−{inr(q.giftCardAmount)}</dd></div>}
          <div className="flex justify-between border-t border-ink/15 pt-3 text-2xl"><dt className="font-serif">Total</dt><dd>{inr(q?.total ?? sub)}</dd></div>
          <p className="text-[11.5px] text-muted">Includes {q?.gstPercent ?? 5}% GST ({inr(q?.gstIncluded ?? 0)}). Prices in INR.</p>
        </dl>
        {q?.issues.map((m) => <p key={m} role="alert" className="mt-3 text-[13px] text-vermilion">{m}</p>)}
        {err && <p role="alert" className="mt-3 text-[13px] text-vermilion">{err}</p>}
        <button disabled={busy || !!q?.issues.length || (!!noMethod && q?.total !== 0)} className="btn btn-green btn-lg mt-5 w-full">{busy ? "Placing order…" : method === "razorpay" && q?.total !== 0 ? `Pay ${inr(q?.total ?? sub)}` : "Place order"}</button>
        {pending && <p className="mt-3 text-center text-[13px]"><Link className="underline" href={`/order/${pending.number}?email=${encodeURIComponent(pending.email)}`}>View pending order {pending.number}</Link> to retry payment.</p>}
        <p className="mt-3 text-center text-[11.5px] text-muted">By placing your order you agree to our <Link className="underline" href="/terms">Terms</Link> and <Link className="underline" href="/return-policy">Return Policy</Link>.</p>
      </div></aside>
    </form>
  );
}
