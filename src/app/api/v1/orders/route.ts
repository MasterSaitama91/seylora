import { type NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { authenticate, apiError, ok, ApiError } from "@/lib/api-auth";
import { convertHoldToOrder } from "@/lib/inventory";
import { serializeOrder } from "@/lib/serialize-orders";

export const dynamic = "force-dynamic";
const schema = z.object({ reservation_id: z.string().min(3), idempotency_key: z.string().max(120).optional(), shipping: z.record(z.string(), z.unknown()).optional() });

export async function POST(req: NextRequest) {
  let requestId = "";
  try {
    const ctx = await authenticate(req, "orders:write");
    requestId = ctx.requestId;
    const body = schema.safeParse(await req.json().catch(() => null));
    if (!body.success) throw new ApiError(422, "validation_error", "Invalid body", body.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })));
    const h = await db.availabilityHold.findFirst({ where: { publicId: body.data.reservation_id, retailerOrgId: ctx.orgId, sandbox: ctx.sandbox } });
    if (!h) throw new ApiError(404, "not_found", "Reservation not found");
    if (h.status !== "CONFIRMED") throw new ApiError(409, "invalid_state", h.status === "CONVERTED" ? "Reservation already ordered" : "Only supplier-confirmed reservations can be ordered");
    const { order, replayed } = await convertHoldToOrder(h.id, { idempotencyKey: body.data.idempotency_key ? `${ctx.orgId}:${body.data.idempotency_key}` : null, shipping: body.data.shipping, actorId: `key_${ctx.keyId}` });
    return ok(await serializeOrder(order.id), requestId, replayed ? 200 : 201);
  } catch (e) {
    return apiError(e, requestId || "unknown");
  }
}

export async function GET(req: NextRequest) {
  let requestId = "";
  try {
    const ctx = await authenticate(req, "orders:write");
    requestId = ctx.requestId;
    const orders = await db.order.findMany({ where: { retailerOrgId: ctx.orgId, sandbox: ctx.sandbox }, orderBy: { createdAt: "desc" }, take: 100 });
    return ok({ items: await Promise.all(orders.map((o) => serializeOrder(o.id))) }, requestId);
  } catch (e) {
    return apiError(e, requestId || "unknown");
  }
}
