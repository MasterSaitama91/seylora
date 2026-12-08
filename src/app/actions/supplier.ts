"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireSupplier, audit } from "@/lib/auth";
import { fetchFeed } from "@/lib/feeds/adapters";
import { validateRow, INVENTORY_COLUMNS } from "@/lib/feeds/contract";
import { runFeedSync } from "@/lib/feeds/importer";
import { confirmHold, releaseHold } from "@/lib/inventory";
import { notifyHoldConfirmed } from "@/lib/notify";

const schema = z.object({
  sourceType: z.enum(["GOOGLE_SHEET", "CSV_URL"]),
  sheetUrl: z.string().trim().max(500).optional(),
  tabName: z.string().trim().max(60).optional(),
  name: z.string().trim().min(2).max(60),
});

export type FeedPreview = { ok: boolean; error?: string; headers?: string[]; missing?: string[]; rows?: { sku: string; ok: boolean; issues: string[] }[]; feedId?: string };

function extractSheetId(url: string) {
  const m = /\/spreadsheets\/d\/([A-Za-z0-9_-]+)/.exec(url);
  return m?.[1] ?? null;
}

/** Validate a sheet without importing: creates/updates the feed in PENDING state and returns a row-level preview. */
export async function previewFeed(_: FeedPreview, fd: FormData): Promise<FeedPreview> {
  const u = await requireSupplier();
  if (!u.orgId) return { ok: false, error: "No organization" };
  const p = schema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { ok: false, error: p.error.issues[0].message };
  const d = p.data;
  const data = d.sourceType === "GOOGLE_SHEET" ? { sheetId: extractSheetId(d.sheetUrl ?? ""), sourceUrl: null } : { sheetId: null, sourceUrl: d.sheetUrl ?? null };
  if (d.sourceType === "GOOGLE_SHEET" && !data.sheetId) return { ok: false, error: "Paste the full Google Sheets URL (…/spreadsheets/d/<id>/…)" };
  if (d.sourceType === "CSV_URL" && !/^https:\/\//.test(data.sourceUrl ?? "")) return { ok: false, error: "CSV URL must start with https://" };
  const existing = await db.supplierFeed.findFirst({ where: { orgId: u.orgId } });
  const feed = existing
    ? await db.supplierFeed.update({ where: { id: existing.id }, data: { name: d.name, sourceType: d.sourceType, tabName: d.tabName || "Inventory", ...data, status: "PENDING", lastError: null } })
    : await db.supplierFeed.create({ data: { orgId: u.orgId, name: d.name, sourceType: d.sourceType, tabName: d.tabName || "Inventory", ...data, status: "PENDING" } });
  try {
    const f = await fetchFeed(feed);
    const missing = INVENTORY_COLUMNS.filter((c) => !f.headers.includes(c));
    const rows = f.rows.slice(0, 50).map((r) => { const v = validateRow(r); return { sku: r.supplier_sku ?? "", ok: v.ok, issues: v.ok ? v.publishBlockers.map((b) => `${b.field}: ${b.message}`) : v.errors.map((e) => `${e.field}: ${e.message}`) }; });
    await audit("feed.preview", { actorId: u.id, targetType: "SupplierFeed", targetId: feed.id, meta: { rows: f.rows.length, missing } });
    return { ok: true, headers: f.headers, missing, rows, feedId: feed.id };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not read the sheet", feedId: feed.id };
  }
}

export async function activateFeed(feedId: string) {
  const u = await requireSupplier();
  const feed = await db.supplierFeed.findUnique({ where: { id: feedId } });
  if (!feed || feed.orgId !== u.orgId) throw new Error("Not your feed");
  if (u.orgStatus !== "APPROVED") return { ok: false, message: "Your supplier account is not approved yet. The feed is saved and will activate on approval." };
  await db.supplierFeed.update({ where: { id: feedId }, data: { status: "ACTIVE" } });
  await audit("feed.activate", { actorId: u.id, targetType: "SupplierFeed", targetId: feedId });
  try {
    await runFeedSync(feedId, "MANUAL", u.id);
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "First sync failed" };
  } finally {
    revalidatePath("/supplier");
  }
  return { ok: true, message: "Feed active. First import finished; see your inventory." };
}

export async function supplierSyncNow(feedId: string) {
  const u = await requireSupplier();
  const feed = await db.supplierFeed.findUnique({ where: { id: feedId } });
  if (!feed || feed.orgId !== u.orgId) throw new Error("Not your feed");
  if (feed.lastRunAt && Date.now() - feed.lastRunAt.getTime() < 5 * 60_000) return { ok: false, message: "Please wait five minutes between manual syncs." };
  try { await runFeedSync(feedId, "MANUAL", u.id); return { ok: true, message: "Sync finished." }; } catch (e) { return { ok: false, message: e instanceof Error ? e.message : "Sync failed" }; } finally { revalidatePath("/supplier"); }
}

export async function supplierHold(holdId: string, action: "CONFIRM" | "REJECT") {
  const u = await requireSupplier();
  const h = await db.availabilityHold.findUnique({ where: { id: holdId }, include: { gemstone: true } });
  if (!h || h.gemstone.supplierOrgId !== u.orgId) throw new Error("Not your reservation");
  if (action === "CONFIRM") await confirmHold(holdId, u.id); else await releaseHold(holdId, "REJECTED", u.id);
  if (action === "CONFIRM") void notifyHoldConfirmed(holdId);
  await audit(`hold.supplier_${action.toLowerCase()}`, { actorId: u.id, targetType: "AvailabilityHold", targetId: holdId });
  revalidatePath("/supplier/holds");
}
