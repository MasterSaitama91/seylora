import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import { cache } from "react";
import { db } from "./db";
import type { UserRole } from "@prisma/client";

export const SESSION_COOKIE = "gsn_session";
const SESSION_TTL_DAYS = 14;

export const hashPassword = (pw: string) => bcrypt.hash(pw, 12);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compare(pw, hash);
export const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86400_000);
  const h = headers();
  await db.session.create({
    data: {
      userId,
      tokenHash: sha256(token),
      expiresAt,
      ip: h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
      userAgent: h.get("user-agent")?.slice(0, 500) ?? null,
    },
  });
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
  await db.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });
}

export async function destroySession() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: sha256(token) } });
  cookies().set(SESSION_COOKIE, "", { path: "/", expires: new Date(0) });
}

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  orgId: string | null;
  orgType: "PLATFORM" | "SUPPLIER" | "RETAILER" | null;
  orgStatus: string | null;
  orgName: string | null;
  membershipRole: string | null;
};

export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const s = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: { include: { memberships: { include: { org: true }, take: 1 } } } },
  });
  if (!s || s.expiresAt < new Date() || s.user.status !== "ACTIVE") return null;
  const m = s.user.memberships[0];
  return {
    id: s.user.id,
    email: s.user.email,
    name: s.user.name,
    role: s.user.role,
    orgId: m?.orgId ?? null,
    orgType: m?.org.type ?? null,
    orgStatus: m?.org.status ?? null,
    orgName: m?.org.name ?? null,
    membershipRole: m?.role ?? null,
  };
});

export async function requireUser(roles?: UserRole[]) {
  const u = await getSessionUser();
  if (!u) redirect("/login");
  if (roles && !roles.includes(u.role)) redirect("/login?denied=1");
  return u;
}

export const requireAdmin = () => requireUser(["SUPERADMIN", "OPS"]);
export const requireSuperAdmin = () => requireUser(["SUPERADMIN"]);
export const requireSupplier = () => requireUser(["SUPPLIER", "SUPERADMIN"]);
export const requireRetailer = () => requireUser(["RETAILER", "SUPERADMIN"]);

export function homeFor(u: SessionUser) {
  if (u.role === "SUPERADMIN" || u.role === "OPS") return "/admin";
  if (u.role === "SUPPLIER") return "/supplier";
  return "/retailer";
}

export async function audit(action: string, opts: { actorId?: string | null; targetType?: string; targetId?: string; meta?: unknown } = {}) {
  try {
    const ip = headers().get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
    await db.auditEvent.create({
      data: { action, actorId: opts.actorId ?? null, targetType: opts.targetType, targetId: opts.targetId, meta: (opts.meta as object) ?? undefined, ip },
    });
  } catch {
    /* headers() unavailable outside request scope (worker) */
    await db.auditEvent.create({ data: { action, actorId: opts.actorId ?? null, targetType: opts.targetType, targetId: opts.targetId, meta: (opts.meta as object) ?? undefined } });
  }
}
