import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/api";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/checkout", "/cart", "/order", "/payment", "/account", "/support/"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
