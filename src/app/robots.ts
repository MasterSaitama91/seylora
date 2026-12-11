import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/supplier", "/retailer", "/api/", "/login", "/logout", "/apply/", "/media/", "/feeds/"] }], sitemap: `${brand.domain}/sitemap.xml` };
}
