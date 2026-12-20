"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { H } from "@/components/motion";

export default function Track() {
  const router = useRouter(); const [n, setN] = useState(""); const [e, setE] = useState("");
  return (
    <div className="page-top wrap pb-10"><H as="h1" text="Track your *order*" className="h-xl" />
      <form className="mt-10 max-w-md space-y-5" onSubmit={(ev) => { ev.preventDefault(); router.push(`/order/${n.trim().toUpperCase()}?email=${encodeURIComponent(e.trim())}`); }}>
        <div><label className="lbl" htmlFor="tn">Order number</label><input id="tn" className="field" required placeholder="PA-250101-ABC123" value={n} onChange={(x) => setN(x.target.value)} /></div>
        <div><label className="lbl" htmlFor="te">Email used at checkout</label><input id="te" type="email" className="field" required value={e} onChange={(x) => setE(x.target.value)} /></div>
        <button className="btn btn-green">Track</button></form></div>
  );
}
