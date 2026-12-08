/**
 * Seed: platform org, SuperAdmin, DEMO supplier (fixture feed), DEMO retailer (sandbox key),
 * global 35% rule. All sample records are prefixed DEMO and are never real inventory.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { randomBytes, createHash } from "crypto";
import { copyFile, mkdir } from "fs/promises";
import path from "path";
import { db } from "../src/lib/db";

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@example.com";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? randomBytes(9).toString("base64url");

  const platform = await db.organization.upsert({ where: { slug: "platform" }, update: {}, create: { type: "PLATFORM", status: "APPROVED", name: "Platform", slug: "platform", approvedAt: new Date() } });
  const admin = await db.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: { email: adminEmail, name: "Super Admin", role: "SUPERADMIN", passwordHash: await bcrypt.hash(adminPassword, 12), memberships: { create: { orgId: platform.id, role: "OWNER" } } },
  });

  await db.pricingRule.upsert({ where: { id: "global-default" }, update: {}, create: { id: "global-default", scope: "GLOBAL", markupPct: "35.000", reason: "Default platform markup: +35% on supplier price", createdBy: admin.id } });

  const supplier = await db.organization.upsert({
    where: { slug: "demo-ratnapura-gems" },
    update: {},
    create: { type: "SUPPLIER", status: "APPROVED", name: "DEMO Ratnapura Gems", slug: "demo-ratnapura-gems", country: "Sri Lanka", city: "Ratnapura", contactEmail: "demo-supplier@example.com", approvedAt: new Date(), supplierProfile: { create: { specialties: "sapphire, ruby", sellsOtherChannels: true } } },
  });
  await db.user.upsert({
    where: { email: "demo-supplier@example.com" },
    update: {},
    create: { email: "demo-supplier@example.com", name: "DEMO Supplier", role: "SUPPLIER", passwordHash: await bcrypt.hash("demo-supplier-pass", 12), memberships: { create: { orgId: supplier.id, role: "OWNER" } } },
  });
  const feed = await db.supplierFeed.upsert({
    where: { id: "demo-feed" },
    update: {},
    create: { id: "demo-feed", orgId: supplier.id, name: "DEMO fixture sheet", sourceType: "FIXTURE", sourceUrl: "demo-supplier.csv", tabName: "Inventory", status: "ACTIVE" },
  });

  const retailer = await db.organization.upsert({
    where: { slug: "demo-retailer" },
    update: {},
    create: { type: "RETAILER", status: "APPROVED", name: "DEMO Retail Jewelers", slug: "demo-retailer", country: "United States", website: "https://example.com", contactEmail: "demo-retailer@example.com", approvedAt: new Date(), retailerProfile: { create: { businessType: "Online jeweler", platform: "Shopify", verifiedAt: new Date() } } },
  });
  await db.user.upsert({
    where: { email: "demo-retailer@example.com" },
    update: {},
    create: { email: "demo-retailer@example.com", name: "DEMO Retailer", role: "RETAILER", passwordHash: await bcrypt.hash("demo-retailer-pass", 12), memberships: { create: { orgId: retailer.id, role: "OWNER" } } },
  });
  let sandboxKey: string | null = null;
  const existingKey = await db.apiCredential.findFirst({ where: { orgId: retailer.id, sandbox: true } });
  if (!existingKey) {
    sandboxKey = `gsn_test_${randomBytes(24).toString("base64url")}`;
    await db.apiCredential.create({ data: { orgId: retailer.id, name: "DEMO sandbox key", keyPrefix: sandboxKey.slice(0, 14), keyHash: sha256(sandboxKey), scopes: "catalog:read,reservations:write,orders:write,webhooks:write", sandbox: true, createdBy: admin.id } });
  }

  // Run the fixture import synchronously so the vertical slice is demonstrable immediately.
  const { runFeedSync } = await import("../src/lib/feeds/importer");
  await runFeedSync(feed.id, "MANUAL", admin.id);

  // Attach DEMO placeholder media from fixtures (labelled as demo; never real stone photos).
  const mediaRoot = process.env.MEDIA_ROOT ?? path.join(process.cwd(), "storage", "media");
  const gems = await db.gemstone.findMany({ where: { supplierOrgId: supplier.id }, include: { media: true } });
  for (const g of gems) {
    await mkdir(path.join(mediaRoot, g.id), { recursive: true });
    for (const m of g.media) {
      const src = m.kind === "PHOTO" ? path.join("fixtures", "media", `${g.supplierSku}-${m.slot}.webp`) : path.join("fixtures", "media", `${g.supplierSku}.mp4`);
      const rel = `${g.id}/demo-${m.kind.toLowerCase()}-${m.slot}.${m.kind === "PHOTO" ? "webp" : "mp4"}`;
      try {
        await copyFile(src, path.join(mediaRoot, rel));
        await db.gemstoneMedia.update({ where: { id: m.id }, data: { storagePath: rel, mimeType: m.kind === "PHOTO" ? "image/webp" : "video/mp4", status: "APPROVED", error: null } });
      } catch {
        /* fixture missing on purpose (e.g. RG-SAP-0422 slot 5) */
      }
    }
    // Approve the two complete demo stones so the retailer catalog and API have sellable data.
    if (["RG-SAP-0417", "RG-RUB-0088"].includes(g.supplierSku)) {
      await db.gemstone.update({ where: { id: g.id }, data: { listingState: "APPROVED", reviewNotes: "DEMO: approved by seed", publishedAt: new Date() } });
    }
  }
  await db.jobQueue.deleteMany({ where: { type: "media.import" } });
  const { recomputeAvailability } = await import("../src/lib/inventory");
  for (const g of gems) await recomputeAvailability(g.id);

  console.log("\nSeed complete.");
  console.log(`SuperAdmin: ${adminEmail} / ${process.env.SEED_ADMIN_PASSWORD ? "(password from SEED_ADMIN_PASSWORD)" : adminPassword}`);
  console.log("DEMO supplier login: demo-supplier@example.com / demo-supplier-pass");
  console.log("DEMO retailer login: demo-retailer@example.com / demo-retailer-pass");
  if (sandboxKey) console.log(`DEMO retailer sandbox API key (shown once): ${sandboxKey}`);
}

main().finally(() => db.$disconnect());
