import { unstable_cache } from "next/cache";
import { db } from "./db";
import { colorCounts, colorKeyOf, shapeAndCaratCounts, whereFromFilters, type CatalogFilters } from "./catalog";
import { COLOR_PAGES } from "@/content/colors";
import { SHAPE_PAGES, CARAT_PAGES, type FacetPageDef } from "@/content/facets";

export type NavColor = { key: string; slug: string; name: string; tones: [string, string, string]; count: number };
export type NavFacet = { key: string; slug: string; name: string; shape?: string; count: number };
export type NavData = { sapphires: number; rubies: number; video: number; unheated: number; colors: NavColor[]; shapes: NavFacet[]; carats: NavFacet[] };

/** Catalog scope of a shape or carat page. */
export const facetScope = (p: FacetPageDef): CatalogFilters => ({ type: "sapphire", shapes: p.shapes, carat: p.carat });

/** Counts for the mega menu, strips and sitemap. Cached for 5 minutes so every page view does not run the count queries. */
export const getNavData = unstable_cache(
  async (): Promise<NavData> => {
    const [sapphires, rubies, video, unheated, counts, facets] = await Promise.all([
      db.gemstone.count({ where: whereFromFilters({ type: "sapphire" }) }),
      db.gemstone.count({ where: whereFromFilters({ type: "ruby" }) }),
      db.gemstone.count({ where: whereFromFilters({ video: true }) }),
      db.gemstone.count({ where: whereFromFilters({ treatment: "UNHEATED" }) }),
      colorCounts("sapphire"),
      shapeAndCaratCounts("sapphire"),
    ]);
    const byKey = new Map(counts.map((c) => [c.key, c.count]));
    const colors = COLOR_PAGES.map((p) => ({ key: p.key, slug: p.slug, name: p.name.replace(/ sapphire$/i, ""), tones: p.tones, count: byKey.get(p.key) ?? 0 }))
      .filter((c) => c.count > 0)
      .sort((a, b) => b.count - a.count);
    const shapeCount = new Map(facets.shapes.map((s) => [s.key, s.count]));
    const bandCount = new Map(facets.carats.map((c) => [c.key, c.count]));
    const shapes = SHAPE_PAGES.map((p) => ({ key: p.key, slug: p.slug, name: p.navName, shape: p.key, count: (p.shapes ?? []).reduce((n, s) => n + (shapeCount.get(s) ?? 0), 0) }))
      .filter((s) => s.count > 0)
      .sort((a, b) => b.count - a.count);
    const carats = CARAT_PAGES.map((p) => ({ key: p.key, slug: p.slug, name: p.navName, count: bandCount.get(p.carat ?? "") ?? 0 })).filter((c) => c.count > 0);
    return { sapphires, rubies, video, unheated, colors, shapes, carats };
  },
  ["seylora-nav-v2"],
  { revalidate: 300 },
);

/** Live numbers for any slice of the sapphire catalog (a color, shape or carat page). */
export async function stoneStats(f: CatalogFilters) {
  const rows = await db.gemstone.findMany({
    where: whereFromFilters(f),
    select: { caratWeight: true, treatment: true, shape: true, color: true, variety: true, availabilityState: true, certificateUrl: true, media: { where: { kind: "VIDEO", status: "APPROVED" }, select: { id: true }, take: 1 } },
  });
  const carats = rows.map((r) => Number(r.caratWeight ?? 0)).filter((n) => n > 0).sort((a, b) => a - b);
  const tally = (vals: (string | null)[]) => {
    const m = new Map<string, number>();
    for (const v of vals) if (v) m.set(v, (m.get(v) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  return {
    count: rows.length,
    min: carats.length ? carats[0] : 0,
    max: carats.length ? carats[carats.length - 1] : 0,
    available: rows.filter((r) => r.availabilityState === "AVAILABLE").length,
    video: rows.filter((r) => r.media.length > 0).length,
    certified: rows.filter((r) => !!r.certificateUrl).length,
    treatments: tally(rows.map((r) => r.treatment)),
    shapes: tally(rows.map((r) => (r.shape ? r.shape.toLowerCase() : null))),
    colors: tally(rows.map((r) => colorKeyOf(r))),
  };
}
export type StoneStats = Awaited<ReturnType<typeof stoneStats>>;

/** Live numbers for one color page. */
export const colorStats = (key: string) => stoneStats({ type: "sapphire", color: key });
export type ColorStats = StoneStats;
