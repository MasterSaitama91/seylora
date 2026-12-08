import { Prisma } from "@prisma/client";
import { db } from "./db";
import { nextChangeSeq } from "./changes";
import { newPublicId } from "./ids";
import { snapshotPrice } from "./pricing";
import { feedStaleness, getSettings } from "./settings";
import { notifyHoldCreated, notifyHoldConfirmed, notifyHoldReleased, notifyOrderPlaced } from "./notify";
import { isDemoSupplierSlug } from "./sandbox";

const HELD = ["PENDING_SUPPLIER_CONFIRMATION", "CONFIRMED_RESERVED", "ORDERED", "SOLD"] as const;

/**
 * Rebuild the platform availability state from listing + media + supplier data.
 * Never touches a held/ordered/sold stone: those transitions only happen through
 * hold/order services below.
 */
export async function recomputeAvailability(gemstoneId: string) {
  const gem = await db.gemstone.findUniqueOrThrow({ where: { id: gemstoneId }, include: { media: true } });
  if ((HELD as readonly string[]).includes(gem.availabilityState)) return gem.availabilityState;

  const photos = gem.media.filter((m) => m.kind === "PHOTO" && m.status === "APPROVED").length;
  const video = gem.media.some((m) => m.kind === "VIDEO" && m.status === "APPROVED");
  // A media exception still needs at least one approved photo: a stone with photos pending is never active.
  const mediaComplete = gem.mediaException ? photos >= 1 : photos >= 5 && video;
  const sellable = gem.listingState === "APPROVED" && mediaComplete && gem.supplierAvailability === "AVAILABLE" && gem.quantity > 0 && !!gem.supplierPriceUsd;
  const next = sellable ? "AVAILABLE" : "UNAVAILABLE";
  if (next !== gem.availabilityState || mediaComplete !== gem.mediaComplete) {
    await db.gemstone.update({ where: { id: gem.id }, data: { availabilityState: next, mediaComplete, platformUpdatedAt: new Date(), changeSeq: nextChangeSeq() } });
    if (next !== gem.availabilityState) await db.inventoryEvent.create({ data: { gemstoneId: gem.id, type: "AVAILABILITY_RECOMPUTED", fromState: gem.availabilityState, toState: next, actorType: "SYSTEM" } });
  }
  return next;
}

export class ReservationError extends Error {
  constructor(public code: "NOT_AVAILABLE" | "FEED_STALE" | "NOT_FOUND" | "FORBIDDEN" | "NO_PRICE", message: string) {
    super(message);
  }
}

/**
 * Atomic hold: a single conditional UPDATE guarantees that at most one caller
 * flips AVAILABLE -> PENDING_SUPPLIER_CONFIRMATION even under concurrent requests.
 */
export async function createHold(opts: { gemstoneId: string; retailerOrgId: string; idempotencyKey?: string | null; actorId?: string; notes?: string; sandbox?: boolean }) {
  if (opts.idempotencyKey) {
    const dup = await db.availabilityHold.findUnique({ where: { idempotencyKey: opts.idempotencyKey } });
    if (dup) return { hold: dup, replayed: true };
  }
  const gem = await db.gemstone.findUnique({ where: { id: opts.gemstoneId }, include: { supplier: { include: { feeds: { orderBy: { lastSuccessAt: "desc" }, take: 1 } } } } });
  if (!gem || gem.listingState !== "APPROVED") throw new ReservationError("NOT_FOUND", "Gemstone not found");
  // Sandbox keys may only touch DEMO supplier stones, live keys never DEMO ones (defense in depth; routes also scope).
  const sandbox = !!opts.sandbox;
  if (sandbox !== isDemoSupplierSlug(gem.supplier.slug)) throw new ReservationError("NOT_FOUND", "Gemstone not found");
  if (!gem.supplierPriceUsd) throw new ReservationError("NO_PRICE", "Gemstone has no valid price");
  const settings = await getSettings();
  const st = feedStaleness(gem.supplier.feeds[0]?.lastSuccessAt, settings);
  if (st.level === "STALE" && !sandbox) throw new ReservationError("FEED_STALE", "Supplier feed has not been verified recently; reservations are paused until the next successful sync.");

  const snapshot = await snapshotPrice(gem, opts.retailerOrgId, "RESERVATION");
  const expiresAt = new Date(Date.now() + settings.holdTtlMinutes * 60_000);

  const hold = await db.$transaction(async (tx) => {
    const flipped = await tx.gemstone.updateMany({
      where: { id: gem.id, availabilityState: "AVAILABLE", quantity: { gt: 0 } },
      data: { availabilityState: "PENDING_SUPPLIER_CONFIRMATION", platformUpdatedAt: new Date(), changeSeq: nextChangeSeq() },
    });
    if (flipped.count !== 1) throw new ReservationError("NOT_AVAILABLE", "This gemstone is no longer available to reserve");
    const h = await tx.availabilityHold.create({
      data: {
        publicId: newPublicId("hold"),
        gemstoneId: gem.id,
        retailerOrgId: opts.retailerOrgId,
        idempotencyKey: opts.idempotencyKey ?? null,
        priceSnapshotId: snapshot.id,
        sellPriceUsd: snapshot.sellPriceUsd,
        expiresAt,
        notes: opts.notes,
        sandbox,
        createdBy: opts.actorId,
      },
    });
    await tx.inventoryEvent.create({ data: { gemstoneId: gem.id, type: "HOLD_CREATED", fromState: "AVAILABLE", toState: "PENDING_SUPPLIER_CONFIRMATION", actorType: opts.actorId?.startsWith("key_") ? "API" : "USER", actorId: opts.actorId, meta: { holdId: h.id, retailerOrgId: opts.retailerOrgId } } });
    return h;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });

  await db.jobQueue.create({ data: { type: "webhook.dispatch", payload: { event: "reservation.created", holdId: hold.id } } });
  void notifyHoldCreated(hold.id);
  // Sandbox: the DEMO supplier "confirms" instantly so integrations can test the full reserve -> order path.
  if (sandbox) {
    await confirmHold(hold.id, "sandbox-auto");
    await db.jobQueue.create({ data: { type: "webhook.dispatch", payload: { event: "reservation.confirmed", holdId: hold.id } } });
    void notifyHoldConfirmed(hold.id);
    return { hold: await db.availabilityHold.findUniqueOrThrow({ where: { id: hold.id } }), replayed: false };
  }
  return { hold, replayed: false };
}

export async function confirmHold(holdId: string, actorId?: string) {
  return db.$transaction(async (tx) => {
    const h = await tx.availabilityHold.findUniqueOrThrow({ where: { id: holdId } });
    if (h.status !== "PENDING_SUPPLIER_CONFIRMATION") throw new Error(`Hold is ${h.status}`);
    await tx.availabilityHold.update({ where: { id: h.id }, data: { status: "CONFIRMED", confirmedAt: new Date() } });
    await tx.gemstone.update({ where: { id: h.gemstoneId }, data: { availabilityState: "CONFIRMED_RESERVED", platformUpdatedAt: new Date(), changeSeq: nextChangeSeq() } });
    await tx.inventoryEvent.create({ data: { gemstoneId: h.gemstoneId, type: "HOLD_CONFIRMED", fromState: "PENDING_SUPPLIER_CONFIRMATION", toState: "CONFIRMED_RESERVED", actorType: actorId === "sandbox-auto" ? "SYSTEM" : "USER", actorId, meta: { holdId } } });
    return h;
  });
}

/** Release back to stock only after the hold is safely closed; availability is then rebuilt from source data. */
export async function releaseHold(holdId: string, to: "EXPIRED" | "REJECTED" | "CANCELLED", actorId?: string) {
  const h = await db.$transaction(async (tx) => {
    const h = await tx.availabilityHold.findUniqueOrThrow({ where: { id: holdId } });
    if (!["PENDING_SUPPLIER_CONFIRMATION", "CONFIRMED"].includes(h.status)) throw new Error(`Hold is ${h.status}`);
    await tx.availabilityHold.update({ where: { id: h.id }, data: { status: to, releasedAt: new Date() } });
    await tx.gemstone.update({ where: { id: h.gemstoneId }, data: { availabilityState: "UNAVAILABLE", platformUpdatedAt: new Date(), changeSeq: nextChangeSeq() } });
    await tx.inventoryEvent.create({ data: { gemstoneId: h.gemstoneId, type: `HOLD_${to}`, toState: "UNAVAILABLE", actorType: actorId ? "USER" : "SYSTEM", actorId, meta: { holdId } } });
    return h;
  });
  await recomputeAvailability(h.gemstoneId);
  await db.jobQueue.create({ data: { type: "webhook.dispatch", payload: { event: `reservation.${to.toLowerCase()}`, holdId } } });
  void notifyHoldReleased(holdId, to);
  return h;
}

export async function expireHolds() {
  const due = await db.availabilityHold.findMany({ where: { status: "PENDING_SUPPLIER_CONFIRMATION", expiresAt: { lt: new Date() } }, select: { id: true } });
  for (const h of due) await releaseHold(h.id, "EXPIRED");
  return due.length;
}

export async function convertHoldToOrder(holdId: string, opts: { idempotencyKey?: string | null; shipping?: unknown; actorId?: string }) {
  if (opts.idempotencyKey) {
    const dup = await db.order.findUnique({ where: { idempotencyKey: opts.idempotencyKey } });
    if (dup) return { order: dup, replayed: true };
  }
  const order = await db.$transaction(async (tx) => {
    const h = await tx.availabilityHold.findUniqueOrThrow({ where: { id: holdId }, include: { gemstone: true } });
    if (h.status !== "CONFIRMED") throw new Error("Only supplier-confirmed reservations can be ordered");
    const o = await tx.order.create({
      data: {
        publicId: newPublicId("ord"),
        retailerOrgId: h.retailerOrgId,
        holdId: h.id,
        idempotencyKey: opts.idempotencyKey ?? null,
        sandbox: h.sandbox,
        subtotalUsd: h.sellPriceUsd,
        shippingJson: (opts.shipping as object) ?? undefined,
        items: { create: { gemstoneId: h.gemstoneId, priceSnapshotId: h.priceSnapshotId, sellPriceUsd: h.sellPriceUsd, quantity: 1 } },
      },
    });
    await tx.availabilityHold.update({ where: { id: h.id }, data: { status: "CONVERTED" } });
    await tx.gemstone.update({ where: { id: h.gemstoneId }, data: { availabilityState: "ORDERED", platformUpdatedAt: new Date(), changeSeq: nextChangeSeq() } });
    await tx.inventoryEvent.create({ data: { gemstoneId: h.gemstoneId, type: "ORDER_PLACED", fromState: "CONFIRMED_RESERVED", toState: "ORDERED", actorType: opts.actorId?.startsWith("key_") ? "API" : "USER", actorId: opts.actorId, meta: { orderId: o.id } } });
    return o;
  });
  await db.jobQueue.create({ data: { type: "webhook.dispatch", payload: { event: "order.placed", orderId: order.id } } });
  void notifyOrderPlaced(order.id);
  return { order, replayed: false };
}
