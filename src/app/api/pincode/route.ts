import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";
import { zoneFor } from "@/lib/orders";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const pin = u.searchParams.get("pin") || "";
  const sub = parseInt(u.searchParams.get("sub") || "0", 10) || 0;
  if (!/^[1-9][0-9]{5}$/.test(pin)) return NextResponse.json({ error: "Enter a valid 6-digit PIN code." }, { status: 400 });
  const s = await getSettings();
  const z = zoneFor(pin);
  const shipping = sub >= s.freeShippingThreshold ? 0 : Math.round((s.flatShipping * z.mult) / 10) * 10;
  return NextResponse.json({ pin, zone: z.zone, label: z.label, days: z.days, shipping, note: "Serviceability is confirmed at dispatch; remote PIN codes may take longer." });
}
