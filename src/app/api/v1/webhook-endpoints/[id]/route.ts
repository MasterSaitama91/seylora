import { type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { authenticate, apiError, ok, ApiError } from "@/lib/api-auth";
import { audit } from "@/lib/auth";
export const dynamic = "force-dynamic";

/** Delete one of your webhook endpoints. Pending deliveries to it are dropped. */
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  let requestId = "";
  try {
    const ctx = await authenticate(req, "webhooks:write");
    requestId = ctx.requestId;
    const w = await db.webhookEndpoint.findFirst({ where: { id: params.id, orgId: ctx.orgId } });
    if (!w) throw new ApiError(404, "not_found", "Webhook endpoint not found");
    await db.webhookEndpoint.delete({ where: { id: w.id } });
    // actorId must be a user id; API calls record the key in meta instead.
    await audit("webhook.delete", { actorId: null, targetType: "WebhookEndpoint", targetId: w.id, meta: { url: w.url, apiKeyId: ctx.keyId, orgId: ctx.orgId } }).catch(() => undefined);
    return ok({ id: w.id, deleted: true }, requestId);
  } catch (e) {
    return apiError(e, requestId || "unknown");
  }
}
