import { randomBytes } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { db } from "./db";
import { sha256 } from "./auth";

import { SCOPES, WEBHOOK_EVENTS, type Scope } from "./scopes";
export { SCOPES, WEBHOOK_EVENTS, type Scope };

export function generateApiKey(sandbox: boolean) {
  const secret = `${sandbox ? "gsn_test_" : "gsn_live_"}${randomBytes(24).toString("base64url")}`;
  return { secret, prefix: secret.slice(0, 14), hash: sha256(secret) };
}

export type ApiContext = { orgId: string; orgName: string; keyId: string; scopes: Scope[]; sandbox: boolean; requestId: string };

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: unknown) {
    super(message);
  }
}

export function apiError(e: unknown, requestIdIn: string) {
  // Errors raised before authentication finished still get a real id to quote to support.
  const requestId = !requestIdIn || requestIdIn === "unknown" ? randomBytes(8).toString("hex") : requestIdIn;
  if (e instanceof ApiError) return NextResponse.json({ error: { code: e.code, message: e.message, details: e.details ?? null, request_id: requestId } }, { status: e.status, headers: { "x-request-id": requestId } });
  console.error(`[api ${requestId}]`, e);
  return NextResponse.json({ error: { code: "internal_error", message: "Unexpected error", request_id: requestId } }, { status: 500, headers: { "x-request-id": requestId } });
}

export function ok(body: unknown, requestId: string, status = 200) {
  return NextResponse.json(body, { status, headers: { "x-request-id": requestId, "cache-control": "no-store" } });
}

// Simple per-key sliding window limiter (per process). Documented limit: 120 req/min.
const buckets = new Map<string, number[]>();
const LIMIT = 120;
function rateLimit(keyId: string) {
  const now = Date.now();
  const arr = (buckets.get(keyId) ?? []).filter((t) => now - t < 60_000);
  if (arr.length >= LIMIT) return false;
  arr.push(now);
  buckets.set(keyId, arr);
  return true;
}

export async function authenticate(req: NextRequest, required: Scope): Promise<ApiContext> {
  const requestId = randomBytes(8).toString("hex");
  const auth = req.headers.get("authorization") ?? "";
  const m = /^Bearer\s+(.+)$/i.exec(auth);
  if (!m) throw new ApiError(401, "unauthorized", "Missing Authorization: Bearer <api key> header");
  const secret = m[1].trim();
  const key = await db.apiCredential.findUnique({ where: { keyHash: sha256(secret) }, include: { org: true } });
  if (!key || key.revokedAt) throw new ApiError(401, "unauthorized", "Invalid or revoked API key");
  if (key.org.status !== "APPROVED" || key.org.type !== "RETAILER") throw new ApiError(403, "forbidden", "Organization is not an approved retailer");
  const scopes = key.scopes.split(",").map((s) => s.trim()) as Scope[];
  if (!scopes.includes(required)) throw new ApiError(403, "insufficient_scope", `This key lacks the ${required} scope`);
  if (!rateLimit(key.id)) throw new ApiError(429, "rate_limited", "Rate limit exceeded (120 requests/minute)");
  db.apiCredential.update({ where: { id: key.id }, data: { lastUsedAt: new Date() } }).catch(() => {});
  return { orgId: key.orgId, orgName: key.org.name, keyId: key.id, scopes, sandbox: key.sandbox, requestId };
}
