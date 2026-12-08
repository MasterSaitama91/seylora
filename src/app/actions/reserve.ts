"use server";
import { getSessionUser, audit } from "@/lib/auth";
import { db } from "@/lib/db";
import { createHold, ReservationError } from "@/lib/inventory";

export async function reserveAction(publicId: string): Promise<{ ok: boolean; message: string; holdId?: string }> {
  const u = await getSessionUser();
  if (!u || u.role !== "RETAILER" || u.orgStatus !== "APPROVED" || !u.orgId) return { ok: false, message: "Sign in with an approved retail account to reserve." };
  const gem = await db.gemstone.findUnique({ where: { publicId } });
  if (!gem) return { ok: false, message: "Listing not found." };
  try {
    const { hold } = await createHold({ gemstoneId: gem.id, retailerOrgId: u.orgId, actorId: u.id });
    await audit("hold.create", { actorId: u.id, targetType: "AvailabilityHold", targetId: hold.id });
    return { ok: true, message: `Reserved. Reference ${hold.publicId}. Waiting for supplier confirmation.`, holdId: hold.publicId };
  } catch (e) {
    if (e instanceof ReservationError) return { ok: false, message: e.message };
    return { ok: false, message: "Could not reserve right now. Please try again." };
  }
}
