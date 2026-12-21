import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import type { ReactNode } from "react";
import "@fontsource-variable/bodoni-moda";
import "@fontsource-variable/bodoni-moda/wght-italic.css";
import "@fontsource-variable/inter";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "./globals.css";
import { SvgDefs } from "@/components/Artwork";
import { Providers } from "@/components/Providers";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Intro } from "@/components/Intro";
import { Wordmark } from "@/components/Wordmark";
import { getUser, ADMIN_ROLES } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { getCollections, listProducts, trendingSearches, type ProductLite } from "@/lib/data";
import { SITE_URL } from "@/lib/format";
import { isDatabaseReachable } from "@/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Polo Art — Authentic Madhubani & Mithila Paintings", template: "%s | Polo Art" },
  description: "Buy authentic handmade Madhubani and Mithila paintings online. Original Bharni, Kachni, Godna, Tantrik and Kohbar artworks, prints and handcrafted folk art from Bihar, shipped across India.",
  openGraph: { type: "website", siteName: "Polo Art", locale: "en_IN", title: "Polo Art — Authentic Madhubani & Mithila Paintings", description: "Original handmade Madhubani art, drawn line by line with natural pigments." },
  alternates: { canonical: "/" },
};
export const viewport: Viewport = { themeColor: "#F7F1E5", width: "device-width", initialScale: 1 };

/**
 * Shown when the database cannot be reached (missing DATABASE_URL, wrong value,
 * suspended database, network egress blocked). It is an honest status screen
 * with a way forward — never a raw 500 — so a deployment problem can never turn
 * into Vercel's "This page couldn't load" page again.
 */
function OfflineShell() {
  return (
    <main id="main" className="grid min-h-svh place-items-center bg-burgundy p-8 text-center text-ivory">
      <div className="max-w-lg">
        <Wordmark tone="light" size="lg" />
        <span className="eyebrow mt-10 block text-ivory/60">Connection interrupted</span>
        <h1 className="h-display h-md mt-4">The studio is <em>reconnecting.</em></h1>
        <p className="mx-auto mt-4 text-ivory/80">
          Our catalogue database is not answering right now, so the gallery cannot be shown. Nothing has been lost — please
          reload in a moment.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="btn btn-light">Reload the gallery</Link>
          <Link href="/status" className="text-[12px] underline opacity-70">Connection details</Link>
        </div>
        <p className="mt-6 text-[11px] leading-relaxed text-ivory/50">
          Running this site yourself? Open <span className="underline">/status</span> for a diagnosis, and confirm that
          DATABASE_URL (or POSTGRES_URL) is set for the production environment and reachable from the deployment region.
        </p>
      </div>
    </main>
  );
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const path = (await headers()).get("x-pathname") || "/";
  const bare = path.startsWith("/admin") || path.startsWith("/checkout") || path.startsWith("/artist-portal");
  // Diagnostics must stay reachable even when the database is down — that is
  // exactly when they are needed.
  const diagnostics = path.startsWith("/status") || path.startsWith("/api");

  const reachable = await isDatabaseReachable();

  if (!reachable && !diagnostics) {
    return (
      <html lang="en-IN">
        <body>
          <noscript><style>{".reveal,.mask-in,.word>span{opacity:1!important;transform:none!important;clip-path:none!important}"}</style></noscript>
          <SvgDefs />
          <OfflineShell />
        </body>
      </html>
    );
  }

  const [user, s] = await Promise.all([getUser(), getSettings()]);
  const isStaff = !!user && ADMIN_ROLES.includes(user.role);
  const blocked = s.maintenance && !isStaff && !path.startsWith("/account") && !path.startsWith("/api");
  const skip = bare || blocked || path.startsWith("/status");

  // Reads are already fail-soft; this outer guard is belt-and-braces so the
  // shell can never be the component that throws.
  let cols: Awaited<ReturnType<typeof getCollections>> = [];
  let feat: { items: ProductLite[] } = { items: [] };
  let trending: string[] = [];
  if (!skip) {
    try {
      [cols, feat, trending] = await Promise.all([getCollections(), listProducts({ featured: true, pageSize: 2 }), trendingSearches(6)]);
    } catch (error) {
      console.error("[layout] header data unavailable:", error instanceof Error ? error.message : error);
    }
  }

  const org = { "@context": "https://schema.org", "@type": "Organization", name: "Polo Art", url: SITE_URL, description: "Authentic Madhubani and Mithila paintings and handmade Indian folk art." };

  return (
    <html lang="en-IN">
      <body>
        <noscript><style>{".reveal,.mask-in,.word>span{opacity:1!important;transform:none!important;clip-path:none!important}"}</style></noscript>
        <SvgDefs />
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded focus:bg-ivory focus:px-4 focus:py-2">Skip to content</a>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
        <Providers user={user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null} config={{ framePrice: s.framePrice, freeShipping: s.freeShippingThreshold, giftWrap: s.giftWrapPrice }}>
          {blocked ? (
            <main id="main" className="grid min-h-svh place-items-center bg-burgundy p-8 text-center text-ivory">
              <div><Wordmark tone="light" size="lg" /><h1 className="h-display h-md mt-8">The studio is <em>resting</em> for a moment.</h1><p className="mx-auto mt-4 max-w-md text-ivory/80">We are updating the gallery and will be back shortly. Thank you for your patience.</p><Link href="/account/login" className="mt-8 inline-block text-[12px] underline opacity-70">Staff sign in</Link></div>
            </main>
          ) : bare || path.startsWith("/status") ? (
            <main id="main">{children}</main>
          ) : (
            <>
              <Header cols={cols.map((c) => ({ slug: c.slug, name: c.name, kind: c.kind, motif: c.motif, palette: c.palette }))} featured={feat.items} trending={trending} announcement={s.announcement} />
              {path === "/" && <Intro />}
              <main id="main">{children}</main>
              <Footer s={s} />
            </>
          )}
        </Providers>
      </body>
    </html>
  );
}
