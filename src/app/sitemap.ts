import { envScope } from "@/lib/sandbox";
import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { landings } from "@/content/landings";
import { articles } from "@/content/learn";
import { brand } from "@/config/brand";
import { getNavData } from "@/lib/nav";
import { listGuides } from "@/lib/guides";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = brand.domain;
  const statics = ["", "/for-retailers", "/for-suppliers", "/gemstone-api", "/learn", "/nivoda-alternative", "/contact", ...landings.map((l) => `/${l.slug}`), ...articles.map((a) => `/learn/${a.slug}`)].map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 }));
  const gems = await db.gemstone.findMany({ where: { listingState: "APPROVED", availabilityState: { not: "SOLD" }, media: { some: { kind: "PHOTO", status: "APPROVED" } }, ...envScope(false) }, select: { slug: true, gemstoneType: true, platformUpdatedAt: true } });
  const nav = await getNavData().catch(() => null);
  const guides = await listGuides().catch(() => []);
  const colorUrls = [...(nav?.colors ?? []), ...(nav?.shapes ?? []), ...(nav?.carats ?? [])].map((c) => ({ url: `${base}/${c.slug}`, changeFrequency: "daily" as const, priority: 0.8 }));
  return [...statics, ...colorUrls, ...guides.map((g) => ({ url: `${base}/learn/${g.slug}`, changeFrequency: "monthly" as const, priority: 0.6 })), ...gems.map((g) => ({ url: `${base}/${g.gemstoneType === "ruby" ? "rubies" : "sapphires"}/${g.slug}`, lastModified: g.platformUpdatedAt, changeFrequency: "daily" as const, priority: 0.6 }))];
}
