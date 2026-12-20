import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Accordion } from "@/components/Accordion";
import { Artwork } from "@/components/Artwork";
import { ContactForm } from "@/components/ContactForm";
import { PageHeader } from "@/components/PageHeader";
import { Reveal } from "@/components/motion";
import { FAQS, PAGES } from "@/lib/pages";
import { getSettings } from "@/lib/settings";
import { getUser } from "@/lib/auth";

const EXTRA = ["contact", "support", "faqs"];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = PAGES[slug];
  if (p) return { title: p.title.replace(/\*/g, ""), description: p.description, alternates: { canonical: `/${slug}` } };
  if (slug === "faqs") return { title: "Frequently Asked Questions", description: "Answers about Madhubani paintings, shipping, returns, authenticity and commissions.", alternates: { canonical: "/faqs" } };
  if (slug === "contact") return { title: "Contact Polo Art", description: "Contact the Polo Art studio.", alternates: { canonical: "/contact" } };
  if (slug === "support") return { title: "Support Center", alternates: { canonical: "/support" } };
  return {};
}

export default async function InfoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = PAGES[slug];
  if (!page && !EXTRA.includes(slug)) notFound();
  const s = await getSettings();

  if (slug === "faqs") {
    const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
    return (<><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} /><PageHeader eyebrow="Help" title="Frequently asked *questions*" intro="Quick answers about buying, shipping and caring for Mithila art." crumbs={[["Home", "/"], ["FAQs"]]} motif="sun" palette="mustard" /><div className="wrap max-w-3xl pb-10"><Accordion items={FAQS} /><p className="mt-8 text-muted">Still curious? <Link className="underline" href="/contact">Write to us</Link>.</p></div></>);
  }
  if (slug === "contact" || slug === "support") {
    const u = await getUser();
    return (<><PageHeader eyebrow={slug === "support" ? "Support center" : "Contact"} title={slug === "support" ? "How can we *help?*" : "Write to the *studio*"} intro="We reply within one to two working days." crumbs={[["Home", "/"], [slug === "support" ? "Support" : "Contact"]]} motif="peacock" palette="indigo" />
      <div className="wrap grid gap-12 pb-10 lg:grid-cols-12">
        <div className="lg:col-span-7"><ContactForm defaultName={u?.name} defaultEmail={u?.email} kind={slug === "support" ? "support" : "contact"} /></div>
        <aside className="space-y-8 lg:col-span-5"><div><h2 className="font-serif text-2xl">Studio</h2><p className="mt-2 text-[14px] text-muted">{s.address}<br /><a className="underline" href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a><br />{s.contactPhone}</p></div>
          <div><h2 className="font-serif text-2xl">Quick links</h2><ul className="mt-2 space-y-1.5 text-[14px]">{[["Track an order", "/order/track"], ["Shipping policy", "/shipping-policy"], ["Return policy", "/return-policy"], ["FAQs", "/faqs"], ["Commission a painting", "/custom-art"], ["My account & support history", "/account?tab=support"]].map(([l, h]) => <li key={h}><Link className="link-u" href={h}>{l}</Link></li>)}</ul></div></aside>
      </div></>);
  }
  const pg = page!;
  return (
    <>
      <PageHeader eyebrow={pg.eyebrow} title={pg.title} intro={pg.intro} crumbs={[["Home", "/"], [pg.title.replace(/\*/g, "")]]} motif={pg.motif} palette={pg.palette} />
      <div className="wrap grid gap-12 pb-10 lg:grid-cols-12">
        <article className="prose-art lg:col-span-8">
          {pg.blocks.map((b, i) => <Reveal key={i}>{b.h && <h2>{b.h}</h2>}{b.p?.map((t) => <p key={t}>{t}</p>)}{b.list && <ul>{b.list.map((t) => <li key={t}>{t}</li>)}</ul>}</Reveal>)}
        </article>
        <aside className="lg:col-span-4"><div className="sticky top-28 bg-cream/60 p-6 text-center"><div className="mx-auto w-40"><Artwork motif={pg.motif} palette={pg.palette} bare /></div><p className="mt-4 font-serif text-2xl">Explore the gallery</p><Link href="/shop" className="btn btn-green mt-3">Shop paintings</Link><p className="mt-4 text-[12px] text-muted">Related: <Link className="underline" href="/journal">Journal</Link> · <Link className="underline" href="/faqs">FAQs</Link></p></div></aside>
      </div>
    </>
  );
}
