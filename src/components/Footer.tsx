import Link from "next/link";
import { Wordmark } from "./Wordmark";
import { Artwork } from "./Artwork";
import type { SiteSettings } from "@/lib/settings";

const COLS: [string, [string, string][]][] = [
  ["Shop", [["All artworks", "/shop"], ["Original paintings", "/shop?kind=original"], ["Prints & reproductions", "/shop?kind=print"], ["New arrivals", "/shop?sort=newest"], ["Gift cards", "/gift-cards"], ["Shop by room", "/discover"]]],
  ["Collections", [["Bharni", "/collections/bharni"], ["Kachni", "/collections/kachni"], ["Godna", "/collections/godna"], ["Tantrik", "/collections/tantrik"], ["Kohbar", "/collections/kohbar"], ["All collections", "/collections"]]],
  ["Customer Care", [["Contact us", "/contact"], ["Support center", "/support"], ["FAQs", "/faqs"], ["Track an order", "/order/track"], ["Shipping policy", "/shipping-policy"], ["Art care guide", "/art-care-guide"]]],
  ["Company", [["Our story", "/our-story"], ["Artists", "/artists"], ["Custom art", "/custom-art"], ["Journal", "/journal"], ["Authenticity", "/authenticity"], ["Art techniques", "/art-techniques"]]],
];

export function Footer({ s }: { s: SiteSettings }) {
  return (
    <footer className="relative mt-24 overflow-hidden bg-cream/50 pt-16">
      <div className="wrap relative z-10 grid gap-12 pb-16 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Link href="/" aria-label="Polo Art — home"><Wordmark size="lg" /></Link>
          <p className="mt-6 max-w-sm text-[14px] text-muted">Authentic Madhubani and Mithila art — painted by hand, line by line, and carried from the villages of Bihar to homes everywhere. Every artwork states plainly what it is: an original, a print or a reproduction.</p>
          <div className="mt-6 space-y-1 text-[13px]"><p>{s.address}</p><a href={`mailto:${s.contactEmail}`} className="link-u">{s.contactEmail}</a><p>{s.contactPhone}</p></div>
          <div className="mt-6 flex gap-5 text-[13px]"><a className="link-u" href={s.instagramUrl} target="_blank" rel="noopener noreferrer">Instagram</a><Link className="link-u" href="/journal">Journal</Link><Link className="link-u" href="/newsletter">Newsletter settings</Link></div>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
          {COLS.map(([t, links]) => (
            <div key={t}><h2 className="mb-4 text-[11px] font-semibold uppercase tracking-[.2em]">{t}</h2><ul className="space-y-2.5 text-[13.5px] text-muted">{links.map(([l, h]) => <li key={l}><Link href={h} className="link-u hover:text-ink">{l}</Link></li>)}</ul></div>
          ))}
        </div>
      </div>
      <div className="wrap relative z-10 grid gap-8 border-t border-ink/10 pb-12 pt-8 text-[12.5px] text-muted lg:grid-cols-12">
        <div className="lg:col-span-4"><h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[.2em] text-ink">Policies</h2><ul className="flex flex-wrap gap-x-5 gap-y-2">{[["Privacy", "/privacy-policy"], ["Terms", "/terms"], ["Returns", "/return-policy"], ["Cancellation", "/cancellation-policy"], ["Shipping", "/shipping-policy"]].map(([l, h]) => <li key={l}><Link className="link-u" href={h}>{l}</Link></li>)}</ul></div>
        <div className="lg:col-span-4"><h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[.2em] text-ink">Payments</h2><p>UPI · Cards · Net banking (via Razorpay, when enabled) · Cash on delivery · Gift cards</p></div>
        <div className="lg:col-span-4 lg:pr-48"><p>© {new Date().getFullYear()} Polo Art. All artworks remain the property of their artists. Prices in Indian Rupees, inclusive of GST.</p></div>
      </div>
      <div className="pointer-events-none absolute -bottom-10 right-[-3rem] z-0 w-[22rem] rotate-[-8deg] opacity-90 sm:w-[30rem] lg:right-4" aria-hidden="true"><div className="sway"><Artwork motif="peacock" palette="vermilion" bare /></div></div>
    </footer>
  );
}
