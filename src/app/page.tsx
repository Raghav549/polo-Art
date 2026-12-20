import type { ReactNode } from "react";
import { Hero } from "@/components/home/Hero";
import { Campaign, Featured, Heritage, Rail, Recent, Stats, type Stat } from "@/components/home/Sections";
import { CollectionShowcase, Discover, Marquee, NewsletterBanner, Reviews, SocialGallery, type Tile } from "@/components/home/Sections2";
import { getArtists, getBestsellers, getCollections, getFacets, getGallery, getSiteReviews, getStats, listProducts } from "@/lib/data";
import { getSettings } from "@/lib/settings";
import { SITE_URL } from "@/lib/format";

export default async function Home() {
  const s = await getSettings();
  const on = new Set(s.sections.filter((x) => x.visible).map((x) => x.id));
  const [stats, cols, artists, best, arrivals, originals, limited, affordable, collectors, featured, facets, gal, revs] = await Promise.all([
    getStats(), getCollections(), getArtists(), getBestsellers(8),
    listProducts({ sort: "newest", pageSize: 8 }), listProducts({ originalOnly: true, availability: "in-stock", pageSize: 8 }), listProducts({ limited: true, pageSize: 8 }),
    listProducts({ budgetMax: 5000, availability: "in-stock", sort: "price-asc", pageSize: 8 }), listProducts({ collectors: true, pageSize: 8 }), listProducts({ featured: true, pageSize: 4, availability: "in-stock" }),
    getFacets(), getGallery(), getSiteReviews(8),
  ]);

  const statList: Stat[] = [
    { value: stats.artworks, label: "Artworks available right now" },
    { value: stats.artists, label: "Artist studios on Polo Art" },
    stats.delivered >= 10 ? { value: stats.delivered, label: "Orders delivered" } : { value: stats.collections, label: "Collections to explore" },
    stats.reviews >= 5 ? { value: Math.round(stats.avgRating * 20), suffix: "%", label: `Average rating across ${stats.reviews} verified reviews` } : { value: 5, label: "Traditional styles of Mithila painting" },
  ];
  const tiles: Tile[] = gal.map(({ g, slug, title, price }) => ({ id: `g${g.id}`, imageUrl: g.imageUrl, photo: g.imageUrl || undefined, motif: g.motif, palette: g.palette, crop: g.crop, caption: g.caption || title || "", product: slug && title ? { slug, title, price: price ?? 0 } : null }));
  const photos: Tile[] = [
    { id: "p1", imageUrl: null, photo: "/images/pigments.jpg", motif: "", palette: "", crop: "40% 50%", caption: "Natural pigments and bamboo brushes — studio still life", product: null },
    { id: "p2", imageUrl: null, photo: "/images/paper-detail.jpg", motif: "", palette: "", crop: "50% 50%", caption: "Handmade paper with a deckled edge", product: null },
    { id: "p3", imageUrl: null, photo: "/images/room.jpg", motif: "", palette: "", crop: "60% 30%", caption: "A calm interior waiting for a painting", product: null },
  ];
  const mixed: Tile[] = []; tiles.forEach((t, i) => { mixed.push(t); if (i % 3 === 1 && photos.length) mixed.push(photos.shift()!); }); mixed.push(...photos);
  const campaignItems = featured.items.filter((p) => p.orientation !== "landscape").slice(0, 3);

  const blocks: Record<string, () => ReactNode> = {
    marquee: () => <Marquee words={["Bharni", "Kachni", "Godna", "Tantrik", "Kohbar", "Lotus", "Fish", "Peacock", "Sun & Moon"]} />,
    stats: () => <Stats stats={statList} note="These figures are counted live from our catalogue. As orders and verified reviews grow, they appear here — we never invent numbers." />,
    collections: () => <CollectionShowcase cols={cols.filter((c) => c.kind === "style").slice(0, 6)} />,
    heritage: () => <Heritage title={s.heritageHeadline} artists={artists.slice(0, 3).map(({ a }) => ({ name: a.name, slug: a.slug, specialty: a.specialty, motif: a.motif, palette: a.palette }))} />,
    featured: () => featured.items.length >= 3 ? <Featured main={featured.items[0]} side={featured.items.slice(1, 3)} /> : null,
    campaign: () => <Campaign items={campaignItems} />,
    bestsellers: () => <Rail id="best" eyebrow="Best sellers" title="Coveted by *our collectors.*" intro="Ranked automatically from real sales; until enough orders exist, our editors’ featured picks fill the shelf." items={best} href="/shop?sort=popular" hrefLabel="View all best sellers" />,
    arrivals: () => <Rail id="new" eyebrow="New arrivals" title="Fresh from the *studio.*" items={arrivals.items} href="/shop?sort=newest" tone="cream" />,
    originals: () => <Rail id="originals" eyebrow="One of a kind" title="Original *handmade* paintings" intro="Exactly one of each. Reserved the moment you check out, so no original is ever sold twice." items={originals.items} href="/shop?kind=original" />,
    limited: () => <Rail id="limited" eyebrow="Limited editions" title="Numbered *editions*" items={limited.items} href="/shop?limited=1" tone="cream" />,
    affordable: () => <Rail id="affordable" eyebrow="Affordable art" title="Begin your *collection*" intro="Paintings, prints and reproductions under ₹5,000." items={affordable.items} href="/shop?max=5000" />,
    collectors: () => <Rail id="collectors" eyebrow="Collector’s selection" title="For the *serious* eye" items={collectors.items} href="/shop?collectors=1" tone="cream" />,
    recent: () => <Recent />,
    discover: () => <Discover f={facets} />,
    social: () => <SocialGallery handle={s.socialHandle} url={s.instagramUrl} tiles={mixed} />,
    reviews: () => <Reviews reviews={revs.map(({ r, name, product, slug }) => ({ id: r.id, name: name.split(" ")[0] + (name.split(" ")[1] ? ` ${name.split(" ")[1][0]}.` : ""), rating: r.rating, body: r.body, product, slug, photo: r.photoUrl }))} />,
    newsletter: () => <NewsletterBanner headline={s.newsletterHeadline} />,
  };
  const site = { "@context": "https://schema.org", "@type": "WebSite", name: "Polo Art", url: SITE_URL, potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/search?q={search_term_string}`, "query-input": "required name=search_term_string" } };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(site) }} />
      <Hero slides={s.hero} />
      {s.sections.filter((x) => on.has(x.id)).map((x) => <div key={x.id}>{blocks[x.id]?.()}</div>)}
    </>
  );
}
