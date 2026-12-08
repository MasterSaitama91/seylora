import { type NextRequest } from "next/server";
import { db } from "@/lib/db";
import { authenticate, apiError, ok, ApiError } from "@/lib/api-auth";
import { serializeGemstone } from "@/lib/serialize";
import { getSettings } from "@/lib/settings";
import { scoped } from "@/lib/sandbox";
import { gemInclude } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  let requestId = "";
  try {
    const ctx = await authenticate(req, "catalog:read");
    requestId = ctx.requestId;
    const g = await db.gemstone.findFirst({ where: scoped({ publicId: params.id, listingState: "APPROVED" }, ctx.sandbox), include: gemInclude });
    if (!g) throw new ApiError(404, "not_found", "Gemstone not found");
    return ok(await serializeGemstone(g, { retailerOrgId: ctx.orgId, settings: await getSettings(), includePrice: true }), requestId);
  } catch (e) {
    return apiError(e, requestId || "unknown");
  }
}
