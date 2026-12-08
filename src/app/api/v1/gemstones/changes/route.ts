import { type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { authenticate, apiError, ok, ApiError } from "@/lib/api-auth";
import { serializeGemstone } from "@/lib/serialize";
import { getSettings } from "@/lib/settings";
import { scoped } from "@/lib/sandbox";
import { gemInclude } from "@/lib/catalog";

export const dynamic = "force-dynamic";

/** Changes since an opaque cursor (the last change_seq you processed). Includes stones that left the catalog so clients can delist them. */
export async function GET(req: NextRequest) {
  let requestId = "";
  try {
    const ctx = await authenticate(req, "catalog:read");
    requestId = ctx.requestId;
    const q = req.nextUrl.searchParams;
    const cursorRaw = q.get("cursor") ?? "0";
    if (!/^\d+$/.test(cursorRaw)) throw new ApiError(422, "validation_error", "cursor must be the change_seq string from a previous response");
    const since = BigInt(cursorRaw);
    const limit = Math.min(Math.max(Number(q.get("limit") ?? 100), 1), 500);
    const rows = await db.gemstone.findMany({ where: scoped({ changeSeq: { gt: since }, OR: [{ listingState: "APPROVED" }, { events: { some: { type: "LISTING_STATE", toState: { in: ["WITHDRAWN", "REJECTED"] } } } }] }, ctx.sandbox), include: gemInclude, orderBy: { changeSeq: "asc" }, take: limit });
    const settings = await getSettings();
    const items = await Promise.all(rows.map(async (g) => g.listingState === "APPROVED" ? { change: "upsert", gemstone: await serializeGemstone(g, { retailerOrgId: ctx.orgId, settings, includePrice: true }) } : { change: "delisted", gemstone: { id: g.publicId, change_seq: g.changeSeq.toString(), platform_updated_at: g.platformUpdatedAt.toISOString() } }));
    const next = rows.length ? rows[rows.length - 1].changeSeq.toString() : cursorRaw;
    return ok({ items, next_cursor: next, has_more: rows.length === limit }, requestId);
  } catch (e) {
    return apiError(e, requestId || "unknown");
  }
}
