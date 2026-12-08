/** Requires DATABASE_URL pointing at a seeded database (npm run db:seed). */
import "dotenv/config";
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { db } from "../src/lib/db";
import { createHold, confirmHold, releaseHold, convertHoldToOrder, ReservationError } from "../src/lib/inventory";
import { runFeedSync } from "../src/lib/feeds/importer";

after(() => db.$disconnect());

async function freshGem() {
  const gem = await db.gemstone.findFirstOrThrow({ where: { supplierSku: "RG-RUB-0088" } });
  await db.availabilityHold.updateMany({ where: { gemstoneId: gem.id, status: { in: ["PENDING_SUPPLIER_CONFIRMATION", "CONFIRMED"] } }, data: { status: "CANCELLED", releasedAt: new Date() } });
  await db.gemstone.update({ where: { id: gem.id }, data: { availabilityState: "AVAILABLE" } });
  const retailer = await db.organization.findFirstOrThrow({ where: { slug: "demo-retailer" } });
  return { gem, retailer };
}

test("only one of N concurrent reservations succeeds", async () => {
  const { gem, retailer } = await freshGem();
  const results = await Promise.allSettled(Array.from({ length: 8 }, (_, i) => createHold({ gemstoneId: gem.id, retailerOrgId: retailer.id, idempotencyKey: `t-${Date.now()}-${i}` })));
  const ok = results.filter((r) => r.status === "fulfilled");
  const rejected = results.filter((r) => r.status === "rejected") as PromiseRejectedResult[];
  assert.equal(ok.length, 1);
  assert.equal(rejected.length, 7);
  assert.ok(rejected.every((r) => r.reason instanceof ReservationError && r.reason.code === "NOT_AVAILABLE"));
});

test("hourly sync never overrides a platform hold; confirm -> order -> ORDERED", async () => {
  const { gem, retailer } = await freshGem();
  const { hold } = await createHold({ gemstoneId: gem.id, retailerOrgId: retailer.id });
  await runFeedSync("demo-feed", "MANUAL");
  const afterSync = await db.gemstone.findUniqueOrThrow({ where: { id: gem.id } });
  assert.equal(afterSync.availabilityState, "PENDING_SUPPLIER_CONFIRMATION");
  await assert.rejects(() => convertHoldToOrder(hold.id, {}), /supplier-confirmed/);
  await confirmHold(hold.id, "test");
  const { order } = await convertHoldToOrder(hold.id, { idempotencyKey: `o-${Date.now()}` });
  assert.equal(Number(order.subtotalUsd), Number(hold.sellPriceUsd));
  const ordered = await db.gemstone.findUniqueOrThrow({ where: { id: gem.id } });
  assert.equal(ordered.availabilityState, "ORDERED");
  await runFeedSync("demo-feed", "MANUAL");
  assert.equal((await db.gemstone.findUniqueOrThrow({ where: { id: gem.id } })).availabilityState, "ORDERED");
  // cleanup so other tests can reuse the stone
  await db.order.deleteMany({ where: { id: order.id } });
  await db.availabilityHold.update({ where: { id: hold.id }, data: { status: "CANCELLED", releasedAt: new Date() } });
  await db.gemstone.update({ where: { id: gem.id }, data: { availabilityState: "AVAILABLE" } });
});

test("released hold returns the stone to AVAILABLE from source data", async () => {
  const { gem, retailer } = await freshGem();
  const { hold } = await createHold({ gemstoneId: gem.id, retailerOrgId: retailer.id });
  await releaseHold(hold.id, "REJECTED", "test");
  assert.equal((await db.gemstone.findUniqueOrThrow({ where: { id: gem.id } })).availabilityState, "AVAILABLE");
});
