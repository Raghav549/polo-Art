"use client";
export type RzParams = { keyId: string; orderId: string; amount: number; name: string; email: string; phone: string };
type RzWindow = Window & { Razorpay?: new (o: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: { error?: { description?: string } }) => void) => void } };

function load() {
  return new Promise<boolean>((resolve) => {
    if ((window as RzWindow).Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = () => resolve(true); s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

/** Opens Razorpay Checkout. Success is only reported after the server has verified the signature. */
export async function payWithRazorpay(p: RzParams, hooks: { onPaid: () => void; onFail: (m: string) => void; onDismiss: () => void }) {
  if (!(await load())) return hooks.onFail("Could not load the payment window. Check your connection and try again.");
  const Rz = (window as RzWindow).Razorpay!;
  const rz = new Rz({
    key: p.keyId, order_id: p.orderId, amount: p.amount, currency: "INR", name: "Polo Art", description: "Madhubani artwork", prefill: { name: p.name, email: p.email, contact: p.phone },
    theme: { color: "#124F42" },
    handler: async (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
      const r = await fetch("/api/payments/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(resp) });
      if (r.ok) hooks.onPaid(); else hooks.onFail("We could not verify your payment yet. If money was debited it will be reconciled automatically — check your order page shortly.");
    },
    modal: { ondismiss: hooks.onDismiss },
  });
  rz.on("payment.failed", (r) => hooks.onFail(r.error?.description || "Payment failed. You can retry."));
  rz.open();
}
