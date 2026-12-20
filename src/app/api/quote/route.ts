import { NextResponse } from "next/server";
import { z } from "zod";
import { quote } from "@/lib/orders";
import { rateLimit } from "@/lib/auth";

const Body = z.object({
  items: z.array(z.object({ productId: z.number().int(), qty: z.number().int().min(1).max(10), framing: z.string().max(10) })).max(50),
  coupon: z.string().max(40).optional(), giftCode: z.string().max(40).optional(), pincode: z.string().max(6).optional(), giftWrap: z.boolean().optional(),
});

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`quote:${ip}`, 90, 60_000)) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  const q = await quote(p.data.items, { coupon: p.data.coupon, giftCode: p.data.giftCode, pincode: p.data.pincode, giftWrap: p.data.giftWrap });
  return NextResponse.json({
    lines: q.lines.map((l) => ({ id: l.product.id, title: l.product.title, qty: l.qty, framing: l.framing, unit: l.product.priceInr, framingPrice: l.framingPrice, lineTotal: l.lineTotal, kind: l.product.kind })),
    subtotal: q.subtotal, discount: q.discount, couponMsg: q.couponMsg, couponOk: !!q.couponCode, shipping: q.shipping, wrap: q.wrap, giftCardAmount: q.giftCardAmount, giftMsg: q.giftMsg, giftOk: !!q.giftCode,
    total: q.total, gstIncluded: q.gstIncluded, gstPercent: q.gstPercent, issues: q.issues, zone: q.zone, hasGift: q.hasGift, freeThreshold: q.freeThreshold,
  });
}
