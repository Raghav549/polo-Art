import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, reviews } from "@/db/schema";
import { Artwork } from "@/components/Artwork";
import { Breadcrumbs } from "@/components/PageHeader";
import { Gallery } from "@/components/product/Gallery";
import { BuyBox } from "@/components/product/BuyBox";
import { HelpfulButton, InquiryForm, ReviewForm } from "@/components/product/ReviewBits";
import { Rail, Recent } from "@/components/home/Sections";
import { Accordion } from "@/components/Accordion";
import { getReviews, getProduct, listProducts, getCollectionIdsForProduct } from "@/lib/data";
import { getUser } from "@/lib/auth";
import { cm, dateLabel, dimsLabel, KIND_LABEL, SITE_URL } from "@/lib/format";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const row = await getProduct((await params).slug);
  if (!row) return {};
  const p = row.p;
  return {
    title: p.seoTitle || `${p.title} — ${KIND_LABEL[p.kind] || "Madhubani art"}`,
    description: (p.seoDescription || p.description).slice(0, 158),
    alternates: { canonical: `/artwork/${p.slug}` },
    openGraph: { title: p.title, description: p.description.slice(0, 200), type: "website", images: p.imageUrl ? [p.imageUrl] : undefined },
  };
}

export default async function ArtworkPage({ params, searchParams }: Params & { searchParams: Promise<{ rsort?: string }> }) {
  const { slug } = await params;
  const { rsort = "recent" } = await searchParams;
  const row = await getProduct(slug);
  if (!row) notFound();
  const { p, artist } = row;
  const [{ items }, revs, cols, user] = await Promise.all([listProducts({ ids: [p.id], pageSize: 1 }), getReviews(p.id, rsort), getCollectionIdsForProduct(p.id), getUser()]);
  const lite = items[0] ?? { id: p.id, slug: p.slug, title: p.title, artist: artist?.name ?? null, artistSlug: artist?.slug ?? null, kind: p.kind, style: p.style, theme: p.theme, motif: p.motif, palette: p.palette, seed: p.seed, imageUrl: p.imageUrl, price: p.priceInr, compareAt: p.compareAtInr, stock: p.stock, widthIn: p.widthIn, heightIn: p.heightIn, orientation: p.orientation, signed: p.signed, rating: 0, reviewCount: 0, isDemo: p.isDemo, editionSize: p.editionSize };
  const related = (await listProducts({ theme: p.theme ? [p.theme] : undefined, pageSize: 9 })).items.filter((x) => x.id !== p.id).slice(0, 6);
  const more = related.length < 4 ? (await listProducts({ style: [p.style], pageSize: 9 })).items.filter((x) => x.id !== p.id && !related.some((r) => r.id === x.id)) : [];
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: revs.filter((r) => r.r.rating === n).length }));
  const avg = revs.length ? revs.reduce((a, r) => a + r.r.rating, 0) / revs.length : 0;

  let canReview = false;
  if (user) {
    const bought = await db.select({ id: orders.id }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).where(and(eq(orders.userId, user.id), eq(orderItems.productId, p.id), inArray(orders.status, ["delivered"]))).limit(1);
    const mine = await db.select({ id: reviews.id }).from(reviews).where(and(eq(reviews.userId, user.id), eq(reviews.productId, p.id))).limit(1);
    canReview = bought.length > 0 && mine.length === 0;
  }
  const url = `${SITE_URL}/artwork/${p.slug}`;
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.title, description: p.description, sku: p.sku, image: p.imageUrl ? [p.imageUrl] : undefined,
    brand: { "@type": "Brand", name: "Polo Art" }, creator: artist ? { "@type": "Person", name: artist.name } : undefined,
    material: p.material, artform: "Madhubani painting", width: { "@type": "QuantitativeValue", value: cm(p.widthIn), unitCode: "CMT" }, height: { "@type": "QuantitativeValue", value: cm(p.heightIn), unitCode: "CMT" },
    offers: { "@type": "Offer", url, priceCurrency: "INR", price: p.priceInr, availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/SoldOut", itemCondition: "https://schema.org/NewCondition" },
    ...(revs.length ? { aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: revs.length } } : {}),
  };
  const spec: [string, string][] = [
    ["Type", KIND_LABEL[p.kind] || p.kind], ["Style", p.style], ["Theme", p.theme || "—"], ["Dimensions", dimsLabel(p.widthIn, p.heightIn)], ["Materials", p.material], ["Year", p.year ? String(p.year) : "—"],
    ["Signed", p.signed ? "Signed by the artist" : "Not signed"], ["Edition", p.editionSize ? `Limited edition of ${p.editionSize}` : p.kind === "original" ? "Unique — one of one" : "Open"], ["Dominant colour", p.dominantColor], ["SKU", p.sku], ["Packed weight", `${(p.weightGrams / 1000).toFixed(1)} kg, rigid insured packaging`],
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <div className="page-top wrap">
        <Breadcrumbs items={[["Home", "/"], ["Shop", "/shop"], [p.style, `/collections/${p.style.toLowerCase().replace(/\s+/g, "-")}`], [p.title]]} />
        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-7"><Gallery p={{ title: p.title, motif: p.motif, palette: p.palette, seed: p.seed, orientation: p.orientation, imageUrl: p.imageUrl, extra: p.gallery }} /></div>
          <div className="lg:col-span-5"><div className="lg:sticky lg:top-28">
            <span className="eyebrow plain">{KIND_LABEL[p.kind]}{p.isDemo && " · Demonstration artwork"}</span>
            <h1 className="h-display h-lg mt-2">{p.title}</h1>
            <p className="mt-2 text-[14px] text-muted">by {artist ? <Link className="underline" href={`/artists/${artist.slug}`}>{artist.name}</Link> : "Polo Art"} · {p.style} · {dimsLabel(p.widthIn, p.heightIn)}</p>
            {revs.length > 0 && <p className="mt-1 text-[13px]"><span className="text-gold">★</span> {avg.toFixed(1)} · <a href="#reviews" className="underline">{revs.length} review{revs.length > 1 ? "s" : ""}</a></p>}
            <p className="mt-5 text-[14.5px] text-muted">{p.description}</p>
            <div className="mt-6 border-t border-ink/10 pt-6"><BuyBox p={lite} kind={p.kind} framingAvailable={p.framingAvailable} shareUrl={url} /></div>
            <ul className="mt-6 space-y-1.5 text-[12.5px] text-muted"><li>✓ {p.kind === "original" ? "Signed, with a certificate of authenticity verifiable online" : "Clearly labelled as a " + (KIND_LABEL[p.kind] || "").toLowerCase()}</li><li>✓ 7-day return window for unframed, undamaged artworks (see <Link className="underline" href="/return-policy">policy</Link>)</li><li>✓ Packed in rigid, moisture-guarded packaging</li></ul>
          </div></div>
        </div>

        <div className="mt-20 grid gap-12 lg:grid-cols-12">
          <section className="lg:col-span-7" aria-labelledby="story-h">
            <h2 id="story-h" className="h-display h-md">The *story* behind it</h2>
            <div className="prose-art mt-5"><p>{p.story || p.description}</p><p>Mithila painting is traditionally drawn with natural pigments and bamboo twigs or fine nibs, with double-line borders framing the composition. Colours on handmade paper can vary slightly between screens and the artwork in hand.</p></div>
            {cols.length > 0 && <p className="mt-4 text-[13px]">Part of: {cols.map((c, i) => <span key={c.slug}>{i > 0 && ", "}<Link className="underline" href={`/collections/${c.slug}`}>{c.name}</Link></span>)}</p>}
          </section>
          <section className="lg:col-span-5" aria-label="Specifications"><dl className="divide-y divide-ink/10 border-y border-ink/10 text-[13.5px]">{spec.map(([k, v]) => <div key={k} className="flex justify-between gap-6 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>)}</dl></section>
        </div>

        <div className="mt-12 max-w-3xl">
          <Accordion items={[
            ["Care instructions", "Hang away from direct sunlight and humidity. Use a mount and glazing so the paper never touches the glass. Dust the frame, never the painting. See our Art Care Guide for full details."],
            ["Shipping, taxes & delivery", "Shipped across India in rigid packaging. Shipping is calculated by PIN code and is complimentary above the free-shipping threshold. Prices include GST. International shipping is not enabled at this time."],
            ["Returns & cancellations", "Unframed, undamaged artworks can be returned within 7 days of delivery. Made-to-order pieces are non-returnable once painting has begun. Cancel before dispatch from your account."],
            ["Authenticity & certificate", p.kind === "original" ? "Each original ships with a unique certificate of authenticity. Verify it at /certificate/your-code after your order is confirmed." : "This is not an original painting. It is clearly labelled as a " + (KIND_LABEL[p.kind] || "reproduction").toLowerCase() + " and does not carry an originality certificate."],
          ]} />
        </div>

        <section id="reviews" className="mt-20 scroll-mt-28" aria-labelledby="rev-h">
          <h2 id="rev-h" className="h-display h-md">Reviews</h2>
          {revs.length === 0 ? <p className="mt-3 text-muted">No reviews yet. Only customers who received this artwork can review it.</p> : (
            <div className="mt-6 grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4"><p className="font-serif text-6xl">{avg.toFixed(1)}</p><p className="text-gold">{"★".repeat(Math.round(avg))}</p><div className="mt-4 space-y-1.5">{dist.map((d) => <div key={d.n} className="flex items-center gap-2 text-[12px]"><span className="w-6">{d.n}★</span><div className="h-1.5 flex-1 bg-ink/10"><div className="h-full bg-gold" style={{ width: `${(d.c / revs.length) * 100}%` }} /></div><span className="w-5 text-right">{d.c}</span></div>)}</div>
                <p className="mt-5 text-[12px]">Sort: {[["recent", "Newest"], ["helpful", "Most helpful"], ["high", "Highest"], ["low", "Lowest"]].map(([v, l]) => <Link key={v} className={`link-u mr-3 ${rsort === v ? "on" : ""}`} href={`?rsort=${v}#reviews`}>{l}</Link>)}</p></div>
              <ul className="space-y-8 lg:col-span-8">{revs.map(({ r, name }) => (
                <li key={r.id} className="border-b border-ink/10 pb-6"><p className="text-gold">{"★".repeat(r.rating)}<span className="text-ink/20">{"★".repeat(5 - r.rating)}</span> <span className="ml-2 text-ink">{r.title}</span></p><p className="mt-2 text-[14px]">{r.body}</p>
                  {r.photoUrl && /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.photoUrl} alt="Customer photo" className="mt-3 h-28 w-28 object-cover" loading="lazy" />}
                  <p className="mt-2 text-[12px] text-muted">{name.split(" ")[0]} · <span className="text-forest">Verified purchase</span> · {dateLabel(r.createdAt)} · <HelpfulButton id={r.id} n={r.helpful} /></p>
                  {r.adminReply && <p className="mt-3 border-l-2 border-gold bg-cream/60 p-3 text-[13px]"><b>Polo Art:</b> {r.adminReply}</p>}</li>
              ))}</ul>
            </div>
          )}
          {canReview && <ReviewForm productId={p.id} />}
          {!user && <p className="mt-4 text-[13px] text-muted"><Link className="underline" href={`/account/login?next=/artwork/${p.slug}`}>Sign in</Link> to review artworks you have received.</p>}
        </section>

        <section className="mt-16 max-w-3xl" aria-labelledby="inq-h"><h2 id="inq-h" className="h-display h-md">Ask about this *artwork*</h2><div className="mt-5"><InquiryForm productId={p.id} title={p.title} defaultEmail={user?.email} defaultName={user?.name} /></div></section>
        <div className="mt-16 flex items-center gap-6 bg-cream/60 p-6"><div className="w-24 shrink-0"><Artwork motif={p.motif} palette={p.palette} bare /></div><div><p className="font-serif text-2xl">Want something similar, made for you?</p><Link href="/custom-art" className="link-u text-[13px]">Commission a custom painting →</Link></div></div>
      </div>
      <Rail id="related" eyebrow="You may also love" title="Related *artworks*" items={[...related, ...more].slice(0, 8)} href="/shop" hrefLabel="Browse all" />
      <Recent />
    </>
  );
}
