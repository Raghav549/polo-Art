import { NextResponse } from "next/server";
import { z } from "zod";
import { CheckoutError, createOrder } from "@/lib/orders";
import { getUser, rateLimit } from "@/lib/auth";
import { razorpayKeyId } from "@/lib/razorpay";

const Addr = z.object({
  name: z.string().trim().min(2).max(80), phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number."), line1: z.string().trim().min(3).max(150), line2: z.string().trim().max(150).optional(),
  city: z.string().trim().min(2).max(60), state: z.string().trim().min(2).max(60), pincode: z.string().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit PIN code."),
});
const Body = z.object({
  items: z.array(z.object({ productId: z.number().int(), qty: z.number().int().min(1).max(10), framing: z.string().max(10) })).min(1).max(50),
  email: z.string().trim().email().max(200), phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number."),
  shipping: Addr, billing: Addr.optional(), method: z.enum(["razorpay", "cod"]),
  coupon: z.string().max(40).optional(), giftCode: z.string().max(40).optional(), giftWrap: z.boolean().optional(), giftMessage: z.string().max(300).optional(), note: z.string().max(500).optional(),
  idempotencyKey: z.string().min(16).max(100),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`checkout:${ip}`, 12, 60_000)) return NextResponse.json({ error: "Too many attempts. Please wait a minute." }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: p.error.issues[0]?.message || "Please check your details." }, { status: 400 });
  const u = await getUser();
  try {
    const r = await createOrder({ ...p.data, userId: u?.id ?? null });
    const o = r.order;
    const rz = o.status === "pending_payment" && o.razorpayOrderId ? { keyId: razorpayKeyId(), orderId: o.razorpayOrderId, amount: o.total * 100, name: o.shippingAddress.name, email: o.email, phone: o.phone } : null;
    return NextResponse.json({ number: o.number, email: o.email, status: o.status, razorpay: rz });
  } catch (e) {
    if (e instanceof CheckoutError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("[checkout]", e);
    return NextResponse.json({ error: "We could not place your order. Please try again." }, { status: 500 });
  }
}
