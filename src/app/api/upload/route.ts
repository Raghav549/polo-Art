import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { rateLimit } from "@/lib/auth";

const TYPES: Record<string, { ext: string; magic: number[] }> = {
  "image/jpeg": { ext: "jpg", magic: [0xff, 0xd8, 0xff] }, "image/png": { ext: "png", magic: [0x89, 0x50, 0x4e, 0x47] }, "image/webp": { ext: "webp", magic: [0x52, 0x49, 0x46, 0x46] },
};
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), "uploads");

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  if (!rateLimit(`up:${ip}`, 10, 60_000)) return NextResponse.json({ error: "Too many uploads. Please wait." }, { status: 429 });
  const fd = await req.formData().catch(() => null);
  const f = fd?.get("file");
  if (!(f instanceof File)) return NextResponse.json({ error: "No file received." }, { status: 400 });
  const t = TYPES[f.type];
  if (!t) return NextResponse.json({ error: "Only JPG, PNG or WebP images are allowed." }, { status: 415 });
  if (f.size > 4 * 1024 * 1024) return NextResponse.json({ error: "Image must be 4 MB or smaller." }, { status: 413 });
  const buf = Buffer.from(await f.arrayBuffer());
  if (!t.magic.every((b, i) => buf[i] === b)) return NextResponse.json({ error: "File content does not match its type." }, { status: 415 });
  const name = `${randomBytes(12).toString("hex")}.${t.ext}`;
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name), buf);
  return NextResponse.json({ url: `/api/files/${name}` });
}
