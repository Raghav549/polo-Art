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

/**
 * Canonical site URL.
 *
 * `new URL(SITE_URL)` is used by the root layout's metadataBase, so a value
 * pasted without a protocol ("polo-art.vercel.app") or wrapped in quotes used to
 * throw during render — a build- and request-breaking mistake for a single typo.
 * The value is normalised instead, and falls back to the platform's own domain.
 */
function resolveSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || "").trim().replace(/^["']|["']$/g, "");
  const platformHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  let candidate = raw || (platformHost ? `https://${platformHost}` : "http://localhost:3000");
  if (!/^https?:\/\//i.test(candidate)) candidate = `https://${candidate.replace(/^\/+/, "")}`;
  candidate = candidate.replace(/\/+$/, "");
  try {
    new URL(candidate);
    return candidate;
  } catch {
    return "http://localhost:3000";
  }
}

export const SITE_URL = resolveSiteUrl();

export function parseIntSafe(v: unknown, d = 0) {
  const n = parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) ? n : d;
}
