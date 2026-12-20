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
import { getCollections, listProducts, trendingSearches } from "@/lib/data";
import { SITE_URL } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Polo Art — Authentic Madhubani & Mithila Paintings", template: "%s | Polo Art" },
  description: "Buy authentic handmade Madhubani and Mithila paintings online. Original Bharni, Kachni, Godna, Tantrik and Kohbar artworks, prints and handcrafted folk art from Bihar, shipped across India.",
  openGraph: { type: "website", siteName: "Polo Art", locale: "en_IN", title: "Polo Art — Authentic Madhubani & Mithila Paintings", description: "Original handmade Madhubani art, drawn line by line with natural pigments." },
  alternates: { canonical: "/" },
};
export const viewport: Viewport = { themeColor: "#F7F1E5", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const path = (await headers()).get("x-pathname") || "/";
  const [user, s] = await Promise.all([getUser(), getSettings()]);
  const bare = path.startsWith("/admin") || path.startsWith("/checkout") || path.startsWith("/artist-portal");
  const isStaff = !!user && ADMIN_ROLES.includes(user.role);
  const blocked = s.maintenance && !isStaff && !path.startsWith("/account") && !path.startsWith("/api");
  const skip = bare || blocked;
  const cols = skip ? [] : await getCollections();
  const feat = skip ? { items: [] } : await listProducts({ featured: true, pageSize: 2 });
  const trending = skip ? [] : await trendingSearches(6);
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
              <div><Wordmark tone="light" size="lg" /><h1 className="h-display h-md mt-8">The studio is *resting* for a moment.</h1><p className="mx-auto mt-4 max-w-md text-ivory/80">We are updating the gallery and will be back shortly. Thank you for your patience.</p><Link href="/account/login" className="mt-8 inline-block text-[12px] underline opacity-70">Staff sign in</Link></div>
            </main>
          ) : bare ? (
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
