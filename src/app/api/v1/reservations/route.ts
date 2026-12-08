import { type NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { authenticate, apiError, ok, ApiError } from "@/lib/api-auth";
import { createHold, ReservationError } from "@/lib/inventory";
import { serializeHold } from "@/lib/serialize-orders";
import { scoped } from "@/lib/sandbox";

export const dynamic = "force-dynamic";
const schema = z.object({ gemstone_id: z.string().min(3), idempotency_key: z.string().max(120).optional(), notes: z.string().max(500).optional() });
const codeMap: Record<string, [number, string]> = { NOT_AVAILABLE: [409, "not_available"], FEED_STALE: [409, "feed_stale"], NOT_FOUND: [404, "not_found"], FORBIDDEN: [403, "forbidden"], NO_PRICE: [409, "not_available"] };

export async function POST(req: NextRequest) {
  let requestId = "";
  try {
    const ctx = await authenticate(req, "reservations:write");
    requestId = ctx.requestId;
    const body = schema.safeParse(await req.json().catch(() => null));
    if (!body.success) throw new ApiError(422, "validation_error", "Invalid body", body.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })));
    const gem = await db.gemstone.findFirst({ where: scoped({ publicId: body.data.gemstone_id, listingState: "APPROVED" }, ctx.sandbox) });
    if (!gem) throw new ApiError(404, "not_found", "Gemstone not found");
    try {
      const { hold, replayed } = await createHold({ gemstoneId: gem.id, retailerOrgId: ctx.orgId, idempotencyKey: body.data.idempotency_key ? `${ctx.orgId}:${body.data.idempotency_key}` : null, actorId: `key_${ctx.keyId}`, notes: body.data.notes, sandbox: ctx.sandbox });
      return ok(await serializeHold(hold.id), requestId, replayed ? 200 : 201);
    } catch (e) {
      if (e instanceof ReservationError) { const [status, code] = codeMap[e.code]; throw new ApiError(status, code, e.message); }
      throw e;
    }
  } catch (e) {
    return apiError(e, requestId || "unknown");
  }
}

export async function GET(req: NextRequest) {
  let requestId = "";
  try {
    const ctx = await authenticate(req, "reservations:write");
    requestId = ctx.requestId;
    const holds = await db.availabilityHold.findMany({ where: { retailerOrgId: ctx.orgId, sandbox: ctx.sandbox }, orderBy: { createdAt: "desc" }, take: 100 });
    return ok({ items: await Promise.all(holds.map((h) => serializeHold(h.id))) }, requestId);
  } catch (e) {
    return apiError(e, requestId || "unknown");
  }
}
