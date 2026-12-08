import { db } from "./db";
import { COLORS, cap, gemInclude, gemTitle, listGemstones, treatmentLabel, whereFromFilters, type CatalogFilters } from "./catalog";
import { ALLOWED } from "./feeds/contract";
import { mediaUrl } from "./serialize";
import { COLOR_PAGES, colorPageByKey } from "@/content/colors";
import { FACET_PAGES } from "@/content/facets";
import { landings } from "@/content/landings";
import { articles } from "@/content/learn";

/**
 * Site search for the header palette and /search. A query such as "2 ct blue oval unheated" is turned into catalog
 * filters, a listing ID is matched directly, and guide pages are scored on their titles. Only public listing data is
 * returned (never prices).
 */
export type ParsedQuery = { filters: CatalogFilters; id: string | null; words: string[]; labels: string[] };

const COLOR_ALIASES: Record<string, string> = { padparadsha: "padparadscha", padparacha: "padparadscha", padpa: "padparadscha", parti: "bi-color", bicolour: "bi-color", bicolor: "bi-color", "bi-colour": "bi-color", violet: "purple", lavender: "purple", plum: "purple", lemon: "yellow", golden: "yellow", canary: "yellow", cornflower: "blue", royal: "blue", mint: "green", salmon: "peach", apricot: "peach", pukhraj: "yellow" };
const STOP = new Set("a an the of and or for in on with by to from loose natural stone stones gem gems gemstone gemstones sapphire sapphires ruby rubies ct cts carat carats mm ceylon sri lanka lankan i want need show me find buy price".split(" "));

export function parseQuery(raw: string): ParsedQuery {
  const q = ` ${raw.toLowerCase().replace(/[^a-z0-9\u0D80-\u0DFF.\-\s]/g, " ").replace(/\s+/g, " ")} `;
  const f: CatalogFilters = {};
  const labels: string[] = [];
  if (/\b(ruby|rubies)\b/.test(q)) f.type = "ruby";
  else if (/\bsapph/.test(q)) f.type = "sapphire";
  for (const [alias, key] of Object.entries(COLOR_ALIASES)) if (!f.color && new RegExp(`\\b${alias}\\b`).test(q)) f.color = key;
  if (!f.color) for (const c of COLORS) if ((c.terms as readonly string[]).some((t) => new RegExp(`\\b${t}\\b`).test(q))) { f.color = c.key; break; }
  if (f.color === "red") { f.type = "ruby"; f.color = undefined; }
  for (const s of ALLOWED.shape) {
    if (s === "other") continue;
    if (s === "emerald" ? /\bemerald[\s-]*cut\b/.test(q) : new RegExp(`\\b${s}s?\\b`).test(q)) { f.shape = s; break; }
  }
  if (/\b(unheated|no[\s-]?heat|not heated|untreated|no treatment)\b/.test(q)) f.treatment = "UNHEATED";
  else if (/\bheated\b/.test(q)) f.treatment = "HEATED";
  else if (/\bdiffus/.test(q)) f.treatment = "DIFFUSION_TREATED";
  const range = q.match(/(\d+(?:\.\d+)?)\s*(?:-|to)\s*(\d+(?:\.\d+)?)\s*(?:ct|cts|carats?)\b/);
  const over = q.match(/(?:over|above|from|min|\+)\s*(\d+(?:\.\d+)?)\s*(?:ct|cts|carats?)\b|(\d+(?:\.\d+)?)\s*\+\s*(?:ct|cts|carats?)?\b/);
  const under = q.match(/(?:under|below|max|up to)\s*(\d+(?:\.\d+)?)\s*(?:ct|cts|carats?)?\b/);
  const one = q.match(/(\d+(?:\.\d+)?)\s*(?:ct|cts|carats?)\b/);
  if (range) { f.caratMin = Number(range[1]); f.caratMax = Number(range[2]); }
  else if (over) f.caratMin = Number(over[1] ?? over[2]);
  else if (under) f.caratMax = Number(under[1]);
  else if (one) { const x = Number(one[1]); f.caratMin = round(x * 0.92); f.caratMax = round(x * 1.08); }
  if (/\bvideos?\b/.test(q)) f.video = true;
  if (/\b(certified|certificate|report|gia|grs|ssef|gubelin|agl|ngja)\b/.test(q)) f.certified = true;
  if (/\b(available|in stock)\b/.test(q)) f.available = true;
  if (/\b(ceylon|sri lanka|sri lankan)\b/.test(q)) f.origin = "Sri Lanka";
  else if (/\bmadagascar\b/.test(q)) f.origin = "Madagascar";
  const idMatch = raw.trim().match(/(?:gem_)?([a-z0-9]{10,16})\b/i);
  const idTok = idMatch && /\d/.test(idMatch[1]) && /[a-z]/i.test(idMatch[1]) ? idMatch[1].toLowerCase() : null;
  const words = q.trim().split(" ").filter((w) => w.length > 2 && !STOP.has(w) && !/^\d/.test(w));

  if (f.color) labels.push((colorPageByKey(f.color)?.name.replace(/ sapphire$/i, "") ?? cap(f.color)));
  if (f.type) labels.push(f.type === "ruby" ? "Ruby" : "Sapphire");
  if (f.shape) labels.push(cap(f.shape));
  if (f.treatment) labels.push(treatmentLabel[f.treatment]);
  if (f.caratMin !== undefined || f.caratMax !== undefined) labels.push(f.caratMin !== undefined && f.caratMax !== undefined ? `${f.caratMin} to ${f.caratMax} ct` : f.caratMin !== undefined ? `${f.caratMin} ct and up` : `Up to ${f.caratMax} ct`);
  if (f.video) labels.push("With video");
  if (f.certified) labels.push("Report attached");
  if (f.available) labels.push("Available now");
  if (f.origin) labels.push(f.origin);
  return { filters: f, id: idTok, words, labels };
}

const round = (n: number) => Math.round(n * 100) / 100;
const hasFilter = (f: CatalogFilters) => Object.values(f).some((v) => v !== undefined && v !== false && v !== "");

/** Catalog URL for parsed filters: a color page when the color has one, otherwise /sapphires or /rubies. */
export function catalogHref(f: CatalogFilters) {
  const page = f.color && f.type !== "ruby" ? colorPageByKey(f.color) : undefined;
  const base = page ? `/${page.slug}` : f.type === "ruby" ? "/rubies" : "/sapphires";
  const p = new URLSearchParams();
  if (f.color && !page) p.set("color", f.color);
  if (f.shape) p.set("shape", f.shape);
  if (f.treatment) p.set("treatment", f.treatment);
  if (f.caratMin !== undefined) p.set("carat_min", String(f.caratMin));
  if (f.caratMax !== undefined) p.set("carat_max", String(f.caratMax));
  if (f.video) p.set("video", "1");
  if (f.certified) p.set("certified", "1");
  if (f.available) p.set("available", "1");
  if (f.origin) p.set("origin", f.origin);
  const s = p.toString();
  return s ? `${base}?${s}` : base;
}

type PageHit = { href: string; title: string; kind: string; desc: string };
const INTENT: [RegExp, string[]][] = [
  [/\b(sell|selling|seller|supplier|suppliers|list my|consign|dealer|dealers)\b|විකුණ|මැණික්/, ["/for-suppliers", "/apply/supplier"]],
  [/\b(buy|buyer|wholesale|trade|retailer|retail|jeweler|jeweller|price|prices|account)\b/, ["/for-retailers", "/wholesale-sapphires", "/apply/retailer"]],
  [/\b(api|feed|integration|integrate|webhook|shopify|woocommerce|developer)\b/, ["/gemstone-api"]],
  [/\b(contact|email|phone|call|whatsapp|help|support|investor|invest)\b/, ["/contact"]],
  [/\b(heat|heated|unheated|treatment|treated)\b/, ["/learn/sapphire-heat-treatment-basics", "/unheated-sapphires"]],
  [/\b(certificate|report|lab|gia|grs|ssef)\b/, ["/learn/reading-a-gemstone-certificate"]],
];

function pageIndex(): PageHit[] {
  const fixed: PageHit[] = [
    { href: "/for-retailers", title: "For retailers", kind: "Trade", desc: "Trade accounts, pricing, reservations and the API" },
    { href: "/for-suppliers", title: "Sell gemstones through Seylora", kind: "Suppliers", desc: "How Sri Lankan suppliers list stones for verified retailers" },
    { href: "/apply/retailer", title: "Apply for trade access", kind: "Trade", desc: "Open a retail account to see prices and reserve" },
    { href: "/apply/supplier", title: "Apply as a supplier", kind: "Suppliers", desc: "List your gemstones with Seylora" },
    { href: "/gemstone-api", title: "Gemstone API", kind: "Developers", desc: "Show live stones on your own store" },
    { href: "/contact", title: "Contact", kind: "Help", desc: "General, supplier, retailer and investor enquiries" },
    { href: "/learn", title: "Learn", kind: "Guides", desc: "Guides on treatment, reports and buying" },
  ];
  return [
    ...COLOR_PAGES.map((p) => ({ href: `/${p.slug}`, title: p.h1, kind: "Color", desc: p.description })),
    ...FACET_PAGES.map((p) => ({ href: `/${p.slug}`, title: p.h1, kind: p.kind === "shape" ? "Shape" : "Carat", desc: p.description })),
    ...landings.map((l) => ({ href: `/${l.slug}`, title: l.title, kind: "Collection", desc: l.description })),
    ...articles.map((a) => ({ href: `/learn/${a.slug}`, title: a.title, kind: "Guide", desc: a.description })),
    ...fixed,
  ];
}

export function searchPages(raw: string, limit = 5): PageHit[] {
  const q = raw.toLowerCase();
  const toks = q.split(/[^a-z0-9\u0D80-\u0DFF]+/).filter((t) => t.length > 2);
  const boost = new Map<string, number>();
  for (const [re, hrefs] of INTENT) if (re.test(q)) hrefs.forEach((h, i) => boost.set(h, (boost.get(h) ?? 0) + 6 - i));
  return pageIndex()
    .map((p) => {
      const t = p.title.toLowerCase();
      const d = p.desc.toLowerCase();
      let score = boost.get(p.href) ?? 0;
      for (const tok of toks) score += (t.includes(tok) ? 3 : 0) + (d.includes(tok) ? 1 : 0);
      return { p, score };
    })
    .filter((x) => x.score > 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.p);
}

export type StoneHit = { href: string; title: string; sub: string; img: string | null; status: string };

export async function searchSite(raw: string) {
  const query = raw.trim().slice(0, 120);
  const parsed = parseQuery(query);
  let stones: Awaited<ReturnType<typeof listGemstones>>["items"] = [];
  let total = 0;
  if (parsed.id) {
    const id = parsed.id.toLowerCase();
    stones = await db.gemstone.findMany({ where: { AND: [whereFromFilters({}), { OR: [{ publicId: "gem_" + id }, { publicId: id }, { slug: { endsWith: id } }] }] }, include: gemInclude, take: 6 });
    total = stones.length;
  }
  let note: string | null = null;
  let used: CatalogFilters = parsed.filters;
  if (!stones.length && (hasFilter(parsed.filters) || parsed.words.length)) {
    const f: CatalogFilters = { ...parsed.filters, perPage: 6 };
    if (!hasFilter(parsed.filters) && parsed.words.length) f.q = parsed.words[0];
    let res = await listGemstones(f);
    // No exact match: loosen the least important filters one at a time and say what was dropped.
    const dropped: string[] = [];
    const steps: [keyof CatalogFilters | "carat", string][] = [["available", "available now"], ["certified", "report attached"], ["video", "with video"], ["treatment", f.treatment ? treatmentLabel[f.treatment].toLowerCase() : ""], ["shape", f.shape ?? ""], ["carat", "carat range"], ["origin", f.origin ?? ""]];
    for (const [k, label] of steps) {
      if (res.total > 0) break;
      if (k === "carat") {
        if (f.caratMin === undefined && f.caratMax === undefined) continue;
        f.caratMin = undefined;
        f.caratMax = undefined;
      } else {
        if (f[k] === undefined || f[k] === false) continue;
        delete f[k];
      }
      dropped.push(label);
      res = await listGemstones(f);
    }
    if (dropped.length && res.total > 0) note = "No exact match. Closest stones without: " + dropped.join(", ") + ".";
    used = f;
    stones = res.items;
    total = res.total;
  }
  const hits: StoneHit[] = stones.map((g) => {
    const photo = g.media.filter((m) => m.kind === "PHOTO" && m.status === "APPROVED").sort((a, b) => a.slot - b.slot)[0];
    return {
      href: "/" + (g.gemstoneType === "ruby" ? "rubies" : "sapphires") + "/" + g.slug,
      title: gemTitle(g, true),
      sub: [g.lengthMm ? `${Number(g.lengthMm).toFixed(2)} x ${g.widthMm ? Number(g.widthMm).toFixed(2) : "?"} mm` : "", treatmentLabel[g.treatment], g.originCountry ?? ""].filter(Boolean).join(" · "),
      img: photo ? mediaUrl(photo) : null,
      status: g.availabilityState === "AVAILABLE" ? "Available" : g.availabilityState === "SOLD" ? "Sold" : "On hold",
    };
  });
  const filtersUsed = hasFilter(parsed.filters);
  const { perPage: _pp, q: _q, ...forHref } = used;
  void _pp;
  void _q;
  return {
    query,
    labels: parsed.labels,
    note,
    stones: hits,
    total,
    catalog: filtersUsed && total > 0 ? { href: catalogHref(forHref), label: `See all ${total} ${note ? "close" : "matching"} stone${total === 1 ? "" : "s"}` } : null,
    pages: searchPages(query),
  };
}
export type SearchResult = Awaited<ReturnType<typeof searchSite>>;
