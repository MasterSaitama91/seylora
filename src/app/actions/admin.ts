"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin, requireSuperAdmin, audit } from "@/lib/auth";
import { recomputeAvailability, confirmHold, releaseHold } from "@/lib/inventory";
import { runFeedSync } from "@/lib/feeds/importer";
import { nextChangeSeq } from "@/lib/changes";
import { notifyOrgDecision, notifyHoldConfirmed, notifyOrderStatus } from "@/lib/notify";
import { getMailSettings } from "@/lib/email";

export async function setOrgStatus(orgId: string, status: "APPROVED" | "REJECTED" | "SUSPENDED", notes?: string): Promise<{ ok: boolean; message: string }> {
  const u = await requireSuperAdmin();
  const org = await db.organization.findUnique({ where: { id: orgId }, include: { feeds: true } });
  if (!org) return { ok: false, message: "Organization not found." };
  await db.organization.update({ where: { id: orgId }, data: { status, reviewNotes: notes ?? undefined, approvedAt: status === "APPROVED" ? new Date() : undefined } });
  let extra = "";
  if (status === "APPROVED" && org.type === "RETAILER") await db.retailerProfile.updateMany({ where: { orgId }, data: { verifiedAt: new Date() } });
  if (status === "APPROVED" && org.type === "SUPPLIER") {
    const pending = org.feeds.filter((f) => f.status === "PENDING" && (f.sheetId || f.sourceUrl));
    for (const f of pending) {
      await db.supplierFeed.update({ where: { id: f.id }, data: { status: "ACTIVE" } });
      void runFeedSync(f.id, "MANUAL", u.id).catch(() => null);
    }
    if (pending.length) extra = " Their saved feed is now active and a first import has started.";
  }
  await audit("org." + status.toLowerCase(), { actorId: u.id, targetType: "Organization", targetId: orgId, meta: { notes } });
  const mail = await getMailSettings();
  await notifyOrgDecision(orgId, status, notes);
  revalidatePath("/admin");
  revalidatePath("/admin/suppliers");
  revalidatePath("/admin/retailers");
  const word = status === "APPROVED" ? "Approved." : status === "REJECTED" ? "Rejected." : "Suspended.";
  return { ok: true, message: word + extra + (mail.token ? " Email sent to " + (org.contactEmail ?? "the account owner") + "." : " No email sent yet: add the Postmark token in Settings.") };
}

export async function setListingState(gemstoneId: string, state: "APPROVED" | "REJECTED" | "PENDING_REVIEW" | "WITHDRAWN", notes?: string) {
  const u = await requireAdmin();
  const before = await db.gemstone.findUniqueOrThrow({ where: { id: gemstoneId } });
  await db.gemstone.update({ where: { id: gemstoneId }, data: { listingState: state, reviewNotes: notes ?? undefined, platformUpdatedAt: new Date(), changeSeq: nextChangeSeq(), ...(state === "APPROVED" && !before.publishedAt ? { publishedAt: new Date() } : {}) } });
  await db.inventoryEvent.create({ data: { gemstoneId, type: "LISTING_STATE", fromState: before.listingState, toState: state, actorType: "USER", actorId: u.id, meta: { notes } } });
  await recomputeAvailability(gemstoneId);
  await audit("listing.state", { actorId: u.id, targetType: "Gemstone", targetId: gemstoneId, meta: { state, notes } });
  revalidatePath(`/admin/inventory/${gemstoneId}`);
}

export async function setMediaException(gemstoneId: string, enabled: boolean, note: string) {
  const u = await requireSuperAdmin();
  if (enabled && note.trim().length < 8) throw new Error("A documented reason is required for a media exception");
  await db.gemstone.update({ where: { id: gemstoneId }, data: { mediaException: enabled, mediaExceptionNote: enabled ? note : null } });
  await recomputeAvailability(gemstoneId);
  await audit("listing.media_exception", { actorId: u.id, targetType: "Gemstone", targetId: gemstoneId, meta: { enabled, note } });
  revalidatePath(`/admin/inventory/${gemstoneId}`);
}

export async function setOriginEvidence(gemstoneId: string, evidence: "SUPPLIER_DECLARED" | "LAB_DOCUMENTED", note: string) {
  const u = await requireAdmin();
  const g = await db.gemstone.findUniqueOrThrow({ where: { id: gemstoneId } });
  if (evidence === "LAB_DOCUMENTED" && !g.certificateUrl) throw new Error("Attach a certificate URL before marking origin as lab documented");
  await db.gemstone.update({ where: { id: gemstoneId }, data: { originEvidence: evidence, platformUpdatedAt: new Date(), changeSeq: nextChangeSeq() } });
  await audit("listing.origin_evidence", { actorId: u.id, targetType: "Gemstone", targetId: gemstoneId, meta: { evidence, note } });
  revalidatePath(`/admin/inventory/${gemstoneId}`);
}

export async function syncFeedNow(feedId: string) {
  const u = await requireAdmin();
  try {
    await runFeedSync(feedId, "MANUAL", u.id);
    return { ok: true, message: "Sync finished." };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Sync failed" };
  } finally {
    revalidatePath("/admin/feeds");
  }
}

export async function adminHold(holdId: string, action: "CONFIRM" | "REJECT" | "CANCEL") {
  const u = await requireAdmin();
  if (action === "CONFIRM") await confirmHold(holdId, u.id);
  else await releaseHold(holdId, action === "REJECT" ? "REJECTED" : "CANCELLED", u.id);
  if (action === "CONFIRM") void notifyHoldConfirmed(holdId);
  await audit(`hold.${action.toLowerCase()}`, { actorId: u.id, targetType: "AvailabilityHold", targetId: holdId });
  revalidatePath("/admin/holds");
  revalidatePath("/supplier/holds");
  revalidatePath("/retailer/reservations");
}

const ruleSchema = z.object({
  scope: z.enum(["GLOBAL", "CATEGORY", "GEMSTONE", "RETAILER", "NEGOTIATED"]),
  markupPct: z.string().regex(/^\d{1,3}(\.\d{1,3})?$/, "e.g. 35 or 32.5"),
  fixedSellUsd: z.string().regex(/^(\d+(\.\d{1,2})?)?$/).optional(),
  category: z.string().optional(),
  gemstoneId: z.string().optional(),
  retailerOrgId: z.string().optional(),
  reason: z.string().min(5, "Explain why this rule exists"),
});

export type RuleState = { error?: string; ok?: boolean };
export async function createPricingRule(_: RuleState, fd: FormData): Promise<RuleState> {
  const u = await requireSuperAdmin();
  const p = ruleSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const d = p.data;
  if (d.scope === "CATEGORY" && !d.category) return { error: "Category rules need a gemstone type" };
  if ((d.scope === "GEMSTONE" || d.scope === "NEGOTIATED") && !d.gemstoneId) return { error: "This scope needs a gemstone id" };
  if ((d.scope === "RETAILER" || d.scope === "NEGOTIATED") && !d.retailerOrgId) return { error: "This scope needs a retailer" };
  let gemId: string | undefined;
  if (d.gemstoneId) {
    const g = await db.gemstone.findFirst({ where: { OR: [{ id: d.gemstoneId }, { publicId: d.gemstoneId }] } });
    if (!g) return { error: "Gemstone not found" };
    gemId = g.id;
  }
  if (d.scope === "GLOBAL") await db.pricingRule.updateMany({ where: { scope: "GLOBAL", active: true }, data: { active: false, effectiveTo: new Date() } });
  const r = await db.pricingRule.create({ data: { scope: d.scope, markupPct: d.markupPct, fixedSellUsd: d.fixedSellUsd || null, category: d.category || null, gemstoneId: gemId, retailerOrgId: d.retailerOrgId || null, reason: d.reason, createdBy: u.id } });
  await audit("pricing.rule.create", { actorId: u.id, targetType: "PricingRule", targetId: r.id, meta: d });
  revalidatePath("/admin/pricing");
  return { ok: true };
}

export async function deactivateRule(id: string) {
  const u = await requireSuperAdmin();
  await db.pricingRule.update({ where: { id }, data: { active: false, effectiveTo: new Date() } });
  await audit("pricing.rule.deactivate", { actorId: u.id, targetType: "PricingRule", targetId: id });
  revalidatePath("/admin/pricing");
}

export async function updateOrderStatus(orderId: string, status: "CONFIRMED" | "FULFILLING" | "SHIPPED" | "DELIVERED" | "CANCELLED", tracking?: { carrier?: string; number?: string; url?: string }) {
  const u = await requireAdmin();
  const o = await db.order.update({ where: { id: orderId }, data: { status, trackingJson: tracking ? (tracking as object) : undefined } });
  if (status === "DELIVERED") {
    const items = await db.orderItem.findMany({ where: { orderId } });
    for (const it of items) await db.gemstone.update({ where: { id: it.gemstoneId }, data: { availabilityState: "SOLD", platformUpdatedAt: new Date(), changeSeq: nextChangeSeq() } });
  }
  await audit("order.status", { actorId: u.id, targetType: "Order", targetId: o.id, meta: { status, tracking } });
  void notifyOrderStatus(orderId, status, tracking);
  await db.jobQueue.create({ data: { type: "webhook.dispatch", payload: { event: `order.${status.toLowerCase()}`, orderId } } });
  revalidatePath("/admin/orders");
}

export async function resendOrgEmail(orgId: string): Promise<{ ok: boolean; message: string }> {
  await requireSuperAdmin();
  const org = await db.organization.findUnique({ where: { id: orgId } });
  if (!org) return { ok: false, message: "Organization not found." };
  if (org.status === "APPLICANT") return { ok: false, message: "Nothing to resend while the application is open." };
  const mail = await getMailSettings();
  if (!mail.token) return { ok: false, message: "Add the Postmark token in Settings first." };
  await notifyOrgDecision(orgId, org.status, org.reviewNotes ?? undefined);
  return { ok: true, message: "Email sent again to " + (org.contactEmail ?? "the account owner") + "." };
}
