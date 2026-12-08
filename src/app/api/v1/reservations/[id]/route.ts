import { type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { authenticate, apiError, ok, ApiError } from "@/lib/api-auth";
import { serializeHold } from "@/lib/serialize-orders";
import { releaseHold } from "@/lib/inventory";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  let requestId = "";
  try {
    const ctx = await authenticate(req, "reservations:write");
    requestId = ctx.requestId;
    const h = await db.availabilityHold.findFirst({ where: { publicId: params.id, retailerOrgId: ctx.orgId, sandbox: ctx.sandbox } });
    if (!h) throw new ApiError(404, "not_found", "Reservation not found");
    return ok(await serializeHold(h.id), requestId);
  } catch (e) {
    return apiError(e, requestId || "unknown");
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  let requestId = "";
  try {
    const ctx = await authenticate(req, "reservations:write");
    requestId = ctx.requestId;
    const h = await db.availabilityHold.findFirst({ where: { publicId: params.id, retailerOrgId: ctx.orgId, sandbox: ctx.sandbox } });
    if (!h) throw new ApiError(404, "not_found", "Reservation not found");
    if (!["PENDING_SUPPLIER_CONFIRMATION", "CONFIRMED"].includes(h.status)) throw new ApiError(409, "invalid_state", `Reservation is ${h.status.toLowerCase()}`);
    await releaseHold(h.id, "CANCELLED", `key_${ctx.keyId}`);
    return ok(await serializeHold(h.id), requestId);
  } catch (e) {
    return apiError(e, requestId || "unknown");
  }
}
