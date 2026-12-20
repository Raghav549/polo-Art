import { NextResponse } from "next/server";
import { listProducts } from "@/lib/data";

export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") || "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 40);
  if (!ids.length) return NextResponse.json({ items: [] });
  return NextResponse.json(await listProducts({ ids, pageSize: 40 }));
}
