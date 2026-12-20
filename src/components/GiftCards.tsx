"use client";
import { useState } from "react";
import { Artwork } from "./Artwork";
import { useShop } from "./Providers";
import type { ProductLite } from "@/lib/data";
import { inr } from "@/lib/format";

export function GiftCards({ cards }: { cards: ProductLite[] }) {
  const { add } = useShop();
  const [code, setCode] = useState(""); const [res, setRes] = useState("");
  return (
    <div>
      <div className="grid gap-6 md:grid-cols-3">{cards.map((c) => (
        <div key={c.id} className="group relative overflow-hidden bg-burgundy p-8 text-ivory dark-surface"><div className="absolute -right-8 -top-4 w-44 rotate-12 opacity-90 transition-transform duration-700 group-hover:rotate-[20deg]"><Artwork motif={c.motif} palette={c.palette === "mustard" ? "mustard" : "vermilion"} bare wobble={false} /></div>
          <p className="eyebrow plain !text-[#e7c46f]">Gift card</p><p className="mt-12 font-serif text-6xl">{inr(c.price)}</p><p className="mt-2 text-[13px] text-ivory/80">Delivered by email · never expires</p><button className="btn btn-light mt-6" onClick={() => add(c, "none", 1, true)}>Add to bag</button></div>
      ))}</div>
      {!cards.length && <p className="text-muted">Gift cards are not available right now.</p>}
      <div className="mt-14 max-w-md"><h2 className="font-serif text-3xl">Check a balance</h2>
        <form className="mt-3 flex gap-2" onSubmit={async (e) => { e.preventDefault(); const r = await fetch(`/api/giftcard?code=${encodeURIComponent(code)}`); const j = await r.json(); setRes(r.ok ? `Balance: ${inr(j.balance)}` : j.error); }}><input className="box-field uppercase" placeholder="GC-XXXXXXXX" value={code} onChange={(e) => setCode(e.target.value)} required /><button className="btn btn-green">Check</button></form><p role="status" className="mt-2 text-[14px]">{res}</p></div>
    </div>
  );
}
