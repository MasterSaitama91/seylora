/**
 * Load the DEMO supplier fixture so sandbox (gsn_test_) API keys have stones to test with.
 * DEMO stones are never shown on the public site, the retailer portal catalog or to live keys
 * (see src/lib/sandbox.ts). Safe to re-run.
 *
 *   npx tsx scripts/sandbox-demo.ts
 */
import "dotenv/config";
import { copyFile, mkdir } from "fs/promises";
import path from "path";
import { db } from "../src/lib/db";
import { runFeedSync } from "../src/lib/feeds/importer";
import { recomputeAvailability } from "../src/lib/inventory";

async function main() {
  const supplier = await db.organization.findUniqueOrThrow({ where: { slug: "demo-ratnapura-gems" } });
  const feed = await db.supplierFeed.findFirstOrThrow({ where: { orgId: supplier.id, sourceType: "FIXTURE" } });
  await db.supplierFeed.update({ where: { id: feed.id }, data: { status: "ACTIVE", lockedAt: null } });
  await runFeedSync(feed.id, "MANUAL");

  const mediaRoot = process.env.MEDIA_ROOT ?? path.join(process.cwd(), "storage", "media");
  const gems = await db.gemstone.findMany({ where: { supplierOrgId: supplier.id }, include: { media: true } });
  let approved = 0;
  for (const g of gems) {
    await mkdir(path.join(mediaRoot, g.id), { recursive: true });
    for (const m of g.media) {
      const src = m.kind === "PHOTO" ? path.join("fixtures", "media", `${g.supplierSku}-${m.slot}.webp`) : path.join("fixtures", "media", `${g.supplierSku}.mp4`);
      const rel = `${g.id}/demo-${m.kind.toLowerCase()}-${m.slot}.${m.kind === "PHOTO" ? "webp" : "mp4"}`;
      try {
        await copyFile(src, path.join(mediaRoot, rel));
        await db.gemstoneMedia.update({ where: { id: m.id }, data: { storagePath: rel, mimeType: m.kind === "PHOTO" ? "image/webp" : "video/mp4", status: "APPROVED", error: null } });
      } catch {
        /* fixture intentionally missing for some slots */
      }
    }
    const fresh = await db.gemstone.findUniqueOrThrow({ where: { id: g.id }, include: { media: true } });
    const photos = fresh.media.filter((m) => m.kind === "PHOTO" && m.status === "APPROVED").length;
    if (photos >= 1 && fresh.supplierPriceUsd) {
      await db.gemstone.update({ where: { id: g.id }, data: { listingState: "APPROVED", mediaException: true, reviewNotes: "DEMO: sandbox inventory", publishedAt: fresh.publishedAt ?? new Date() } });
      approved++;
    }
    await recomputeAvailability(g.id);
  }
  const available = await db.gemstone.count({ where: { supplierOrgId: supplier.id, availabilityState: "AVAILABLE" } });
  console.log(`DEMO sandbox inventory: ${gems.length} stones, ${approved} approved, ${available} available`);
}

main().finally(() => db.$disconnect());
