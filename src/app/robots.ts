import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/format";

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/checkout", "/cart", "/order", "/wishlist", "/api", "/artist-portal", "/status"] }], sitemap: `${SITE_URL}/sitemap.xml` };
}
