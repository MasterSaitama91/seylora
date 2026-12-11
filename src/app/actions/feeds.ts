"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireSuperAdmin, audit } from "@/lib/auth";
import { FEED_SCOPE, createFeedFor, activeFeedFor, saveFeedMeta, clearFeedCache } from "@/lib/csv-feed";

type Res = { ok: boolean; message: string; url?: string };

export async function createRetailerFeed(orgId: string, regenerate = false): Promise<Res> {
  const u = await requireSuperAdmin();
  const org = await db.organization.findUnique({ where: { id: orgId } });
  if (!org || org.type !== "RETAILER") return { ok: false, message: "Retailer not found." };
  if (org.status !== "APPROVED") return { ok: false, message: "Approve the retailer before giving them a feed." };
  const existing = await activeFeedFor(orgId);
  const { url } = await createFeedFor(orgId, u.id, existing?.meta?.fullMediaOnly ?? true);
  await audit(regenerate ? "csvfeed.regenerate" : "csvfeed.create", { actorId: u.id, targetType: "Organization", targetId: orgId });
  revalidatePath("/admin/retailers");
  return { ok: true, message: regenerate ? "New link created. The old link stopped working." : "Feed link created.", url };
}

export async function revokeRetailerFeed(orgId: string): Promise<Res> {
  const u = await requireSuperAdmin();
  const n = await db.apiCredential.updateMany({ where: { orgId, scopes: FEED_SCOPE, revokedAt: null }, data: { revokedAt: new Date() } });
  clearFeedCache();
  await audit("csvfeed.revoke", { actorId: u.id, targetType: "Organization", targetId: orgId });
  revalidatePath("/admin/retailers");
  return { ok: true, message: n.count ? "Feed revoked. The link now returns 410 Gone." : "No active feed." };
}

export async function setRetailerFeedMedia(orgId: string, fullMediaOnly: boolean): Promise<Res> {
  const u = await requireSuperAdmin();
  const f = await activeFeedFor(orgId);
  if (!f?.meta) return { ok: false, message: "No active feed." };
  await saveFeedMeta(f.cred.id, { ...f.meta, fullMediaOnly });
  clearFeedCache();
  await audit("csvfeed.media", { actorId: u.id, targetType: "Organization", targetId: orgId, meta: { fullMediaOnly } });
  revalidatePath("/admin/retailers");
  return { ok: true, message: fullMediaOnly ? "Feed now lists only stones with 5 photos and a video." : "Feed now lists every stone shown on the site." };
}
