import { type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { authenticate, apiError, ok, ApiError } from "@/lib/api-auth";
import { serializeGemstone } from "@/lib/serialize";
import { getSettings } from "@/lib/settings";
import { scoped } from "@/lib/sandbox";
import { gemInclude, whereFromFilters } from "@/lib/catalog";
import { priceForRetailer } from "@/lib/pricing";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  let requestId = "";
  try {
    const ctx = await authenticate(req, "catalog:read");
    requestId = ctx.requestId;
    const q = req.nextUrl.searchParams;
    const num = (k: string) => (q.get(k) ? Number(q.get(k)) : undefined);
    if (["carat_min", "carat_max", "price_min", "price_max", "limit"].some((k) => q.get(k) && Number.isNaN(Number(q.get(k))))) throw new ApiError(422, "validation_error", "Numeric filters must be numbers");
    const limit = Math.min(Math.max(num("limit") ?? 50, 1), 100);
    const cursor = q.get("cursor");
    const where = whereFromFilters({ type: q.get("type") ?? undefined, origin: q.get("origin") ?? undefined, treatment: q.get("treatment") ?? undefined, shape: q.get("shape") ?? undefined, certified: q.get("certified") === "true", caratMin: num("carat_min"), caratMax: num("carat_max"), available: q.get("available") === "true", color: q.get("color") ?? undefined, video: q.get("has_video") === "true" });
    const rows = await db.gemstone.findMany({ where: scoped(where, ctx.sandbox), include: gemInclude, orderBy: { id: "asc" }, take: limit + 1, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}) });
    const settings = await getSettings();
    let items = await Promise.all(rows.slice(0, limit).map((g) => serializeGemstone(g, { retailerOrgId: ctx.orgId, settings, includePrice: true })));
    const pmin = num("price_min"), pmax = num("price_max");
    if (pmin !== undefined || pmax !== undefined) items = items.filter((i) => i.price && (pmin === undefined || i.price.amount >= pmin) && (pmax === undefined || i.price.amount <= pmax));
    void priceForRetailer;
    return ok({ items, next_cursor: rows.length > limit ? rows[limit - 1].id : null, limit }, requestId);
  } catch (e) {
    return apiError(e, requestId || "unknown");
  }
}
