import { type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { authenticate, apiError, ok, ApiError } from "@/lib/api-auth";
import { serializeOrder } from "@/lib/serialize-orders";
export const dynamic = "force-dynamic";
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  let requestId = "";
  try {
    const ctx = await authenticate(req, "orders:write");
    requestId = ctx.requestId;
    const o = await db.order.findFirst({ where: { publicId: params.id, retailerOrgId: ctx.orgId, sandbox: ctx.sandbox } });
    if (!o) throw new ApiError(404, "not_found", "Order not found");
    return ok(await serializeOrder(o.id), requestId);
  } catch (e) {
    return apiError(e, requestId || "unknown");
  }
}
