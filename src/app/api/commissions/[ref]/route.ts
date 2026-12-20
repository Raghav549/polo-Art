import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { commissions } from "@/db/schema";
import { getUser } from "@/lib/auth";

export async function POST(req: Request, ctx: { params: Promise<{ ref: string }> }) {
  const { ref } = await ctx.params;
  const b = await req.json().catch(() => ({}));
  const [c] = await db.select().from(commissions).where(eq(commissions.ref, ref));
  if (!c) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const u = await getUser();
  const allowed = (u && u.id === c.userId) || (b.email && String(b.email).toLowerCase() === c.email);
  if (!allowed) return NextResponse.json({ error: "Not authorised" }, { status: 403 });
  const note = String(b.note || "").slice(0, 600);
  const log = (t: string) => [...c.progress, { at: new Date().toISOString(), note: t }];
  if (b.action === "accept" && c.status === "quoted") await db.update(commissions).set({ status: "accepted", progress: log("Customer approved the quotation. The studio will share advance-payment details and begin painting.") }).where(eq(commissions.id, c.id));
  else if (b.action === "revise" && ["quoted", "in_progress"].includes(c.status)) await db.update(commissions).set({ status: c.status === "quoted" ? "requested" : c.status, progress: log(`Revision requested: ${note || "(no details)"}`) }).where(eq(commissions.id, c.id));
  else if (b.action === "decline" && c.status === "quoted") await db.update(commissions).set({ status: "declined", progress: log("Customer declined the quotation.") }).where(eq(commissions.id, c.id));
  else return NextResponse.json({ error: "That action is not available right now." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
