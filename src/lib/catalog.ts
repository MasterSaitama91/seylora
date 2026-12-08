import { Prisma } from "@prisma/client";
import { db } from "./db";
import { envScope } from "./sandbox";

export type CatalogFilters = {
  type?: string;
  origin?: string;
  treatment?: string;
  shape?: string;
  /** Several stored shapes at once (shape pages, e.g. emerald cut covers "emerald" and "octagon"). */
  shapes?: string[];
  certified?: boolean;
  /** Carat level, a CARAT_BANDS key. Takes precedence over caratMin/caratMax. */
  carat?: string;
  caratMin?: number;
  caratMax?: number;
  available?: boolean;
  color?: string;
  video?: boolean;
  q?: string;
  /** "sandbox" = DEMO supplier stones only (sandbox API keys). Default "live" never includes DEMO stones. */
  env?: "live" | "sandbox";
  sort?: "newest" | "carat_desc" | "carat_asc";
  page?: number;
  perPage?: number;
};

export type CaratBand = { key: string; label: string; short: string; min?: number; max?: number };

/** Carat levels used by the filter, the mega menu and the carat pages (max is exclusive). */
export const CARAT_BANDS: CaratBand[] = [
  { key: "under-1", label: "Under 1 ct", short: "Under 1 ct", max: 1 },
  { key: "1", label: "1 to 1.99 ct", short: "1 ct", min: 1, max: 2 },
  { key: "2", label: "2 to 2.99 ct", short: "2 ct", min: 2, max: 3 },
  { key: "3", label: "3 to 3.99 ct", short: "3 ct", min: 3, max: 4 },
  { key: "4", label: "4 to 4.99 ct", short: "4 ct", min: 4, max: 5 },
  { key: "5-plus", label: "5 ct and over", short: "5 ct +", min: 5 },
];
export const caratBand = (key?: string) => (key ? CARAT_BANDS.find((b) => b.key === key) : undefined);
export const bandOf = (ct: number) => CARAT_BANDS.find((b) => (b.min === undefined || ct >= b.min) && (b.max === undefined || ct < b.max));

const SHAPE_NAMES: Record<string, string> = { emerald: "Emerald cut", radiant: "Radiant cut", princess: "Princess cut", cushion: "Cushion" };
export const shapeLabel = (s?: string | null) => (s ? SHAPE_NAMES[s.toLowerCase()] ?? cap(s.toLowerCase()) : "");

export function whereFromFilters(f: CatalogFilters): Prisma.GemstoneWhereInput {
  // Public catalog and retailer API list only stones with at least one approved photo (photos pending = not listed).
  const w: Prisma.GemstoneWhereInput = { listingState: "APPROVED", media: { some: { kind: "PHOTO", status: "APPROVED" } } };
  if (f.type) w.gemstoneType = f.type;
  if (f.origin) w.originCountry = { contains: f.origin };
  if (f.treatment) w.treatment = f.treatment as never;
  if (f.shapes && f.shapes.length) w.shape = { in: f.shapes };
  else if (f.shape) w.shape = f.shape;
  if (f.certified) w.certificateUrl = { not: null };
  const band = caratBand(f.carat);
  if (band) w.caratWeight = { ...(band.min !== undefined ? { gte: band.min } : {}), ...(band.max !== undefined ? { lt: band.max } : {}) };
  else if (f.caratMin !== undefined || f.caratMax !== undefined) w.caratWeight = { gte: f.caratMin, lte: f.caratMax };
  if (f.available) w.availabilityState = "AVAILABLE";
  if (f.q) w.OR = [{ description: { contains: f.q } }, { color: { contains: f.q } }, { variety: { contains: f.q } }, { publicId: { contains: f.q } }];
  const and: Prisma.GemstoneWhereInput[] = [envScope(f.env === "sandbox")];
  if (f.video) and.push({ media: { some: { kind: "VIDEO", status: "APPROVED" } } });
  if (f.color) {
    const c = colorWhere(f.color);
    if (c) and.push(c);
  }
  w.AND = and;
  return w;
}

export function orderFromFilters(f: CatalogFilters): Prisma.GemstoneOrderByWithRelationInput[] {
  switch (f.sort) {
    case "carat_desc": return [{ caratWeight: "desc" }];
    case "carat_asc": return [{ caratWeight: "asc" }];
    default: return [{ platformUpdatedAt: "desc" }];
  }
}

export const gemInclude = { media: true, supplier: { include: { feeds: { orderBy: { lastSuccessAt: "desc" as const }, take: 1 } } } } satisfies Prisma.GemstoneInclude;

export async function listGemstones(f: CatalogFilters) {
  const perPage = Math.min(f.perPage ?? 24, 100);
  const page = Math.max(f.page ?? 1, 1);
  const where = whereFromFilters(f);
  const [items, total] = await Promise.all([
    db.gemstone.findMany({ where, include: gemInclude, orderBy: orderFromFilters(f), skip: (page - 1) * perPage, take: perPage }),
    db.gemstone.count({ where }),
  ]);
  return { items, total, page, perPage, pages: Math.max(1, Math.ceil(total / perPage)) };
}

export async function getGemBySlug(slug: string) {
  return db.gemstone.findFirst({ where: { slug, listingState: "APPROVED", media: { some: { kind: "PHOTO", status: "APPROVED" } }, ...envScope(false) }, include: gemInclude });
}

export async function getGemByPublicId(publicId: string) {
  return db.gemstone.findFirst({ where: { publicId, listingState: "APPROVED", ...envScope(false) }, include: gemInclude });
}

export function parseFilters(sp: Record<string, string | string[] | undefined>): CatalogFilters {
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const n = (k: string) => (s(k) ? Number(s(k)) : undefined);
  return {
    type: s("type"), origin: s("origin"), treatment: s("treatment"), shape: s("shape"),
    certified: s("certified") === "1", carat: caratBand(s("carat"))?.key, caratMin: n("carat_min"), caratMax: n("carat_max"),
    available: s("available") === "1", color: s("color"), video: s("video") === "1", q: s("q"), sort: (s("sort") as CatalogFilters["sort"]) ?? "newest", page: n("page"),
  };
}

export const treatmentLabel: Record<string, string> = { UNHEATED: "Unheated", HEATED: "Heated", DIFFUSION_TREATED: "Diffusion treated", FRACTURE_FILLED: "Fracture filled", OTHER: "Other treatment", UNKNOWN: "Treatment not stated" };
export const availabilityLabel: Record<string, string> = { AVAILABLE: "Available", PENDING_SUPPLIER_CONFIRMATION: "On hold", CONFIRMED_RESERVED: "Reserved", ORDERED: "Ordered", SOLD: "Sold", UNAVAILABLE: "Unavailable" };
export const cap = (s?: string | null) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

export function fmtDate(d: Date | null | undefined, withTime = true) {
  if (!d) return "never";
  return d.toLocaleString("en-US", { timeZone: "UTC", year: "numeric", month: "short", day: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) }) + (withTime ? " UTC" : "");
}

/** "2.14 ct Blue Sapphire, Oval" without repeating the colour when the variety already names it. */
export function gemTitle(g: { caratWeight: unknown; color: string | null; variety: string | null; gemstoneType: string; shape?: string | null }, withShape = false) {
  const carat = g.caratWeight ? `${Number(g.caratWeight).toFixed(2)} ct ` : "";
  const variety = (g.variety ?? g.gemstoneType).replace(/\bsapphre\b/gi, "Sapphire").replace(/colour/gi, (m) => (m[0] === "C" ? "Color" : "color")).replace(/\s+colou?r(?=\s)/gi, "").replace(/\s{2,}/g, " ").trim();
  const color = g.color && !variety.toLowerCase().includes(g.color.toLowerCase()) ? `${cap(g.color)} ` : "";
  const base = `${carat}${color}${variety.split(" ").map(cap).join(" ")}`.trim();
  return withShape && g.shape ? `${base}, ${cap(g.shape)}` : base;
}

/** Color filter. Suppliers often write the color only in the variety ("Teal Sapphire"), so color and variety are both matched. */
export const COLORS = [
  { key: "blue", label: "Blue", terms: ["blue"] },
  { key: "teal", label: "Teal", terms: ["teal"] },
  { key: "green", label: "Green", terms: ["green"] },
  { key: "yellow", label: "Yellow", terms: ["yellow"] },
  { key: "orange", label: "Orange", terms: ["orange"] },
  { key: "padparadscha", label: "Padparadscha", terms: ["padparadscha"] },
  { key: "peach", label: "Peach", terms: ["peach"] },
  { key: "pink", label: "Pink", terms: ["pink"] },
  { key: "purple", label: "Purple", terms: ["purple", "violet"] },
  { key: "red", label: "Red", terms: ["red", "ruby"] },
  { key: "white", label: "White", terms: ["white", "colorless", "colourless"] },
  { key: "bi-color", label: "Bi-color", terms: ["bi-colour", "bicolour", "bi-color", "bicolor", "parti"] },
] as const;

export function colorWhere(key: string): Prisma.GemstoneWhereInput | null {
  const c = COLORS.find((x) => x.key === key);
  if (!c) return null;
  return { OR: (c.terms as readonly string[]).flatMap((t): Prisma.GemstoneWhereInput[] => [{ color: { contains: t } }, { variety: { contains: t } }]) };
}

/** The color key a stone falls under, using the same terms as the filter (first match wins, specific colors first). */
export function colorKeyOf(g: { color: string | null; variety: string | null }) {
  const text = `${g.color ?? ""} ${g.variety ?? ""}`.toLowerCase();
  const order = ["padparadscha", "bi-color", "teal", "peach", "purple", "pink", "yellow", "green", "orange", "white", "blue", "red"];
  for (const k of order) {
    const c = COLORS.find((x) => x.key === k);
    if (c && (c.terms as readonly string[]).some((t) => text.includes(t))) return k;
  }
  return null;
}

type Scope = CatalogFilters | string | undefined;
const scopeOf = (s: Scope): CatalogFilters => (typeof s === "string" || s === undefined ? { type: s } : s);

/** Colors that have listed stock in this scope, with counts, for the filter dropdown. */
export async function colorCounts(scope?: Scope) {
  const base = whereFromFilters(scopeOf(scope));
  const counts = await Promise.all(COLORS.map((c) => db.gemstone.count({ where: { AND: [base, colorWhere(c.key) as Prisma.GemstoneWhereInput] } })));
  return COLORS.map((c, i) => ({ key: c.key as string, label: c.label as string, count: counts[i] })).filter((c) => c.count > 0);
}

/** Shapes and carat levels with listed stock in this scope, with counts. */
export async function shapeAndCaratCounts(scope?: Scope) {
  const rows = await db.gemstone.findMany({ where: whereFromFilters(scopeOf(scope)), select: { shape: true, caratWeight: true } });
  const shapes = new Map<string, number>();
  const bands = new Map<string, number>();
  for (const r of rows) {
    if (r.shape) shapes.set(r.shape.toLowerCase(), (shapes.get(r.shape.toLowerCase()) ?? 0) + 1);
    const b = r.caratWeight ? bandOf(Number(r.caratWeight)) : undefined;
    if (b) bands.set(b.key, (bands.get(b.key) ?? 0) + 1);
  }
  return {
    shapes: [...shapes.entries()].map(([key, count]) => ({ key, label: shapeLabel(key), count })).sort((a, b) => b.count - a.count),
    carats: CARAT_BANDS.map((b) => ({ key: b.key, label: b.label, short: b.short, count: bands.get(b.key) ?? 0 })),
  };
}
