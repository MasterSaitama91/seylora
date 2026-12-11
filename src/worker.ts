/**
 * Background worker (run under PM2 as a separate process):
 *  - every minute: enqueue hourly feed syncs that are due, expire holds
 *  - continuously: process JobQueue (feed.sync, media.import, webhook.dispatch)
 */
import "dotenv/config";
import cron from "node-cron";
import { createHmac } from "crypto";
import { decryptSecret } from "./lib/secrets";
import { safePost } from "./lib/net-guard";
import { db } from "./lib/db";
import { runFeedSync } from "./lib/feeds/importer";
import { importGemstoneMedia } from "./lib/media";
import { expireHolds } from "./lib/inventory";
import { runAgent } from "./lib/agent";
import { sendWeeklyReport } from "./lib/weekly-report";

const WORKER_ID = `worker-${process.pid}`;
const log = (...a: unknown[]) => console.log(new Date().toISOString(), "[worker]", ...a);

async function enqueueDueFeeds() {
  const feeds = await db.supplierFeed.findMany({ where: { status: { in: ["ACTIVE", "ERROR"] } } });
  for (const f of feeds) {
    const due = !f.lastRunAt || Date.now() - f.lastRunAt.getTime() >= f.syncIntervalMin * 60_000;
    if (!due) continue;
    const pending = await db.jobQueue.findFirst({ where: { type: "feed.sync", status: { in: ["QUEUED", "RUNNING"] }, payload: { path: "$.feedId", equals: f.id } } });
    if (pending) continue;
    await db.jobQueue.create({ data: { type: "feed.sync", payload: { feedId: f.id, trigger: "SCHEDULED" } } });
    log("enqueued feed.sync", f.id);
  }
}

async function claimJob() {
  const job = await db.jobQueue.findFirst({ where: { status: "QUEUED", runAt: { lte: new Date() } }, orderBy: { runAt: "asc" } });
  if (!job) return null;
  const claimed = await db.jobQueue.updateMany({ where: { id: job.id, status: "QUEUED" }, data: { status: "RUNNING", lockedAt: new Date(), lockedBy: WORKER_ID, attempts: { increment: 1 } } });
  return claimed.count === 1 ? job : null;
}

async function dispatchWebhook(payload: { event: string; holdId?: string; orderId?: string }) {
  let orgId: string | null = null;
  let body: unknown = null;
  if (payload.holdId) {
    const h = await db.availabilityHold.findUnique({ where: { id: payload.holdId }, include: { gemstone: true } });
    if (!h) return;
    orgId = h.retailerOrgId;
    body = { id: h.publicId, gemstone_id: h.gemstone.publicId, status: h.status.toLowerCase(), price: { amount: Number(h.sellPriceUsd), currency: "USD" }, expires_at: h.expiresAt.toISOString() };
  } else if (payload.orderId) {
    const o = await db.order.findUnique({ where: { id: payload.orderId } });
    if (!o) return;
    orgId = o.retailerOrgId;
    body = { id: o.publicId, status: o.status.toLowerCase(), subtotal: { amount: Number(o.subtotalUsd), currency: "USD" } };
  }
  if (!orgId) return;
  const endpoints = await db.webhookEndpoint.findMany({ where: { orgId, active: true } });
  for (const ep of endpoints) {
    if (!ep.events.split(",").some((e) => e.trim() === payload.event || e.trim() === "*")) continue;
    const delivery = await db.webhookDelivery.create({ data: { endpointId: ep.id, eventType: payload.event, payload: { event: payload.event, data: body } as object } });
    await deliver(delivery.id);
  }
}

async function deliver(deliveryId: string) {
  const d = await db.webhookDelivery.findUniqueOrThrow({ where: { id: deliveryId }, include: { endpoint: true } });
  const ts = Math.floor(Date.now() / 1000);
  const raw = JSON.stringify({ id: d.id, type: d.eventType, created_at: d.createdAt.toISOString(), ...(d.payload as object) });
  const sig = createHmac("sha256", decryptSecret(d.endpoint.secret)).update(`${ts}.${raw}`).digest("hex");
  const backoff = new Date(Date.now() + Math.min(60_000 * 2 ** d.attempts, 3_600_000));
  const r = await safePost(d.endpoint.url, { "content-type": "application/json", "x-gsn-signature": `t=${ts},v1=${sig}`, "x-gsn-delivery": d.id }, raw);
  if ("blocked" in r) {
    // Private / internal destination: never retry, switch the endpoint off.
    await db.webhookDelivery.update({ where: { id: d.id }, data: { attempts: { increment: 1 }, status: "FAILED", lastError: "blocked: " + r.error, nextAttempt: null } });
    await db.webhookEndpoint.update({ where: { id: d.endpointId }, data: { active: false } });
    log("webhook endpoint disabled (private address)", d.endpointId);
  } else if ("status" in r) {
    await db.webhookDelivery.update({ where: { id: d.id }, data: { attempts: { increment: 1 }, lastStatus: r.status, status: r.ok ? "DELIVERED" : "FAILED", deliveredAt: r.ok ? new Date() : null, nextAttempt: r.ok ? null : backoff } });
  } else {
    await db.webhookDelivery.update({ where: { id: d.id }, data: { attempts: { increment: 1 }, status: "FAILED", lastError: r.error, nextAttempt: backoff } });
  }
}

async function retryWebhooks() {
  const due = await db.webhookDelivery.findMany({ where: { status: "FAILED", attempts: { lt: 8 }, nextAttempt: { lte: new Date() } }, take: 20 });
  for (const d of due) await deliver(d.id);
}

// Failed media (e.g. a private Google Drive file) is retried hourly, so fixing sharing in Drive is enough.
let lastMediaRetry = 0;
async function retryFailedMedia() {
  if (Date.now() - lastMediaRetry < 60 * 60_000) return;
  lastMediaRetry = Date.now();
  const failed = await db.gemstoneMedia.findMany({ where: { status: "FAILED", updatedAt: { lt: new Date(Date.now() - 50 * 60_000) } }, select: { gemstoneId: true }, distinct: ["gemstoneId"], take: 300 });
  let n = 0;
  for (const f of failed) {
    const pending = await db.jobQueue.findFirst({ where: { type: "media.import", status: { in: ["QUEUED", "RUNNING"] }, payload: { path: "$.gemstoneId", equals: f.gemstoneId } } });
    if (pending) continue;
    await db.jobQueue.create({ data: { type: "media.import", payload: { gemstoneId: f.gemstoneId, trigger: "RETRY" } } });
    n++;
  }
  if (n) log("re-queued media.import for", n, "gemstones with failed media");
}

async function processOne() {
  const job = await claimJob();
  if (!job) return false;
  const p = job.payload as Record<string, string>;
  try {
    if (job.type === "feed.sync") await runFeedSync(p.feedId, (p.trigger as "SCHEDULED" | "MANUAL") ?? "SCHEDULED", p.actorId);
    else if (job.type === "media.import") await importGemstoneMedia(p.gemstoneId);
    else if (job.type === "webhook.dispatch") await dispatchWebhook(p as { event: string; holdId?: string; orderId?: string });
    else throw new Error(`Unknown job type ${job.type}`);
    await db.jobQueue.update({ where: { id: job.id }, data: { status: "DONE", lockedAt: null } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    const retry = job.attempts < job.maxAttempts;
    await db.jobQueue.update({ where: { id: job.id }, data: { status: retry ? "QUEUED" : "FAILED", lastError: msg, lockedAt: null, runAt: new Date(Date.now() + 60_000 * 2 ** job.attempts) } });
    log("job failed", job.type, job.id, msg, retry ? "(will retry)" : "(gave up)");
  }
  return true;
}

async function loop() {
  for (;;) {
    try {
      const did = await processOne();
      if (!did) await new Promise((r) => setTimeout(r, 3000));
    } catch (e) {
      log("loop error", e);
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

async function main() {
  log("starting", WORKER_ID);
  // Recover jobs abandoned by a crashed worker (>15 min RUNNING)
  await db.jobQueue.updateMany({ where: { status: "RUNNING", lockedAt: { lt: new Date(Date.now() - 15 * 60_000) } }, data: { status: "QUEUED", lockedAt: null } });
  cron.schedule("* * * * *", async () => {
    try {
      await enqueueDueFeeds();
      const n = await expireHolds();
      if (n) log("expired holds", n);
      await retryWebhooks();
      await retryFailedMedia();
      runAgent().then((r) => { if (r === "error") log("ai agent run failed, see Admin > AI agent"); }).catch((e) => log("ai agent", e));
    } catch (e) {
      log("cron error", e);
    }
  });
  // Weekly leads and chats email: Mondays 8:00 New York time (skips if already sent in the last 6 days).
  cron.schedule("0 8 * * 1", () => {
    sendWeeklyReport().then((r) => log("weekly report", r.reason)).catch((e) => log("weekly report failed", e));
  }, { timezone: "America/New_York" });
  await enqueueDueFeeds();
  await loop();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
