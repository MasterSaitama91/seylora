/**
 * Read-only analytics built from the operational tables (gemstones, holds, orders, feeds, orgs)
 * plus GemstoneViewDaily (listing views). Sandbox holds and orders are always excluded.
 * Supplier analytics only ever touch one supplier's rows; platform analytics are SuperAdmin only.
 */
import { db } from "./db";

export type Range = { key: string; days: number; since: Date; bucket: "day" | "week" | "month"; label: string };
export type Point = { key: string; label: string; value: number };
export type Row = { label: string; value: number; sub?: string; href?: string };

export function parseRange(v?: string): Range {
  const key = v === "30" || v === "365" ? v : "90";
  const days = Number(key);
  return {
    key,
    days,
    since: new Date(Date.now() - days * 86_400_000),
    bucket: days <= 31 ? "day" : days <= 120 ? "week" : "month",
    label: days === 30 ? "last 30 days" : days === 365 ? "last 12 months" : "last 90 days",
  };
}

function startOf(d: Date, b: Range["bucket"]): Date {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  if (b === "week") x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  if (b === "month") x.setUTCDate(1);
  return x;
}

export function series(r: Range, items: { at: Date; v?: number }[]): Point[] {
  const keys: string[] = [];
  const labels: string[] = [];
  let cur = startOf(r.since, r.bucket);
  const end = new Date();
  while (cur <= end) {
    keys.push(cur.toISOString().slice(0, 10));
    labels.push(cur.toLocaleString("en-US", r.bucket === "month" ? { month: "short", year: "2-digit", timeZone: "UTC" } : { month: "short", day: "numeric", timeZone: "UTC" }));
    cur = r.bucket === "day" ? new Date(cur.getTime() + 86_400_000) : r.bucket === "week" ? new Date(cur.getTime() + 7 * 86_400_000) : new Date(Date.UTC(cur.getUTCFullYear(), cur.getUTCMonth() + 1, 1));
  }
  const m = new Map(keys.map((k) => [k, 0]));
  for (const it of items) {
    const k = startOf(it.at, r.bucket).toISOString().slice(0, 10);
    if (m.has(k)) m.set(k, (m.get(k) ?? 0) + (it.v ?? 1));
  }
  return keys.map((k, i) => ({ key: k, label: labels[i], value: Math.round((m.get(k) ?? 0) * 100) / 100 }));
}

const num = (v: unknown) => (v == null ? 0 : Number(v));
const median = (a: number[]) => {
  if (!a.length) return null;
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const countBy = <T,>(arr: T[], key: (t: T) => string | null | undefined, top = 6): Row[] => {
  const m = new Map<string, number>();
  for (const a of arr) {
    const k = key(a) || "Not stated";
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  const rows = Array.from(m.entries()).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
  if (rows.length <= top) return rows;
  const rest = rows.slice(top - 1).reduce((s, r) => s + r.value, 0);
  return [...rows.slice(0, top - 1), { label: "Other", value: rest }];
};
const cap = (s?: string | null) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase().replace(/_/g, " ") : "");

type HoldLite = { status: string; createdAt: Date; confirmedAt: Date | null };
function outcome(h: HoldLite) {
  if (h.status === "PENDING_SUPPLIER_CONFIRMATION") return "pending";
  if (h.status === "CONFIRMED" || h.status === "CONVERTED" || h.confirmedAt) return "confirmed";
  if (h.status === "REJECTED") return "rejected";
  if (h.status === "EXPIRED") return "expired";
  return "cancelled";
}
function holdStats(holds: HoldLite[]) {
  const o = { total: holds.length, confirmed: 0, rejected: 0, expired: 0, cancelled: 0, pending: 0 };
  const hours: number[] = [];
  for (const h of holds) {
    const k = outcome(h);
    o[k] += 1;
    if (h.confirmedAt) hours.push((h.confirmedAt.getTime() - h.createdAt.getTime()) / 3_600_000);
  }
  const decided = o.confirmed + o.rejected + o.expired;
  return { ...o, confirmRate: decided ? o.confirmed / decided : null, medianHours: median(hours) };
}

function gemName(g: { caratWeight: unknown; color: string | null; variety: string | null; gemstoneType: string }) {
  return [g.caratWeight ? Number(g.caratWeight).toFixed(2) + " ct" : null, cap(g.variety || g.color), g.gemstoneType].filter(Boolean).join(" ");
}

async function viewRows(since: Date, gemIds?: string[]) {
  try {
    return await db.gemstoneViewDaily.findMany({ where: { viewDate: { gte: since }, ...(gemIds ? { gemstoneId: { in: gemIds } } : {}) }, select: { gemstoneId: true, viewDate: true, views: true, tradeViews: true } });
  } catch {
    return [];
  }
}

/* ---------------- Supplier ---------------- */

export async function supplierAnalytics(orgId: string, r: Range) {
  const gems = await db.gemstone.findMany({
    where: { supplierOrgId: orgId },
    select: { id: true, supplierSku: true, gemstoneType: true, color: true, variety: true, caratWeight: true, treatment: true, originCountry: true, listingState: true, availabilityState: true, mediaComplete: true, supplierPriceUsd: true, validationErrors: true },
  });
  const ids = gems.map((g) => g.id);
  const [holds, items, views, runs] = await Promise.all([
    db.availabilityHold.findMany({ where: { sandbox: false, createdAt: { gte: r.since }, gemstone: { supplierOrgId: orgId } }, select: { status: true, createdAt: true, confirmedAt: true, gemstoneId: true } }),
    db.orderItem.findMany({ where: { gemstone: { supplierOrgId: orgId }, order: { sandbox: false, createdAt: { gte: r.since } } }, select: { gemstoneId: true, priceSnapshot: { select: { supplierPriceUsd: true } }, order: { select: { createdAt: true, status: true } } } }),
    viewRows(r.since, ids),
    db.feedSyncRun.findMany({ where: { feed: { orgId }, startedAt: { gte: r.since } }, select: { status: true, startedAt: true, quarantined: true, rowsSeen: true } }),
  ]);

  const live = gems.filter((g) => g.listingState === "APPROVED");
  const available = live.filter((g) => g.availabilityState === "AVAILABLE");
  const issues = gems.filter((g) => g.validationErrors != null && (!Array.isArray(g.validationErrors) || g.validationErrors.length > 0));
  const inventory = {
    total: gems.length,
    live: live.length,
    available: available.length,
    drafts: gems.filter((g) => g.listingState === "DRAFT").length,
    review: gems.filter((g) => g.listingState === "PENDING_REVIEW").length,
    rejected: gems.filter((g) => g.listingState === "REJECTED").length,
    mediaComplete: gems.filter((g) => g.mediaComplete).length,
    issues: issues.length,
    availableValue: available.reduce((s, g) => s + num(g.supplierPriceUsd), 0),
  };

  const h = holdStats(holds);
  const ordersDelivered = items.filter((i) => i.order.status === "DELIVERED").length;
  const orders = {
    count: items.filter((i) => i.order.status !== "CANCELLED").length,
    delivered: ordersDelivered,
    revenue: items.filter((i) => i.order.status !== "CANCELLED").reduce((s, i) => s + num(i.priceSnapshot.supplierPriceUsd), 0),
  };

  const vByGem = new Map<string, { v: number; t: number }>();
  for (const v of views) {
    const cur = vByGem.get(v.gemstoneId) ?? { v: 0, t: 0 };
    cur.v += v.views;
    cur.t += v.tradeViews;
    vByGem.set(v.gemstoneId, cur);
  }
  const holdsByGem = new Map<string, number>();
  for (const x of holds) holdsByGem.set(x.gemstoneId, (holdsByGem.get(x.gemstoneId) ?? 0) + 1);
  const byId = new Map(gems.map((g) => [g.id, g]));
  const top = Array.from(new Set([...Array.from(vByGem.keys()), ...Array.from(holdsByGem.keys())]))
    .map((id) => ({ id, g: byId.get(id), views: vByGem.get(id)?.v ?? 0, trade: vByGem.get(id)?.t ?? 0, holds: holdsByGem.get(id) ?? 0 }))
    .filter((x) => x.g)
    .sort((a, b) => b.holds * 1000 + b.views - (a.holds * 1000 + a.views))
    .slice(0, 8)
    .map((x) => ({ sku: x.g!.supplierSku, name: gemName(x.g!), views: x.views, trade: x.trade, holds: x.holds, state: x.g!.listingState, availability: x.g!.availabilityState }));

  const okRuns = runs.filter((x) => x.status === "SUCCESS" || x.status === "PARTIAL").length;
  return {
    inventory,
    byType: countBy(gems, (g) => cap(g.gemstoneType)),
    byTreatment: countBy(gems, (g) => cap(g.treatment)),
    holds: { ...h, ordered: holds.filter((x) => x.status === "CONVERTED").length },
    orders,
    views: { total: views.reduce((s, v) => s + v.views, 0), trade: views.reduce((s, v) => s + v.tradeViews, 0), top },
    feed: { runs: runs.length, successRate: runs.length ? okRuns / runs.length : null, quarantinedAvg: runs.length ? runs.reduce((s, x) => s + x.quarantined, 0) / runs.length : 0 },
    series: {
      holds: series(r, holds.map((x) => ({ at: x.createdAt }))),
      orders: series(r, items.filter((i) => i.order.status !== "CANCELLED").map((i) => ({ at: i.order.createdAt }))),
      views: series(r, views.map((v) => ({ at: v.viewDate, v: v.views }))),
    },
  };
}

/* ---------------- Platform (SuperAdmin) ---------------- */

export async function platformAnalytics(r: Range) {
  const [orgs, gems, holds, orders, views, feeds, runs, emails, rule] = await Promise.all([
    db.organization.findMany({ where: { type: { in: ["SUPPLIER", "RETAILER"] } }, select: { id: true, name: true, type: true, status: true, createdAt: true } }),
    db.gemstone.findMany({ select: { id: true, supplierOrgId: true, supplierSku: true, gemstoneType: true, color: true, variety: true, caratWeight: true, treatment: true, originCountry: true, listingState: true, availabilityState: true, supplierPriceUsd: true } }),
    db.availabilityHold.findMany({ where: { sandbox: false, createdAt: { gte: r.since } }, select: { status: true, createdAt: true, confirmedAt: true, retailerOrgId: true, gemstoneId: true, sellPriceUsd: true, gemstone: { select: { supplierOrgId: true } } } }),
    db.order.findMany({ where: { sandbox: false, createdAt: { gte: r.since } }, select: { id: true, status: true, createdAt: true, subtotalUsd: true, retailerOrgId: true, items: { select: { gemstoneId: true, sellPriceUsd: true, priceSnapshot: { select: { supplierPriceUsd: true } }, gemstone: { select: { supplierOrgId: true } } } } } }),
    viewRows(r.since),
    db.supplierFeed.findMany({ select: { id: true, status: true, orgId: true } }),
    db.feedSyncRun.findMany({ where: { startedAt: { gte: r.since } }, select: { status: true, quarantined: true } }),
    db.auditEvent.groupBy({ by: ["action"], where: { action: { startsWith: "email." }, createdAt: { gte: r.since } }, _count: { _all: true } }),
    db.pricingRule.findFirst({ where: { scope: "GLOBAL", active: true }, orderBy: { effectiveFrom: "desc" }, select: { markupPct: true } }),
  ]);

  const markup = rule ? num(rule.markupPct) : 35;
  const live = gems.filter((g) => g.listingState === "APPROVED");
  const available = live.filter((g) => g.availabilityState === "AVAILABLE");
  const availableCost = available.reduce((s, g) => s + num(g.supplierPriceUsd), 0);

  const activeOrders = orders.filter((o) => o.status !== "CANCELLED");
  const gmv = activeOrders.reduce((s, o) => s + num(o.subtotalUsd), 0);
  const cost = activeOrders.reduce((s, o) => s + o.items.reduce((t, i) => t + num(i.priceSnapshot.supplierPriceUsd), 0), 0);
  const h = holdStats(holds);
  const ordered = holds.filter((x) => x.status === "CONVERTED").length;

  const orgName = new Map(orgs.map((o) => [o.id, o.name]));
  const supplierRows = orgs.filter((o) => o.type === "SUPPLIER").map((o) => {
    const og = gems.filter((g) => g.supplierOrgId === o.id);
    const oh = holds.filter((x) => x.gemstone.supplierOrgId === o.id);
    const hs = holdStats(oh);
    const items = activeOrders.flatMap((x) => x.items).filter((i) => i.gemstone.supplierOrgId === o.id);
    const ids = new Set(og.map((g) => g.id));
    return {
      id: o.id,
      name: o.name,
      status: o.status,
      live: og.filter((g) => g.listingState === "APPROVED").length,
      total: og.length,
      holds: oh.length,
      confirmRate: hs.confirmRate,
      medianHours: hs.medianHours,
      orders: items.length,
      revenueCost: items.reduce((s, i) => s + num(i.priceSnapshot.supplierPriceUsd), 0),
      views: views.filter((v) => ids.has(v.gemstoneId)).reduce((s, v) => s + v.views, 0),
    };
  }).sort((a, b) => b.revenueCost - a.revenueCost || b.holds - a.holds || b.live - a.live);

  const retailerRows = orgs.filter((o) => o.type === "RETAILER").map((o) => {
    const oo = activeOrders.filter((x) => x.retailerOrgId === o.id);
    return { id: o.id, name: o.name, status: o.status, holds: holds.filter((x) => x.retailerOrgId === o.id).length, orders: oo.length, gmv: oo.reduce((s, x) => s + num(x.subtotalUsd), 0) };
  }).sort((a, b) => b.gmv - a.gmv || b.holds - a.holds);

  const vByGem = new Map<string, number>();
  for (const v of views) vByGem.set(v.gemstoneId, (vByGem.get(v.gemstoneId) ?? 0) + v.views);
  const gemById = new Map(gems.map((g) => [g.id, g]));
  const topViewed = Array.from(vByGem.entries()).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, v]) => {
    const g = gemById.get(id);
    return { label: g ? gemName(g) + " · " + g.supplierSku : id, value: v, sub: g ? orgName.get(g.supplierOrgId) ?? "" : "" };
  });

  const mail = { sent: 0, failed: 0, skipped: 0 };
  for (const e of emails) {
    const k = e.action.replace("email.", "") as keyof typeof mail;
    if (k in mail) mail[k] = e._count._all;
  }
  const orgStatus = (type: string) => {
    const list = orgs.filter((o) => o.type === type);
    return { approved: list.filter((o) => o.status === "APPROVED").length, applicants: list.filter((o) => o.status === "APPLICANT").length, rejected: list.filter((o) => o.status === "REJECTED").length, suspended: list.filter((o) => o.status === "SUSPENDED").length };
  };

  return {
    markup,
    orgs: { suppliers: orgStatus("SUPPLIER"), retailers: orgStatus("RETAILER"), newInRange: orgs.filter((o) => o.createdAt >= r.since).length },
    inventory: { total: gems.length, live: live.length, available: available.length, drafts: gems.filter((g) => g.listingState === "DRAFT").length, review: gems.filter((g) => g.listingState === "PENDING_REVIEW").length, availableCost, availableSell: availableCost * (1 + markup / 100) },
    byType: countBy(gems, (g) => cap(g.gemstoneType)),
    byTreatment: countBy(gems, (g) => cap(g.treatment)),
    byOrigin: countBy(gems, (g) => g.originCountry),
    holds: { ...h, ordered },
    orders: { count: activeOrders.length, gmv, cost, margin: gmv - cost, marginPct: gmv ? (gmv - cost) / gmv : null, aov: activeOrders.length ? gmv / activeOrders.length : 0, cancelled: orders.length - activeOrders.length },
    views: { total: views.reduce((s, v) => s + v.views, 0), trade: views.reduce((s, v) => s + v.tradeViews, 0), top: topViewed },
    feeds: { total: feeds.length, active: feeds.filter((f) => f.status === "ACTIVE").length, error: feeds.filter((f) => f.status === "ERROR").length, runs: runs.length, successRate: runs.length ? runs.filter((x) => x.status === "SUCCESS" || x.status === "PARTIAL").length / runs.length : null },
    mail,
    suppliers: supplierRows,
    retailers: retailerRows,
    series: {
      gmv: series(r, activeOrders.map((o) => ({ at: o.createdAt, v: num(o.subtotalUsd) }))),
      holds: series(r, holds.map((x) => ({ at: x.createdAt }))),
      views: series(r, views.map((v) => ({ at: v.viewDate, v: v.views }))),
      signups: series(r, orgs.filter((o) => o.createdAt >= r.since).map((o) => ({ at: o.createdAt }))),
    },
  };
}
