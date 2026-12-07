import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { API_URL, SITE_URL, type Accessory, type Laptop } from "@/lib/api";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("hours");

  const staticPages = ["", "/laptops", "/accessories", "/finder", "/compare", "/trade-in", "/about", "/contact", "/faq", "/policies"]
    .map((path) => ({ url: `${SITE_URL}${path}`, changeFrequency: "daily" as const, priority: path === "" ? 1 : 0.7 }));

  try {
    const [laptops, accessories]: [Laptop[], Accessory[]] = await Promise.all([
      fetch(`${API_URL}/api/laptops?limit=200`).then((r) => r.json()),
      fetch(`${API_URL}/api/accessories`).then((r) => r.json()),
    ]);
    return [
      ...staticPages,
      ...laptops.map((l) => ({ url: `${SITE_URL}/laptops/${l.slug}`, changeFrequency: "daily" as const, priority: 0.9 })),
      ...accessories.map((a) => ({ url: `${SITE_URL}/accessories/${a.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ];
  } catch {
    return staticPages;
  }
}
