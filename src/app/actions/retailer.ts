"use server";
import { revalidatePath } from "next/cache";
import { randomBytes, createHash } from "crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { encryptSecret } from "@/lib/secrets";
import { assertPublicWebhookUrl } from "@/lib/net-guard";
import { requireRetailer, audit } from "@/lib/auth";
import { releaseHold, convertHoldToOrder } from "@/lib/inventory";
import { SCOPES } from "@/lib/api-auth";

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

export async function cancelReservation(holdId: string) {
  const u = await requireRetailer();
  const h = await db.availabilityHold.findUnique({ where: { id: holdId } });
  if (!h || h.retailerOrgId !== u.orgId) throw new Error("Not your reservation");
  await releaseHold(holdId, "CANCELLED", u.id);
  await audit("hold.cancel", { actorId: u.id, targetType: "AvailabilityHold", targetId: holdId });
  revalidatePath("/retailer/reservations");
}

export async function placeOrder(holdId: string): Promise<{ ok: boolean; message: string }> {
  const u = await requireRetailer();
  const h = await db.availabilityHold.findUnique({ where: { id: holdId } });
  if (!h || h.retailerOrgId !== u.orgId) return { ok: false, message: "Not your reservation" };
  try {
    const { order } = await convertHoldToOrder(holdId, { actorId: u.id });
    await audit("order.create", { actorId: u.id, targetType: "Order", targetId: order.id });
    revalidatePath("/retailer/orders");
    return { ok: true, message: `Order ${order.publicId} placed. Logistics terms will be confirmed before payment.` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Could not place the order" };
  }
}

export type KeyState = { key?: string; error?: string };
export async function createApiKey(_: KeyState, fd: FormData): Promise<KeyState> {
  const u = await requireRetailer();
  if (u.orgStatus !== "APPROVED") return { error: "API keys are available after your account is approved." };
  const p = z.object({ name: z.string().trim().min(2).max(60), sandbox: z.string().optional(), scopes: z.array(z.string()).optional() }).safeParse({ name: fd.get("name"), sandbox: fd.get("sandbox"), scopes: fd.getAll("scopes") });
  if (!p.success) return { error: "Give the key a name" };
  const scopes = (p.data.scopes ?? []).filter((s) => (SCOPES as readonly string[]).includes(s));
  if (!scopes.length) return { error: "Select at least one scope" };
  const sandbox = p.data.sandbox === "1";
  const count = await db.apiCredential.count({ where: { orgId: u.orgId!, revokedAt: null, NOT: { scopes: "feed:csv" } } });
  if (count >= 10) return { error: "Revoke an unused key first (limit 10 active keys)." };
  const key = `${sandbox ? "gsn_test_" : "gsn_live_"}${randomBytes(24).toString("base64url")}`;
  await db.apiCredential.create({ data: { orgId: u.orgId!, name: p.data.name, keyPrefix: key.slice(0, 14), keyHash: sha256(key), scopes: scopes.join(","), sandbox, createdBy: u.id } });
  await audit("apikey.create", { actorId: u.id, targetType: "ApiCredential", meta: { name: p.data.name, sandbox, scopes } });
  revalidatePath("/retailer/developers");
  return { key };
}

export async function revokeApiKey(id: string) {
  const u = await requireRetailer();
  const k = await db.apiCredential.findUnique({ where: { id } });
  if (!k || k.orgId !== u.orgId || k.scopes === "feed:csv") throw new Error("Not your key");
  await db.apiCredential.update({ where: { id }, data: { revokedAt: new Date() } });
  await audit("apikey.revoke", { actorId: u.id, targetType: "ApiCredential", targetId: id });
  revalidatePath("/retailer/developers");
}

export type HookState = { secret?: string; error?: string };
export async function createWebhook(_: HookState, fd: FormData): Promise<HookState> {
  const u = await requireRetailer();
  const p = z.object({ url: z.string().url().startsWith("https://", "Webhook URL must use https"), events: z.array(z.string()).min(1) }).safeParse({ url: fd.get("url"), events: fd.getAll("events") });
  if (!p.success) return { error: p.error.issues[0].message };
  try {
    await assertPublicWebhookUrl(p.data.url);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Webhook URL is not allowed" };
  }
  if ((await db.webhookEndpoint.count({ where: { orgId: u.orgId! } })) >= 10) return { error: "Limit of 10 webhook endpoints reached; remove one first" };
  const secret = `whsec_${randomBytes(24).toString("base64url")}`;
  await db.webhookEndpoint.create({ data: { orgId: u.orgId!, url: p.data.url, events: p.data.events.join(","), secret: encryptSecret(secret) } });
  await audit("webhook.create", { actorId: u.id, targetType: "WebhookEndpoint", meta: { url: p.data.url } });
  revalidatePath("/retailer/developers");
  return { secret };
}

export async function deleteWebhook(id: string) {
  const u = await requireRetailer();
  const w = await db.webhookEndpoint.findUnique({ where: { id } });
  if (!w || w.orgId !== u.orgId) throw new Error("Not yours");
  await db.webhookEndpoint.delete({ where: { id } });
  await audit("webhook.delete", { actorId: u.id, targetType: "WebhookEndpoint", targetId: id });
  revalidatePath("/retailer/developers");
}
