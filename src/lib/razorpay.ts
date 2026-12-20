import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

const KEY_ID = () => process.env.RAZORPAY_KEY_ID || "";
const KEY_SECRET = () => process.env.RAZORPAY_KEY_SECRET || "";
export const razorpayEnabled = () => !!(KEY_ID() && KEY_SECRET());
export const razorpayKeyId = () => KEY_ID();

async function rzp<T>(path: string, init?: RequestInit): Promise<T> {
  const auth = Buffer.from(`${KEY_ID()}:${KEY_SECRET()}`).toString("base64");
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    ...init,
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Razorpay ${res.status}: ${JSON.stringify(json).slice(0, 300)}`);
  return json as T;
}

export async function createRazorpayOrder(amountInr: number, receipt: string, notes: Record<string, string>) {
  return rzp<{ id: string; amount: number; currency: string }>("/orders", {
    method: "POST",
    body: JSON.stringify({ amount: Math.round(amountInr * 100), currency: "INR", receipt, notes }),
  });
}

export async function fetchOrderPayments(rzpOrderId: string) {
  return rzp<{ items: { id: string; status: string; amount: number }[] }>(`/orders/${rzpOrderId}/payments`);
}

export async function refundPayment(paymentId: string, amountInr: number) {
  return rzp<{ id: string; status: string }>(`/payments/${paymentId}/refund`, {
    method: "POST",
    body: JSON.stringify({ amount: Math.round(amountInr * 100) }),
  });
}

function safeEq(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function verifyPaymentSignature(orderId: string, paymentId: string, signature: string) {
  const expected = createHmac("sha256", KEY_SECRET()).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEq(expected, signature);
}

export function verifyWebhookSignature(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEq(expected, signature);
}
