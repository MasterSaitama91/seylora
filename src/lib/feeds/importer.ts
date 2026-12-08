import { createHash } from "crypto";
import { Prisma, type Gemstone } from "@prisma/client";
import { db } from "../db";
import { fetchFeed } from "./adapters";
import { INVENTORY_COLUMNS, validateRow, type RawRow, type ValidRow, type FieldError } from "./contract";
import { gemSlug, newPublicId } from "../ids";
import { parseUsd } from "../money";
import { nextChangeSeq } from "../changes";
import { recomputeAvailability } from "../inventory";

const REQUIRED_HEADERS = ["supplier_sku", "gemstone_type", "carat_weight", "supplier_price_usd", "availability", "quantity"];
const MISSING_RUNS_BEFORE_WITHDRAW = Number(process.env.FEED_MISSING_RUNS_BEFORE_WITHDRAW ?? 3);
const MAX_DIFF_ENTRIES = 200;

const rowHash = (r: RawRow) => createHash("sha256").update(JSON.stringify(INVENTORY_COLUMNS.map((c) => r[c] ?? ""))).digest("hex");

/** Fields a supplier controls from the sheet. Platform-owned fields are never written here. */
function supplierFields(v: ValidRow, publicId: string) {
  const carat = v.carat_weight;
  return {
    gemstoneType: v.gemstone_type,
    variety: v.variety ?? null,
    species: v.species ?? null,
    originCountry: v.origin_country,
    originRegion: v.origin_region ?? null,
    shape: v.shape,
    caratWeight: new Prisma.Decimal(carat),
    lengthMm: v.length_mm ? new Prisma.Decimal(v.length_mm) : null,
    widthMm: v.width_mm ? new Prisma.Decimal(v.width_mm) : null,
    depthMm: v.depth_mm ? new Prisma.Decimal(v.depth_mm) : null,
    color: v.color ?? null,
    colorDescription: v.color_description ?? null,
    clarity: v.clarity ?? null,
    transparency: v.transparency ?? null,
    cutQuality: v.cut_quality ?? null,
    treatment: v.treatment,
    treatmentDetails: v.treatment_details ?? null,
    certificationLab: v.certification_lab ?? null,
    certificateNumber: v.certificate_number ?? null,
    certificateUrl: v.certificate_url ?? null,
    supplierPriceUsd: new Prisma.Decimal(parseUsd(v.supplier_price_usd)!.toFixed(2)),
    supplierAvailability: v.availability,
    quantity: Number(v.quantity),
    description: v.description ?? null,
    supplierUpdatedAt: v.supplier_updated_at ? safeDate(v.supplier_updated_at) : null,
    slug: gemSlug({ type: v.gemstone_type, carat, origin: v.origin_country, shape: v.shape, color: v.color, publicId }),
  };
}

function safeDate(s: string) {
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}

const COMPARE_FIELDS = ["caratWeight", "lengthMm", "widthMm", "depthMm", "color", "treatment", "originCountry", "supplierPriceUsd", "supplierAvailability", "quantity", "shape", "certificateNumber", "description"] as const;

function diffGem(before: Gemstone, after: Record<string, unknown>) {
  const changes: Record<string, { from: unknown; to: unknown }> = {};
  for (const f of COMPARE_FIELDS) {
    const a = before[f] as unknown;
    const b = after[f];
    const as = a instanceof Prisma.Decimal ? a.toString() : a;
    const bs = b instanceof Prisma.Decimal ? b.toString() : b;
    if (String(as ?? "") !== String(bs ?? "")) changes[f] = { from: as ?? null, to: bs ?? null };
  }
  return changes;
}

async function syncMedia(gemstoneId: string, v: ValidRow) {
  const photos = [v.photo_1_url, v.photo_2_url, v.photo_3_url, v.photo_4_url, v.photo_5_url];
  const desired: { kind: "PHOTO" | "VIDEO"; slot: number; url?: string }[] = photos.map((url, i) => ({ kind: "PHOTO", slot: i + 1, url }));
  desired.push({ kind: "VIDEO", slot: 1, url: v.video_url });
  const existing = await db.gemstoneMedia.findMany({ where: { gemstoneId } });
  let changed = false;
  for (const d of desired) {
    const cur = existing.find((m) => m.kind === d.kind && m.slot === d.slot);
    if (!d.url) {
      if (cur) {
        await db.gemstoneMedia.delete({ where: { id: cur.id } });
        changed = true;
      }
      continue;
    }
    if (!cur) {
      await db.gemstoneMedia.create({ data: { gemstoneId, kind: d.kind, slot: d.slot, sourceUrl: d.url, status: "PENDING" } });
      changed = true;
    } else if (cur.sourceUrl !== d.url) {
      await db.gemstoneMedia.update({ where: { id: cur.id }, data: { sourceUrl: d.url, status: "PENDING", storagePath: null, error: null } });
      changed = true;
    }
  }
  if (changed) await db.jobQueue.create({ data: { type: "media.import", payload: { gemstoneId } } });
}

export async function runFeedSync(feedId: string, trigger: "SCHEDULED" | "MANUAL", actorId?: string) {
  // Per-feed lock (10 min lease).
  const lease = new Date(Date.now() - 10 * 60_000);
  const locked = await db.supplierFeed.updateMany({ where: { id: feedId, OR: [{ lockedAt: null }, { lockedAt: { lt: lease } }] }, data: { lockedAt: new Date() } });
  if (locked.count === 0) throw new Error("Feed sync already running");

  const feed = await db.supplierFeed.findUniqueOrThrow({ where: { id: feedId } });
  const run = await db.feedSyncRun.create({ data: { feedId, trigger } });
  const counts = { rowsSeen: 0, added: 0, updated: 0, unchanged: 0, quarantined: 0, missing: 0 };
  const diff: Record<string, unknown>[] = [];
  const errors: string[] = [];

  try {
    const fetched = await fetchFeed(feed);
    const missingHeaders = REQUIRED_HEADERS.filter((h) => !fetched.headers.includes(h));
    if (missingHeaders.length) throw new Error(`Sheet is missing required columns: ${missingHeaders.join(", ")}. No inventory was changed.`);

    // Short-circuit unchanged source
    const lastOk = await db.feedSyncRun.findFirst({ where: { feedId, status: "SUCCESS" }, orderBy: { startedAt: "desc" } });
    const seenSkus = new Set<string>();
    const dupes = new Set<string>();

    if (lastOk?.sourceHash === fetched.sourceHash && trigger === "SCHEDULED") {
      const rows = await db.sourceInventoryRow.count({ where: { feedId, status: { not: "MISSING" } } });
      await finish("SUCCESS", { ...counts, rowsSeen: rows, unchanged: rows }, fetched.sourceHash, "Source unchanged since last successful sync.");
      return run.id;
    }

    for (let i = 0; i < fetched.rows.length; i++) {
      const raw = fetched.rows[i];
      const rowNumber = i + 2; // header is row 1
      counts.rowsSeen++;
      const sku = (raw.supplier_sku ?? "").trim();
      if (!sku) {
        counts.quarantined++;
        errors.push(`Row ${rowNumber}: empty supplier_sku`);
        continue;
      }
      if (seenSkus.has(sku)) {
        dupes.add(sku);
        counts.quarantined++;
        errors.push(`Row ${rowNumber}: duplicate supplier_sku ${sku} (second occurrence ignored)`);
        continue;
      }
      seenSkus.add(sku);
      if (/^demo/i.test(sku) || /\bdemo\b/i.test(raw.description ?? "") && /example/i.test(raw.description ?? "")) {
        counts.quarantined++;
        errors.push(`Row ${rowNumber}: ${sku} looks like the DEMO example row and was not imported`);
        continue;
      }

      const h = rowHash(raw);
      const validation = validateRow(raw);
      const rowData = {
        rowNumber,
        rawJson: raw as object,
        rowHash: h,
        lastSeenAt: fetched.fetchedAt,
        missingSince: null as Date | null,
        status: validation.ok ? ("VALID" as const) : ("INVALID" as const),
        validationErrors: (validation.ok ? (validation.publishBlockers.length ? validation.publishBlockers : null) : validation.errors) as object | null,
      };
      const prevRow = await db.sourceInventoryRow.findUnique({ where: { feedId_supplierSku: { feedId, supplierSku: sku } } });
      await db.sourceInventoryRow.upsert({
        where: { feedId_supplierSku: { feedId, supplierSku: sku } },
        create: { feedId, supplierSku: sku, ...rowData, validationErrors: rowData.validationErrors ?? undefined },
        update: { ...rowData, validationErrors: rowData.validationErrors ?? Prisma.JsonNull },
      });

      if (!validation.ok) {
        counts.quarantined++;
        errors.push(`Row ${rowNumber} (${sku}): ${validation.errors.map((e) => `${e.field}: ${e.message}`).join("; ")}`);
        // Existing gemstone keeps its last good data; flag for review only.
        await db.gemstone.updateMany({ where: { supplierOrgId: feed.orgId, supplierSku: sku }, data: { validationErrors: validation.errors as object, lastSyncedAt: fetched.fetchedAt } });
        continue;
      }

      const existing = await db.gemstone.findUnique({ where: { supplierOrgId_supplierSku: { supplierOrgId: feed.orgId, supplierSku: sku } } });
      if (!existing) {
        const publicId = newPublicId("gem");
        const data = supplierFields(validation.row, publicId);
        const gem = await db.gemstone.create({
          data: {
            ...data,
            publicId,
            supplierOrgId: feed.orgId,
            supplierSku: sku,
            listingState: "DRAFT",
            availabilityState: "UNAVAILABLE",
            validationErrors: validation.publishBlockers.length ? (validation.publishBlockers as object) : Prisma.JsonNull,
            lastSyncedAt: fetched.fetchedAt,
            platformUpdatedAt: new Date(),
            changeSeq: nextChangeSeq(),
          },
        });
        await syncMedia(gem.id, validation.row);
        await db.inventoryEvent.create({ data: { gemstoneId: gem.id, type: "IMPORTED", toState: "DRAFT", actorType: "SYSTEM", actorId: `feed:${feedId}` } });
        await db.sourceInventoryRow.update({ where: { feedId_supplierSku: { feedId, supplierSku: sku } }, data: { lastImportedAt: fetched.fetchedAt } });
        counts.added++;
        if (diff.length < MAX_DIFF_ENTRIES) diff.push({ sku, change: "added" });
        continue;
      }

      if (prevRow?.rowHash === h && prevRow.status === "VALID") {
        counts.unchanged++;
        await db.gemstone.update({ where: { id: existing.id }, data: { lastSyncedAt: fetched.fetchedAt, sourceMissingSince: null } });
        continue;
      }

      const data = supplierFields(validation.row, existing.publicId);
      const changes = diffGem(existing, data);
      const conflicts: string[] = [];
      const held = ["PENDING_SUPPLIER_CONFIRMATION", "CONFIRMED_RESERVED", "ORDERED", "SOLD"].includes(existing.availabilityState);
      if (held && changes.supplierAvailability) conflicts.push(`sheet says ${data.supplierAvailability} but platform state is ${existing.availabilityState}; platform state kept`);
      if (held && changes.supplierPriceUsd) conflicts.push("supplier price changed while a hold/order exists; existing snapshots are unaffected");

      await db.gemstone.update({
        where: { id: existing.id },
        data: {
          ...data,
          slug: existing.slug, // slugs are stable once created
          validationErrors: validation.publishBlockers.length ? (validation.publishBlockers as object) : Prisma.JsonNull,
          lastSyncedAt: fetched.fetchedAt,
          sourceMissingSince: null,
          platformUpdatedAt: Object.keys(changes).length ? new Date() : existing.platformUpdatedAt,
          changeSeq: Object.keys(changes).length ? nextChangeSeq() : existing.changeSeq,
        },
      });
      await syncMedia(existing.id, validation.row);
      await db.sourceInventoryRow.update({ where: { feedId_supplierSku: { feedId, supplierSku: sku } }, data: { lastImportedAt: fetched.fetchedAt } });
      if (Object.keys(changes).length) {
        await db.inventoryEvent.create({ data: { gemstoneId: existing.id, type: conflicts.length ? "SOURCE_CONFLICT" : "SOURCE_UPDATED", actorType: "SYSTEM", actorId: `feed:${feedId}`, meta: JSON.parse(JSON.stringify({ changes, conflicts })) } });
        counts.updated++;
        if (diff.length < MAX_DIFF_ENTRIES) diff.push({ sku, change: "updated", changes, conflicts });
      } else {
        counts.unchanged++;
      }
      await recomputeAvailability(existing.id);
    }

    // Rows that disappeared from the sheet
    const vanished = await db.sourceInventoryRow.findMany({ where: { feedId, supplierSku: { notIn: [...seenSkus] } } });
    for (const r of vanished) {
      counts.missing++;
      const since = r.missingSince ?? fetched.fetchedAt;
      await db.sourceInventoryRow.update({ where: { id: r.id }, data: { status: "MISSING", missingSince: since } });
      const gem = await db.gemstone.findUnique({ where: { supplierOrgId_supplierSku: { supplierOrgId: feed.orgId, supplierSku: r.supplierSku } } });
      if (!gem) continue;
      if (!gem.sourceMissingSince) {
        await db.gemstone.update({ where: { id: gem.id }, data: { sourceMissingSince: since } });
        await db.inventoryEvent.create({ data: { gemstoneId: gem.id, type: "SOURCE_MISSING", actorType: "SYSTEM", actorId: `feed:${feedId}` } });
      } else {
        const healthyRunsSince = await db.feedSyncRun.count({ where: { feedId, status: "SUCCESS", startedAt: { gt: gem.sourceMissingSince } } });
        if (healthyRunsSince + 1 >= MISSING_RUNS_BEFORE_WITHDRAW && !["PENDING_SUPPLIER_CONFIRMATION", "CONFIRMED_RESERVED", "ORDERED", "SOLD"].includes(gem.availabilityState) && gem.availabilityState !== "UNAVAILABLE") {
          await db.gemstone.update({ where: { id: gem.id }, data: { availabilityState: "UNAVAILABLE", platformUpdatedAt: new Date(), changeSeq: nextChangeSeq() } });
          await db.inventoryEvent.create({ data: { gemstoneId: gem.id, type: "WITHDRAWN_MISSING_SOURCE", fromState: gem.availabilityState, toState: "UNAVAILABLE", actorType: "SYSTEM", actorId: `feed:${feedId}`, meta: { missingSince: gem.sourceMissingSince, healthyRunsSince } } });
          if (diff.length < MAX_DIFF_ENTRIES) diff.push({ sku: r.supplierSku, change: "withdrawn_missing_source" });
        }
      }
    }

    const status = counts.quarantined > 0 ? "PARTIAL" : "SUCCESS";
    await finish(status, counts, fetched.sourceHash, errors.length ? errors.slice(0, 100).join("\n") : fetched.note ?? null);
    return run.id;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await db.feedSyncRun.update({ where: { id: run.id }, data: { status: "FAILED", endedAt: new Date(), errorSummary: msg, ...counts } });
    await db.supplierFeed.update({ where: { id: feedId }, data: { lastRunAt: new Date(), lastError: msg, status: "ERROR", lockedAt: null } });
    throw e;
  }

  async function finish(status: "SUCCESS" | "PARTIAL", c: typeof counts, hash: string, summary: string | null) {
    await db.feedSyncRun.update({ where: { id: run.id }, data: { status, endedAt: new Date(), sourceHash: hash, errorSummary: summary, diffJson: diff.length ? (diff as object) : undefined, ...c } });
    await db.supplierFeed.update({ where: { id: feedId }, data: { lastRunAt: new Date(), lastSuccessAt: new Date(), lastError: status === "PARTIAL" ? "Some rows were quarantined; see the latest run." : null, status: "ACTIVE", lockedAt: null } });
    if (actorId) await db.auditEvent.create({ data: { actorId, action: "feed.sync", targetType: "SupplierFeed", targetId: feedId, meta: { runId: run.id, status, ...c } } });
  }
}

export type { FieldError };
