import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { userState } from "@/db/schema";
import { getUser } from "@/lib/auth";

export async function GET() {
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [s] = await db.select().from(userState).where(eq(userState.userId, u.id));
  return NextResponse.json({ cart: s?.cart || [], wishlist: s?.wishlist || [] });
}

const Body = z.object({
  cart: z.array(z.object({ id: z.number().int(), qty: z.number().int().min(1).max(10), framing: z.string().max(10) })).max(50),
  wishlist: z.array(z.number().int()).max(200),
});

export async function PUT(req: Request) {
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid" }, { status: 400 });
  await db.insert(userState).values({ userId: u.id, ...parsed.data }).onConflictDoUpdate({ target: userState.userId, set: { ...parsed.data, updatedAt: new Date() } });
  return NextResponse.json({ ok: true });
}
