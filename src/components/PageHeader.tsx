import Link from "next/link";
import type { ReactNode } from "react";
import { Artwork } from "./Artwork";
import { H, Reveal } from "./motion";
import { SITE_URL } from "@/lib/format";

export function Breadcrumbs({ items }: { items: [string, string?][] }) {
  const ld = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map(([name, href], i) => ({ "@type": "ListItem", position: i + 1, name, item: href ? `${SITE_URL}${href}` : undefined })) };
  return (
    <nav aria-label="Breadcrumb" className="text-[12px] text-muted">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <ol className="flex flex-wrap items-center gap-2">{items.map(([n, h], i) => <li key={n} className="flex items-center gap-2">{h ? <Link href={h} className="link-u">{n}</Link> : <span aria-current="page" className="text-ink">{n}</span>}{i < items.length - 1 && <span aria-hidden>/</span>}</li>)}</ol>
    </nav>
  );
}

export function PageHeader({ eyebrow, title, intro, motif = "lotus", palette = "vermilion", crumbs, children, tone = "ivory" }: {
  eyebrow?: string; title: string; intro?: string; motif?: string; palette?: string; crumbs?: [string, string?][]; children?: ReactNode; tone?: "ivory" | "cream";
}) {
  return (
    <header className={`page-top relative overflow-hidden pb-12 lg:pb-16 ${tone === "cream" ? "bg-cream/60" : ""}`}>
      <div className="pointer-events-none absolute -right-10 top-24 w-[min(34vw,320px)] rotate-[14deg] opacity-90 max-sm:w-40 max-sm:opacity-50" aria-hidden="true"><div className="sway"><Artwork motif={motif} palette={palette} bare wobble={false} /></div></div>
      <div className="wrap relative">
        {crumbs && <div className="mb-8"><Breadcrumbs items={crumbs} /></div>}
        {eyebrow && <Reveal><span className="eyebrow plain"><span className="mr-3 inline-block h-px w-8 bg-current align-middle" />{eyebrow}</span></Reveal>}
        <H as="h1" text={title} className="h-xl mt-4 max-w-4xl" />
        {intro && <Reveal delay={150}><p className="lead mt-5">{intro}</p></Reveal>}
        {children}
      </div>
      <svg className="absolute inset-x-0 bottom-0 h-3 w-full text-gold/60" preserveAspectRatio="none" viewBox="0 0 400 8" aria-hidden="true"><path d="M0 4 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="currentColor" strokeWidth=".8" vectorEffect="non-scaling-stroke" /></svg>
    </header>
  );
}
