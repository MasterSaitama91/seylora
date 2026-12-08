import { type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { authenticate, apiError, ok, ApiError } from "@/lib/api-auth";
import { feedStaleness, getSettings } from "@/lib/settings";
import { gemInclude } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  let requestId = "";
  try {
    const ctx = await authenticate(req, "catalog:read");
    requestId = ctx.requestId;
    const g = await db.gemstone.findFirst({ where: { publicId: params.id, listingState: "APPROVED" }, include: gemInclude });
    if (!g) throw new ApiError(404, "not_found", "Gemstone not found");
    const settings = await getSettings();
    const lastSync = g.supplier.feeds[0]?.lastSuccessAt ?? g.lastSyncedAt ?? null;
    const st = feedStaleness(lastSync, settings);
    const available = g.availabilityState === "AVAILABLE" && st.level !== "STALE" && st.level !== "NEVER";
    return ok({ id: g.publicId, availability: { status: g.availabilityState.toLowerCase(), available, quantity: g.quantity, feed_status: st.level.toLowerCase(), supplier_last_synced_at: lastSync?.toISOString() ?? null }, change_seq: g.changeSeq.toString(), checked_at: new Date().toISOString() }, requestId);
  } catch (e) {
    return apiError(e, requestId || "unknown");
  }
}
