import "dotenv/config";
import { eq, sql } from "drizzle-orm";
import { db } from "./index";
import { artists, collections, coupons, gallery, posts, productCollections, products, settings, users } from "./schema";
import { hashPassword } from "../lib/password";
import { slugify } from "../lib/format";

/* Demonstration content: every artwork here is procedurally drawn by the site (SVG) and every artist profile is a placeholder.
   Nothing below is a genuine handmade original. Remove it from Admin → Settings → "Remove demonstration content". */

const STYLES: Record<string, { tagline: string; description: string; motif: string; palette: string }> = {
  Bharni: { tagline: "Colour that fills every line", description: "Bharni means “filling”. Outlines are drawn first and then filled with rich, flat colour — vermilion, yellow, green, indigo — giving the style its jewel-like intensity.", motif: "peacock", palette: "vermilion" },
  Kachni: { tagline: "Fine lines, quiet rhythm", description: "Kachni is the line-driven style of Mithila painting. Hatching, stippling and delicate parallel strokes build form, usually in one or two restrained colours.", motif: "fish", palette: "paper" },
  Godna: { tagline: "Drawn from tattoo memory", description: "Godna takes its geometry from traditional body tattoos — dots, circles, simple floral and animal forms — and translates them into bold, minimal compositions.", motif: "elephant", palette: "paper" },
  Tantrik: { tagline: "Symbol, deity, devotion", description: "Tantrik paintings depict goddesses such as Kali and Durga along with sacred geometry and symbols used in ritual worship.", motif: "sun", palette: "burgundy" },
  Kohbar: { tagline: "The painted wedding chamber", description: "Kohbar art is painted on the walls of the nuptial room. Lotus, bamboo, fish and parrots are arranged in concentric forms that bless the couple with fertility and prosperity.", motif: "kohbar", palette: "burgundy" },
  "Contemporary Mithila": { tagline: "A living tradition, today", description: "Working in the grammar of Mithila painting — double borders, symbolic motifs, flat colour — contemporary artists bring new compositions, palettes and scales.", motif: "abstract", palette: "indigo" },
};
const THEMES: Record<string, { tagline: string; description: string; motif: string; palette: string }> = {
  "Radha Krishna": { tagline: "Devotion in dialogue", description: "The divine pair beneath the kadamba tree, painted in the profile style with large fish-shaped eyes.", motif: "krishna", palette: "vermilion" },
  "Ram Sita": { tagline: "Sita’s own Mithila", description: "Sita is said to have been born in the Mithila region. Scenes from her swayamvara and marriage to Ram are among the most cherished themes.", motif: "ram", palette: "forest" },
  "Tree of Life": { tagline: "Roots, branches, return", description: "Paired branches, birds and fruit rise from a single trunk — a symbol of continuity and abundance.", motif: "tree", palette: "forest" },
  Peacock: { tagline: "Beauty in full fan", description: "Associated with love, monsoon and Krishna, the peacock’s eyed feathers are a favourite subject.", motif: "peacock", palette: "vermilion" },
  Fish: { tagline: "Prosperity swims in pairs", description: "In Mithila, paired fish signify fertility, good fortune and auspicious beginnings.", motif: "fish", palette: "indigo" },
  Lotus: { tagline: "Purity above still water", description: "The lotus stands for purity, fertility and divine beauty, and anchors many Kohbar compositions.", motif: "lotus", palette: "mustard" },
  "Sun and Moon": { tagline: "Day and night in balance", description: "Sun and moon appear as life-giving and cooling forces — often painted with faces, rays and stars.", motif: "sunmoon", palette: "indigo" },
  "Village Life": { tagline: "The courtyard, painted", description: "Huts, ponds, trees and everyday figures — the village as the artists know it.", motif: "village", palette: "terracotta" },
  Nature: { tagline: "A garden in outline", description: "Flowering vines, birds and leaves drawn with the same care as the gods.", motif: "flora", palette: "forest" },
  Festivals: { tagline: "Lamps, processions, rangoli", description: "Diwali diyas, festive elephants and celebration scenes for joyful walls.", motif: "diya", palette: "vermilion" },
  "Wedding Art": { tagline: "Blessings for a beginning", description: "Auspicious kalash, paired figures and Kohbar compositions made to bless a new home.", motif: "wedding", palette: "mustard" },
  "Abstract Folk Art": { tagline: "Pattern as protagonist", description: "Traditional repeating forms — scales, rings, dots — freed from narrative.", motif: "abstract", palette: "burgundy" },
  "Home Decor": { tagline: "Gentle ways to begin", description: "Accessible prints, reproductions and smaller works for shelves, desks and gifting.", motif: "lotus", palette: "terracotta" },
};

const MOTIF_STORY: Record<string, string> = {
  fish: "Paired fish are a classic auspicious symbol in Mithila art, signifying fertility, abundance and good fortune; they are often painted for weddings and new beginnings.",
  peacock: "The peacock is associated with love, beauty and the arrival of monsoon, and with Krishna, who wears its feather in his crown.",
  lotus: "The lotus rises unstained from still water, and in Mithila it stands for purity, fertility and divine beauty.",
  sun: "The sun is painted as a life-giving presence with a face and radiating rays, a motif seen across ritual and household painting.",
  tree: "The tree of life — with paired branches, birds and fruit — is a symbol of continuity, family and abundance.",
  elephant: "The elephant is a symbol of royalty, strength and auspiciousness, and appears in procession and wedding imagery.",
  krishna: "Radha and Krishna are painted in profile with large, elongated eyes beneath a flowering tree, a beloved devotional subject.",
  ram: "Sita is traditionally regarded as born in Mithila, which is why scenes of Ram and Sita hold a special place in local painting.",
  wedding: "A pair of figures with an auspicious kalash is painted to bless a marriage, echoing the Kohbar tradition of decorating the nuptial chamber.",
  village: "Village scenes record the courtyard, pond, huts and trees of everyday life in rural Mithila.",
  sunmoon: "Sun and moon together describe the balance of day and night, warmth and coolness, in a single composition.",
  kohbar: "Kohbar compositions are built from concentric forms of lotus, bamboo, fish and birds, traditionally painted in the wedding chamber.",
  abstract: "Repeating rings, scales and dots turn the decorative grammar of Mithila painting into a pattern-led composition.",
  diya: "Lamps and rangoli mark festivals; the glowing diya stands for light, hope and welcome.",
  flora: "Flowering vines, leaves and birds show the Mithila artists’ deep attention to the natural world.",
};

const ARTISTS = [
  ["Demo Studio — Bharni", "Bharni", "peacock", "vermilion"], ["Demo Studio — Kachni", "Kachni", "fish", "paper"], ["Demo Studio — Godna", "Godna", "elephant", "paper"],
  ["Demo Studio — Tantrik", "Tantrik", "sun", "burgundy"], ["Demo Studio — Kohbar", "Kohbar", "kohbar", "burgundy"], ["Demo Studio — Contemporary", "Contemporary Mithila", "abstract", "indigo"],
] as const;

type P = [string, string, string, string, string, string, number, number, number, number, string, string, boolean?, number?];
// title, motif, palette, style, theme, kind, price, stock, w, h, color, extra tag (featured|collectors|limited), …
const PRODUCTS: P[] = [
  ["Monsoon Pair of Fish", "fish", "indigo", "Bharni", "Fish", "original", 12500, 1, 18, 24, "Blue", "featured"],
  ["Dance of the Peacock", "peacock", "vermilion", "Bharni", "Peacock", "original", 18500, 1, 22, 30, "Red", "featured"],
  ["Lotus Pond at Dawn", "lotus", "mustard", "Kachni", "Lotus", "original", 9800, 1, 16, 20, "Yellow", ""],
  ["Face of the Morning Sun", "sun", "mustard", "Bharni", "Sun and Moon", "original", 14500, 1, 18, 18, "Yellow", "featured"],
  ["Kalpavriksha — Tree of Life", "tree", "forest", "Bharni", "Tree of Life", "original", 24000, 1, 22, 30, "Green", "collectors"],
  ["Royal Procession Elephant", "elephant", "terracotta", "Bharni", "Festivals", "original", 16500, 1, 30, 22, "Orange", "collectors"],
  ["Radha and Krishna under the Kadamba", "krishna", "vermilion", "Bharni", "Radha Krishna", "original", 32000, 1, 22, 30, "Red", "collectors"],
  ["Ram and Sita in the Grove", "ram", "forest", "Bharni", "Ram Sita", "original", 28000, 1, 22, 30, "Green", "featured"],
  ["Kohbar Ghar Blessing", "kohbar", "burgundy", "Kohbar", "Wedding Art", "original", 21000, 1, 24, 24, "Red", "collectors"],
  ["Courtyard Village at Noon", "village", "paper", "Kachni", "Village Life", "original", 8200, 1, 20, 14, "Neutral", ""],
  ["Sun and Crescent Night", "sunmoon", "indigo", "Contemporary Mithila", "Sun and Moon", "original", 11800, 1, 16, 20, "Blue", ""],
  ["Diwali Lamps and Rangoli", "diya", "vermilion", "Bharni", "Festivals", "original", 7600, 1, 14, 18, "Red", ""],
  ["Garden of the Seven Blooms", "flora", "forest", "Contemporary Mithila", "Nature", "original", 6400, 1, 14, 18, "Green", ""],
  ["Scales of the Pond", "abstract", "indigo", "Contemporary Mithila", "Abstract Folk Art", "original", 5200, 1, 16, 16, "Blue", ""],
  ["Godna Fish Lines", "fish", "paper", "Godna", "Fish", "print", 2400, 25, 12, 16, "Neutral", ""],
  ["Tantrik Sun Yantra", "sun", "burgundy", "Tantrik", "Sun and Moon", "original", 17500, 1, 20, 20, "Red", ""],
  ["Peacock in Fine Line", "peacock", "paper", "Kachni", "Peacock", "original", 7200, 1, 14, 18, "Neutral", ""],
  ["Lotus Bloom Reproduction", "lotus", "vermilion", "Bharni", "Lotus", "reproduction", 3200, 20, 12, 16, "Red", ""],
  ["Shubh Vivah Kalash", "wedding", "mustard", "Bharni", "Wedding Art", "original", 19500, 1, 22, 30, "Yellow", "collectors"],
  ["Tree of Life Mini Print", "tree", "indigo", "Contemporary Mithila", "Tree of Life", "print", 2900, 30, 10, 10, "Blue", ""],
  ["Gaja Godna Reproduction", "elephant", "paper", "Godna", "Home Decor", "reproduction", 4200, 15, 12, 12, "Neutral", ""],
  ["Village Pond at Evening (Made to Order)", "village", "terracotta", "Contemporary Mithila", "Village Life", "made_to_order", 9500, 5, 20, 14, "Orange", ""],
  ["Radha Krishna Raas", "krishna", "mustard", "Kachni", "Radha Krishna", "original", 15500, 0, 18, 24, "Yellow", ""],
  ["Mithila Quilt of Rings", "abstract", "vermilion", "Contemporary Mithila", "Abstract Folk Art", "original", 13800, 1, 30, 22, "Red", ""],
  ["Dawn Lotus — Limited Edition of 25", "lotus", "indigo", "Contemporary Mithila", "Lotus", "print", 4800, 18, 14, 14, "Blue", "limited"],
  ["Festival Elephant Parade", "elephant", "mustard", "Bharni", "Festivals", "original", 22000, 1, 30, 22, "Yellow", ""],
  ["Wildflower Vine Print", "flora", "paper", "Kachni", "Nature", "print", 2100, 40, 10, 14, "Neutral", ""],
];

const ROOM_BY_THEME: Record<string, string> = {
  "Radha Krishna": "bedroom,meditation,gifting", "Ram Sita": "meditation,living-room", "Tree of Life": "living-room,office,gifting", Peacock: "living-room,dining-room", Fish: "dining-room,gifting",
  Lotus: "meditation,bedroom,office", "Sun and Moon": "bedroom,office", "Village Life": "dining-room,living-room", Nature: "office,bedroom", Festivals: "living-room,gifting",
  "Wedding Art": "gifting,bedroom,living-room", "Abstract Folk Art": "office,living-room", "Home Decor": "gifting,office",
};

const POSTS = [
  ["What Is Madhubani Painting? A Guide to Mithila Art", "Heritage", "lotus", "vermilion", "Origins, materials and meaning of one of India’s most recognisable folk art traditions.",
    "Madhubani painting, also called Mithila painting, is a folk art tradition from the Mithila region of Bihar and the adjoining parts of Nepal. The name comes from Madhubani, a district whose villages became closely associated with the art.\n\nFor generations, women painted the walls and floors of their homes for festivals, rituals and weddings. In 1934, after a major earthquake in Bihar, colonial officer William G. Archer documented paintings on the freshly exposed interior walls of village homes, bringing the tradition to wider attention. Later, artists began working on handmade paper and cloth, which allowed the art to travel.\n\nThe visual language is unmistakable: double-line borders, flat areas of colour, large expressive eyes, and a rich vocabulary of symbols — fish, peacocks, lotus, the sun, bamboo and trees. Traditionally, pigments were prepared from natural sources such as turmeric, flowers, leaves and lamp black, and applied with bamboo twigs wrapped in cotton or with fine nibs.\n\nToday Mithila painting spans several recognised styles — Bharni, Kachni, Godna, Tantrik and Kohbar — and a thriving contemporary movement."],
  ["Bharni, Kachni, Godna, Tantrik, Kohbar: The Styles of Mithila Painting", "Techniques", "peacock", "vermilion", "A short field guide to the five traditional styles and how to recognise each of them.",
    "Bharni, meaning ‘filling’, is the most colourful style. Outlines are drawn and then filled with flat, saturated colour.\n\nKachni relies on line. Artists build texture through hatching and stippling, typically using only one or two colours.\n\nGodna draws its simple geometry from traditional body tattoos, translating dots, circles and small floral forms into bold compositions.\n\nTantrik paintings depict deities such as Kali and Durga and symbols of ritual worship.\n\nKohbar is painted in the nuptial chamber, with concentric lotus, bamboo, fish and parrot motifs that invoke fertility and prosperity.\n\nOn Polo Art each artwork lists its style so you can browse by the visual language you love."],
  ["Natural Pigments and Handmade Paper in Mithila Art", "Techniques", "fish", "indigo", "How colour is traditionally prepared — and what to expect from a hand-painted surface.",
    "Traditional Mithila artists prepare colour from nature: turmeric for yellow, lamp black for black, flower and leaf extracts for reds and greens, and indigo for blue. Pigments are bound with natural gum so they hold on paper.\n\nHandmade paper has a visible tooth, fibres and slightly irregular edges. These are not flaws: they are signs the surface was made by hand. Colours on handmade paper can vary slightly from the photographs on screen, and no two originals are identical.\n\nMany contemporary artists also use stable artist-grade acrylic or poster colours. Every Polo Art listing states the exact materials used so you always know what you are buying."],
  ["How to Choose a Madhubani Painting for Your Living Room", "Guides", "tree", "forest", "Scale, colour, theme and placement — a practical guide for first-time collectors.",
    "Start with the wall. Measure the width available and aim for an artwork that fills roughly two-thirds of the wall above furniture. Our room preview tool lets you test sizes with your own photo.\n\nChoose colour deliberately. A vermilion and gold Bharni painting is a statement; an indigo or forest-green work is calmer; a Kachni line drawing sits quietly in minimal interiors.\n\nChoose theme with meaning. Fish and lotus are classic housewarming and wedding gifts; peacocks suit dining spaces; Tree of Life works well in entrances and offices.\n\nFinally, think about framing. A simple wooden frame protects the paper and lets the border breathe."],
  ["Caring for Paintings on Handmade Paper", "Care", "lotus", "mustard", "Light, humidity, glazing and handling — keeping your artwork beautiful for decades.",
    "Hang paintings away from direct sunlight, which fades natural pigments. Avoid kitchens and bathrooms, where steam and humidity can cause the paper to ripple or develop mould.\n\nUse a frame with glass or acrylic glazing and a mount so the paper never touches the glazing. Dust the frame, never the painting surface, and handle unframed paper by its edges with clean, dry hands.\n\nIn monsoon, keep rooms ventilated and place a few silica gel sachets behind large frames. Store unframed work flat, wrapped in acid-free tissue."],
  ["Kohbar: The Painted Wedding Chamber of Mithila", "Heritage", "kohbar", "burgundy", "Lotus, bamboo, fish and parrots — the symbolism of Mithila’s most intimate painting tradition.",
    "In Mithila, the Kohbar Ghar is the room where a newly married couple spends their first days together. Its walls are painted by the women of the family with symbols of love, fertility and prosperity.\n\nAt the centre is often a lotus enclosed in a bamboo grove. Bamboo, which grows in thick clusters, represents the growth of the family. Fish and parrots, which appear in pairs, speak of fertility and companionship. The sun and moon bless the union from above.\n\nToday Kohbar compositions are painted on paper and cloth and are a cherished wedding gift."],
];

const ROOM_STORIES = "";
void ROOM_STORIES;

export async function seedIfEmpty() {
  // administrator initialization
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@poloart.local").toLowerCase();
  const [hasAdmin] = await db.select({ n: sql<number>`count(*)::int` }).from(users).where(eq(users.role, "owner"));
  if (!hasAdmin.n) {
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (process.env.NODE_ENV === "production" && !adminPassword) {
      console.error("[polo-art] ADMIN_PASSWORD is required to create the initial production owner account.");
    } else {
      await db.insert(users).values({ email: adminEmail, name: "Polo Art Owner", passwordHash: hashPassword(adminPassword || "PoloArt@2026"), role: "owner", emailVerified: true }).onConflictDoNothing();
    }
  }
  // One transaction + an advisory lock: two serverless cold starts can never
  // insert the demonstration catalogue twice, and a timeout rolls back cleanly
  // instead of leaving a half-populated catalogue that blocks the next attempt.
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(918273645)`);
    const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(products);
    if (n > 0) return false;

    const artistRows = await tx.insert(artists).values(ARTISTS.map(([name, style, motif, palette]) => ({
      slug: slugify(name), name, specialty: style, motif, palette, isDemo: true,
      bio: `Placeholder profile for preview purposes. This studio entry stands in for a real ${style} artist until you add one in Admin → Artists. Demonstration artwork is generated by the website and is not a genuine handmade original.`,
    }))).returning();
    const artistByStyle = new Map<string, (typeof artistRows)[number]>(ARTISTS.map((a, i) => [a[1] as string, artistRows[i]]));

    const colRows = await tx.insert(collections).values([
      ...Object.entries(STYLES).map(([name, v], i) => ({ slug: slugify(name), name, kind: "style", sortOrder: i, featured: i < 6, ...v })),
      ...Object.entries(THEMES).map(([name, v], i) => ({ slug: slugify(name), name, kind: "theme", sortOrder: 20 + i, featured: false, ...v })),
    ]).returning();
    const colBySlug = new Map(colRows.map((c) => [c.slug, c.id]));

    let sku = 100;
    for (const [i, t] of PRODUCTS.entries()) {
      const [title, motif, palette, style, theme, kind, price, stock, w, h, color, tag] = t;
      const orientation = w === h ? "square" : w > h ? "landscape" : "portrait";
      const artist = artistByStyle.get(style) || artistRows[0];
      const isOriginal = kind === "original";
      const [row] = await tx.insert(products).values({
        slug: slugify(title), sku: `PA-${kind === "original" ? "OR" : kind === "print" ? "PR" : kind === "reproduction" ? "RP" : "MO"}-${sku++}`, title, artistId: artist.id,
        description: `${title} is a ${style} composition on the theme of ${theme.toLowerCase()}. ${MOTIF_STORY[motif]} This is demonstration artwork shown for preview purposes; replace it with your own catalogue in the admin dashboard.`,
        story: `${MOTIF_STORY[motif]} ${STYLES[style]?.description || ""}`,
        kind, style, theme, motif, palette, seed: i + 1, priceInr: price, compareAtInr: i % 7 === 3 ? Math.round(price * 1.15 / 100) * 100 : null,
        stock, widthIn: w, heightIn: h, orientation, dominantColor: color, year: 2025,
        material: isOriginal ? "Natural pigments on handmade paper" : kind === "made_to_order" ? "Pigments on handmade paper (painted after order)" : "Archival pigment print on 300gsm cotton rag paper",
        signed: isOriginal, editionSize: tag === "limited" ? 25 : null, featured: tag === "featured", collectors: tag === "collectors",
        weightGrams: Math.round(w * h * 2.2) + 300, rooms: ROOM_BY_THEME[theme] || "living-room", isDemo: true,
      }).returning();
      const links = [colBySlug.get(slugify(style)), colBySlug.get(slugify(theme)), price <= 7000 || kind !== "original" ? colBySlug.get("home-decor") : undefined].filter((x): x is number => !!x);
      await tx.insert(productCollections).values([...new Set(links)].map((collectionId) => ({ productId: row.id, collectionId }))).onConflictDoNothing();
    }
    await tx.insert(products).values([2500, 5000, 10000].map((v, i) => ({
      slug: `gift-card-${v}`, sku: `PA-GC-${v}`, title: `Polo Art Gift Card — ₹${v.toLocaleString("en-IN")}`, kind: "giftcard", style: "Gift", motif: "lotus", palette: i === 1 ? "mustard" : "vermilion", priceInr: v, stock: 9999,
      description: "A digital gift card, emailed instantly after payment, redeemable on any artwork.", framingAvailable: false, signed: false, seed: 40 + i, isDemo: false,
    })));

    await tx.insert(posts).values(POSTS.map(([title, category, motif, palette, excerpt, body], i) => ({
      slug: slugify(title), title, category, motif, palette, excerpt, body, publishedAt: new Date(Date.now() - i * 864e5 * 9),
    })));
    const prods = await tx.select({ id: products.id, motif: products.motif, palette: products.palette }).from(products).where(eq(products.kind, "original")).limit(10);
    await tx.insert(gallery).values(prods.map((p, i) => ({ motif: p.motif, palette: p.palette, productId: p.id, sortOrder: i, crop: ["50% 40%", "30% 60%", "70% 30%", "50% 50%"][i % 4], caption: "Detail from a demonstration artwork" })));
    await tx.insert(coupons).values({ code: "WELCOME10", type: "percent", value: 10, minSubtotal: 2000 }).onConflictDoNothing();
    await tx.insert(settings).values({ key: "demo", value: { enabled: true } }).onConflictDoNothing();
    return true;
  });
}

export async function removeDemo() {
  await db.delete(products).where(eq(products.isDemo, true));
  await db.delete(artists).where(eq(artists.isDemo, true));
  await db.delete(settings).where(eq(settings.key, "demo"));
}

if (process.argv[1]?.endsWith("seed.ts")) {
  seedIfEmpty().then((r) => { console.log(r ? "Seeded demonstration catalogue" : "Already seeded"); process.exit(0); }).catch((e) => { console.error(e); process.exit(1); });
}
