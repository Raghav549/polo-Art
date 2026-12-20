import { NextResponse } from "next/server";
import { getProduct, listProducts } from "@/lib/data";

export async function GET(_: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const row = await getProduct(slug);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { items } = await listProducts({ ids: [row.p.id], pageSize: 1 });
  if (!items[0]) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ lite: items[0], description: row.p.description, material: row.p.material, kind: row.p.kind });
}
