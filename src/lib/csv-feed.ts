/**
 * Live CSV inventory feed for approved retailers.
 *
 * Each retailer gets one private URL: /feeds/<token>/inventory.csv. The CSV is
 * built from the database on request (cached 60 s), so reservations and sales
 * show on the next fetch and supplier sheet changes show after the hourly sync.
 *
 * Storage: the token is an ApiCredential with scope "feed:csv" (hash for lookup,
 * revocable like any key). It is never accepted by /api/v1 because that scope is
 * not an API scope. The token itself is also kept encrypted in PlatformSetting
 * `csvFeed:<credentialId>` so admins can copy the link again, together with the
 * feed options and fetch stats.
 *
 * Contents use serializeGemstone (the retailer-safe serializer) and the
 * retailer's own price. Supplier cost, supplier identity and supplier SKU are
 * never written to the feed.
 */
import { createHash, randomBytes } from "crypto";
import Papa from "papaparse";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { encryptSecret, decryptSecret } from "./secrets";
import { serializeGemstone } from "./serialize";
import { getSettings } from "./settings";
import { gemInclude, gemTitle, whereFromFilters } from "./catalog";
import { envScope } from "./sandbox";
import { brand } from "@/config/brand";

export const FEED_SCOPE = "feed:csv";
export const FEED_TOKEN_PREFIX = "sey_feed_";
/** Sold / withdrawn stones stay in the feed this long with qty 0 so importers mark them out of stock. */
export const SOLD_GRACE_DAYS = 7;
export const FEED_CACHE_MS = 60_000;
export const FEED_RATE_PER_MIN = 60;

export type FeedMeta = {
  tokenEnc: string;
  fullMediaOnly: boolean;
  fetches: number;
  lastFetchAt: string | null;
  lastRows: number | null;
};

/** Same hash as auth.sha256 (kept local so this module does not pull in the React session helpers). */
const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

const metaKey = (credentialId: string) => `csvFeed:${credentialId}`;

export function newFeedToken() {
  const token = FEED_TOKEN_PREFIX + randomBytes(24).toString("base64url");
  return { token, prefix: token.slice(0, 14), hash: sha256(token) };
}

export const feedUrl = (token: string) => `${brand.domain}/feeds/${token}/inventory.csv`;

export async function getFeedMeta(credentialId: string): Promise<FeedMeta | null> {
  const row = await db.platformSetting.findUnique({ where: { key: metaKey(credentialId) } });
  return row ? (row.value as FeedMeta) : null;
}

export async function saveFeedMeta(credentialId: string, meta: FeedMeta) {
  await db.platformSetting.upsert({ where: { key: metaKey(credentialId) }, create: { key: metaKey(credentialId), value: meta }, update: { value: meta } });
}

export function feedTokenOf(meta: FeedMeta) {
  try {
    return decryptSecret(meta.tokenEnc);
  } catch {
    return null;
  }
}

/** Active (not revoked) CSV feed for a retailer, with its options and stats. */
export async function activeFeedFor(orgId: string) {
  const cred = await db.apiCredential.findFirst({ where: { orgId, scopes: FEED_SCOPE, revokedAt: null }, orderBy: { createdAt: "desc" } });
  if (!cred) return null;
  const meta = await getFeedMeta(cred.id);
  return { cred, meta, url: meta ? (feedTokenOf(meta) ? feedUrl(feedTokenOf(meta)!) : null) : null };
}

export async function createFeedFor(orgId: string, createdBy: string, fullMediaOnly = true) {
  await db.apiCredential.updateMany({ where: { orgId, scopes: FEED_SCOPE, revokedAt: null }, data: { revokedAt: new Date() } });
  const t = newFeedToken();
  const cred = await db.apiCredential.create({ data: { orgId, name: "CSV inventory feed", keyPrefix: t.prefix, keyHash: t.hash, scopes: FEED_SCOPE, sandbox: false, createdBy } });
  await saveFeedMeta(cred.id, { tokenEnc: encryptSecret(t.token), fullMediaOnly, fetches: 0, lastFetchAt: null, lastRows: null });
  clearFeedCache();
  return { cred, url: feedUrl(t.token) };
}

// ---------- CSV shape (pure, tested) ----------

export const FEED_COLUMNS = [
  "id", "title", "status", "available", "quantity", "price_usd", "currency",
  "type", "variety", "shape", "carat", "length_mm", "width_mm", "depth_mm",
  "color", "color_description", "clarity", "transparency", "cut_quality",
  "treatment", "treatment_details", "origin_country", "origin_region", "origin_evidence",
  "certificate_lab", "certificate_number", "certificate_url",
  "photo_1", "photo_2", "photo_3", "photo_4", "photo_5", "video_url",
  "product_url", "description", "last_updated",
] as const;
export type FeedColumn = (typeof FEED_COLUMNS)[number];
export type FeedRow = Partial<Record<FeedColumn, string | number>>;

type Serialized = Awaited<ReturnType<typeof serializeGemstone>>;

const STATUS_MAP: Record<string, string> = {
  available: "available",
  pending_supplier_confirmation: "on_hold",
  confirmed_reserved: "reserved",
  ordered: "sold",
  sold: "sold",
  unavailable: "unavailable",
};

/** One CSV row from the retailer-safe serialized stone. `delisted` forces out-of-stock (withdrawn / rejected after publication). */
export function toFeedRow(s: Serialized, title: string, delisted = false): FeedRow {
  const available = !delisted && s.availability.available;
  const status = delisted ? "unavailable" : available ? "available" : STATUS_MAP[s.availability.status] ?? "unavailable";
  const photos = s.media.photos.filter((p): p is string => !!p);
  const category = s.type === "ruby" ? "rubies" : "sapphires";
  return {
    id: s.id,
    title,
    status,
    available: available ? "yes" : "no",
    quantity: available ? s.availability.quantity : 0,
    price_usd: s.price ? s.price.amount.toFixed(2) : "",
    currency: s.price ? s.price.currency : "",
    type: s.type,
    variety: s.variety ?? "",
    shape: s.shape ?? "",
    carat: s.carat ?? "",
    length_mm: s.dimensions_mm?.length ?? "",
    width_mm: s.dimensions_mm?.width ?? "",
    depth_mm: s.dimensions_mm?.depth ?? "",
    color: s.color ?? "",
    color_description: s.color_description ?? "",
    clarity: s.clarity ?? "",
    transparency: s.transparency ?? "",
    cut_quality: s.cut_quality ?? "",
    treatment: String(s.treatment.value).toLowerCase(),
    treatment_details: s.treatment.details ?? "",
    origin_country: s.origin.country ?? "",
    origin_region: s.origin.region ?? "",
    origin_evidence: s.origin.evidence,
    certificate_lab: s.certification?.lab ?? "",
    certificate_number: s.certification?.number ?? "",
    certificate_url: s.certification?.url ?? "",
    photo_1: photos[0] ?? "", photo_2: photos[1] ?? "", photo_3: photos[2] ?? "", photo_4: photos[3] ?? "", photo_5: photos[4] ?? "",
    video_url: s.media.video ?? "",
    product_url: `${brand.domain}/${category}/${s.slug}`,
    description: (s.description ?? "").replace(/\s+/g, " ").trim(),
    last_updated: s.platform_updated_at,
  };
}

/** RFC 4180 CSV with a fixed header, CRLF line endings, formula-injection guard. */
export function toCsv(rows: FeedRow[]) {
  const safe = (v: string | number | undefined) => {
    if (v === undefined || v === null) return "";
    if (typeof v === "number") return String(v);
    // Spreadsheet apps execute cells starting with = + - @; prefix those text values.
    return /^[=+\-@\t\r]/.test(v) && !/^-?\d/.test(v) ? `'${v}` : v;
  };
  return Papa.unparse({ fields: [...FEED_COLUMNS], data: rows.map((r) => FEED_COLUMNS.map((c) => safe(r[c]))) }, { newline: "\r\n", quotes: false });
}

/** Full media: five approved photos and an approved video, regardless of any media exception. */
export function hasFullMedia(media: { kind: string; status: string }[]) {
  return media.filter((m) => m.kind === "PHOTO" && m.status === "APPROVED").length >= 5 && media.some((m) => m.kind === "VIDEO" && m.status === "APPROVED");
}

// ---------- Build ----------

const LIVE_STATES = ["AVAILABLE", "PENDING_SUPPLIER_CONFIRMATION", "CONFIRMED_RESERVED"] as const;

export async function buildFeed(orgId: string, opts: { fullMediaOnly: boolean }) {
  const since = new Date(Date.now() - SOLD_GRACE_DAYS * 86_400_000);
  const listed = whereFromFilters({ env: "live" });
  const listedWhere: Prisma.GemstoneWhereInput = { AND: [listed, { OR: [{ availabilityState: { in: [...LIVE_STATES] } }, { platformUpdatedAt: { gte: since } }] }] };
  // Stones that were published and then withdrawn / rejected recently: keep them as out-of-stock rows for the grace period.
  const delistedWhere: Prisma.GemstoneWhereInput = { AND: [envScope(false), { publishedAt: { not: null } }, { platformUpdatedAt: { gte: since } }, { NOT: listed }] };
  const [settings, listedGems, delistedGems] = await Promise.all([
    getSettings(),
    db.gemstone.findMany({ where: listedWhere, include: gemInclude, orderBy: { platformUpdatedAt: "desc" } }),
    db.gemstone.findMany({ where: delistedWhere, include: gemInclude, orderBy: { platformUpdatedAt: "desc" } }),
  ]);
  const keep = <T extends { media: { kind: string; status: string }[] }>(g: T) => !opts.fullMediaOnly || hasFullMedia(g.media);
  const rows: FeedRow[] = [];
  for (const g of listedGems.filter(keep)) rows.push(toFeedRow(await serializeGemstone(g, { retailerOrgId: orgId, settings, includePrice: true }), gemTitle(g, true)));
  for (const g of delistedGems.filter(keep)) rows.push(toFeedRow(await serializeGemstone(g, { retailerOrgId: orgId, settings, includePrice: true }), gemTitle(g, true), true));
  return { csv: toCsv(rows), rows: rows.length, available: rows.filter((r) => r.available === "yes").length };
}

/** Counts for the admin panel: how many stones each media option would publish right now. */
export async function feedPreviewCounts() {
  const gems = await db.gemstone.findMany({ where: { AND: [whereFromFilters({ env: "live" }), { availabilityState: "AVAILABLE" }] }, select: { media: { select: { kind: true, status: true } } } });
  return { allListed: gems.length, fullMedia: gems.filter((g) => hasFullMedia(g.media)).length };
}

// ---------- Serving: cache + rate limit (per process; one PM2 web instance) ----------

const cache = new Map<string, { at: number; csv: string; rows: number }>();
const hits = new Map<string, number[]>();

export function clearFeedCache() {
  cache.clear();
}

export class FeedError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function serveFeed(token: string) {
  if (!token.startsWith(FEED_TOKEN_PREFIX)) throw new FeedError(404, "Feed not found");
  const cred = await db.apiCredential.findUnique({ where: { keyHash: sha256(token) }, include: { org: true } });
  if (!cred || cred.scopes !== FEED_SCOPE) throw new FeedError(404, "Feed not found");
  if (cred.revokedAt) throw new FeedError(410, "This feed link has been revoked. Ask Seylora for a new link.");
  if (cred.org.type !== "RETAILER" || cred.org.status !== "APPROVED") throw new FeedError(403, "Retailer account is not active");

  const now = Date.now();
  const recent = (hits.get(cred.id) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= FEED_RATE_PER_MIN) throw new FeedError(429, "Too many requests: fetch this feed at most once a minute");
  recent.push(now);
  hits.set(cred.id, recent);

  const meta = (await getFeedMeta(cred.id)) ?? { tokenEnc: encryptSecret(token), fullMediaOnly: true, fetches: 0, lastFetchAt: null, lastRows: null };
  let entry = cache.get(cred.id);
  if (!entry || now - entry.at > FEED_CACHE_MS) {
    const built = await buildFeed(cred.orgId, { fullMediaOnly: meta.fullMediaOnly });
    entry = { at: now, csv: built.csv, rows: built.rows };
    cache.set(cred.id, entry);
  }
  // Stats are best effort and never block the response.
  void saveFeedMeta(cred.id, { ...meta, fetches: (meta.fetches ?? 0) + 1, lastFetchAt: new Date(now).toISOString(), lastRows: entry.rows }).catch(() => null);
  void db.apiCredential.update({ where: { id: cred.id }, data: { lastUsedAt: new Date(now) } }).catch(() => null);
  return { csv: entry.csv, rows: entry.rows, generatedAt: new Date(entry.at), orgSlug: cred.org.slug };
}
