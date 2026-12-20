export const inr = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export const compact = (n: number) => new Intl.NumberFormat("en-IN").format(n);

export const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export const cm = (inches: number) => Math.round(inches * 2.54 * 10) / 10;

export const dimsLabel = (w: number, h: number) => `${w} × ${h} in (${cm(w)} × ${cm(h)} cm)`;

export const dateLabel = (d: Date | string) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export const KIND_LABEL: Record<string, string> = {
  original: "Original handmade painting",
  reproduction: "Reproduction",
  print: "Fine-art print",
  made_to_order: "Made to order",
  giftcard: "Gift card",
  accessory: "Handcrafted accessory",
};

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export function parseIntSafe(v: unknown, d = 0) {
  const n = parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) ? n : d;
}
