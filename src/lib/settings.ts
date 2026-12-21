import "server-only";
import { eq } from "drizzle-orm";
import { databaseRecentlyUnavailable, db } from "@/db";
import { settings } from "@/db/schema";

export type HeroSlide = {
  eyebrow: string; headlineA: string; headlineEm: string; headlineB: string; body: string;
  ctaLabel: string; ctaHref: string; motif: string; palette: string; tone: "vermilion" | "burgundy" | "indigo" | "forest";
};

export type SiteSettings = {
  announcement: string;
  socialHandle: string;
  instagramUrl: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  freeShippingThreshold: number;
  flatShipping: number;
  framePrice: number;
  giftWrapPrice: number;
  gstPercent: number;
  codEnabled: boolean;
  codMax: number;
  maintenance: boolean;
  artistPortal: boolean;
  hero: HeroSlide[];
  sections: { id: string; visible: boolean }[];
  newsletterHeadline: string;
  heritageHeadline: string;
};

export const SECTION_LABELS: Record<string, string> = {
  marquee: "Style marquee", stats: "Story & statistics", collections: "Collection showcase", heritage: "Heritage storytelling",
  featured: "Featured artwork", campaign: "Interior campaign", bestsellers: "Best sellers", arrivals: "New arrivals",
  originals: "One-of-a-kind originals", limited: "Limited editions", affordable: "Affordable art", collectors: "Collector's selection",
  recent: "Recently viewed", discover: "Interactive discovery", social: "Social gallery", reviews: "Customer reviews", newsletter: "Newsletter",
};

export const DEFAULTS: SiteSettings = {
  announcement: "Complimentary insured shipping on orders above ₹5,000 · Every original is signed and comes with a certificate",
  socialHandle: "@poloart.studio",
  instagramUrl: "https://instagram.com/",
  contactEmail: "hello@poloart.example",
  contactPhone: "+91 00000 00000",
  address: "Polo Art Studio, Madhubani, Bihar, India",
  freeShippingThreshold: 5000,
  flatShipping: 250,
  framePrice: 1800,
  giftWrapPrice: 300,
  gstPercent: 5,
  codEnabled: true,
  codMax: 20000,
  maintenance: false,
  artistPortal: false,
  newsletterHeadline: "Letters from Mithila",
  heritageHeadline: "A Tradition, Painted by Hand.",
  hero: [
    { eyebrow: "Authentic Mithila art", headlineA: "Stories,", headlineEm: "Painted", headlineB: "Into Eternity.", body: "Hand-painted Madhubani art, drawn line by line with natural pigments on handmade paper — carried from the courtyards of Mithila to the walls of your home.", ctaLabel: "Explore Collection", ctaHref: "/shop", motif: "peacock", palette: "vermilion", tone: "vermilion" },
    { eyebrow: "Bharni & Kachni", headlineA: "Every Line,", headlineEm: "Breathes", headlineB: "A Memory.", body: "From richly filled Bharni to fine-lined Kachni, discover the visual languages that Mithila families have passed down for generations.", ctaLabel: "Shop Originals", ctaHref: "/shop?kind=original", motif: "fish", palette: "indigo", tone: "indigo" },
    { eyebrow: "Tree of Life", headlineA: "Roots In", headlineEm: "Mithila,", headlineB: "Branches Everywhere.", body: "Contemporary folk compositions and timeless mythology — curated for living rooms, galleries and quiet corners.", ctaLabel: "View Collections", ctaHref: "/collections", motif: "tree", palette: "forest", tone: "forest" },
  ],
  sections: Object.keys(SECTION_LABELS).map((id) => ({ id, visible: true })),
};

export async function getSettings(): Promise<SiteSettings> {
  if (databaseRecentlyUnavailable()) return DEFAULTS;
  try {
    const rows = await db.select().from(settings).where(eq(settings.key, "site")).limit(1);
    const v = (rows[0]?.value || {}) as Partial<SiteSettings>;
    const merged = { ...DEFAULTS, ...v };
    const known = new Set(merged.sections.map((s) => s.id));
    for (const s of DEFAULTS.sections) if (!known.has(s.id)) merged.sections.push(s);
    return merged;
  } catch {
    return DEFAULTS;
  }
}

export async function saveSettings(patch: Partial<SiteSettings>) {
  const cur = await getSettings();
  const value = { ...cur, ...patch };
  await db.insert(settings).values({ key: "site", value }).onConflictDoUpdate({ target: settings.key, set: { value, updatedAt: new Date() } });
}
