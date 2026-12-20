"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { payWithRazorpay } from "./razorpay";

export function RetryPayment({ number, email }: { number: string; email: string }) {
  const router = useRouter(); const [msg, setMsg] = useState("");
  return (
    <div className="mt-3"><button className="btn btn-green" onClick={async () => {
      setMsg("");
      const r = await fetch("/api/checkout/retry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ number, email }) });
      const j = await r.json();
      if (!r.ok) { setMsg(j.error); router.refresh(); return; }
      await payWithRazorpay(j.razorpay, { onPaid: () => { router.refresh(); }, onFail: setMsg, onDismiss: () => setMsg("Payment window closed.") });
    }}>Complete payment</button><p role="status" className="mt-2 text-[13px] text-vermilion">{msg}</p></div>
  );
}
