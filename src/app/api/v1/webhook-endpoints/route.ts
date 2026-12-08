import { type NextRequest } from "next/server";
import { randomBytes } from "crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { encryptSecret } from "@/lib/secrets";
import { assertPublicWebhookUrl, UnsafeUrlError } from "@/lib/net-guard";
import { authenticate, apiError, ok, ApiError, WEBHOOK_EVENTS } from "@/lib/api-auth";
export const dynamic = "force-dynamic";
const schema = z.object({ url: z.string().url().startsWith("https://"), events: z.array(z.enum(WEBHOOK_EVENTS)).min(1) });

export async function POST(req: NextRequest) {
  let requestId = "";
  try {
    const ctx = await authenticate(req, "webhooks:write");
    requestId = ctx.requestId;
    const body = schema.safeParse(await req.json().catch(() => null));
    if (!body.success) throw new ApiError(422, "validation_error", "Invalid body", body.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })));
    try {
      await assertPublicWebhookUrl(body.data.url);
    } catch (e) {
      if (e instanceof UnsafeUrlError) throw new ApiError(422, "validation_error", "Invalid body", [{ field: "url", message: e.message }]);
      throw e;
    }
    if ((await db.webhookEndpoint.count({ where: { orgId: ctx.orgId } })) >= 10) throw new ApiError(422, "validation_error", "Limit of 10 webhook endpoints reached; delete one first");
    const secret = `whsec_${randomBytes(24).toString("base64url")}`;
    const w = await db.webhookEndpoint.create({ data: { orgId: ctx.orgId, url: body.data.url, events: body.data.events.join(","), secret: encryptSecret(secret) } });
    return ok({ id: w.id, url: w.url, events: body.data.events, secret, created_at: w.createdAt.toISOString() }, requestId, 201);
  } catch (e) {
    return apiError(e, requestId || "unknown");
  }
}
export async function GET(req: NextRequest) {
  let requestId = "";
  try {
    const ctx = await authenticate(req, "webhooks:write");
    requestId = ctx.requestId;
    const hooks = await db.webhookEndpoint.findMany({ where: { orgId: ctx.orgId } });
    return ok({ items: hooks.map((w) => ({ id: w.id, url: w.url, events: w.events.split(","), active: w.active, created_at: w.createdAt.toISOString() })) }, requestId);
  } catch (e) {
    return apiError(e, requestId || "unknown");
  }
}
