"use server";
import { randomBytes } from "crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, sha256, audit } from "@/lib/auth";
import { sendMail, renderEmail, siteUrl } from "@/lib/email";

// Reset tokens live in PlatformSetting ("pwreset:<sha256>") so no schema migration is needed.
// Only the hash is stored; the raw token exists only in the emailed link. Tokens expire after 60 minutes.
const TTL_MIN = 60;
const keyFor = (token: string) => "pwreset:" + sha256(token);

export type ResetState = { ok?: boolean; error?: string; message?: string };

export async function requestPasswordReset(_: ResetState, fd: FormData): Promise<ResetState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { error: "Enter the email address you sign in with." };
  const generic = { ok: true, message: "If an account exists for " + email + ", a reset link is on its way. It works for " + TTL_MIN + " minutes." };
  const user = await db.user.findUnique({ where: { email } });
  if (!user || user.status !== "ACTIVE") return generic;

  // Light rate limit: one live link per account at a time, at most one email per 2 minutes.
  const live = await db.platformSetting.findMany({ where: { key: { startsWith: "pwreset:" } } });
  const now = Date.now();
  for (const r of live) {
    const v = r.value as { userId?: string; exp?: number; at?: number };
    if (!v?.exp || v.exp < now) await db.platformSetting.delete({ where: { key: r.key } }).catch(() => null);
    else if (v.userId === user.id) {
      if (v.at && now - v.at < 120_000) return generic;
      await db.platformSetting.delete({ where: { key: r.key } }).catch(() => null);
    }
  }

  const token = randomBytes(32).toString("base64url");
  await db.platformSetting.create({ data: { key: keyFor(token), value: { userId: user.id, exp: now + TTL_MIN * 60_000, at: now } } });
  const link = siteUrl("/reset-password?token=" + token);
  const m = renderEmail({
    title: "Reset your password",
    intro: "Hi " + (user.name || "there") + ", we received a request to reset the password for your account. The link below works once, for " + TTL_MIN + " minutes.",
    blocks: [{ p: "If you did not ask for this, you can ignore this email; your password stays the same." }],
    cta: { label: "Choose a new password", url: link },
  });
  await sendMail({ to: user.email, subject: "Reset your password", html: m.html, text: m.text, tag: "password-reset" });
  await audit("auth.reset_requested", { actorId: user.id, targetType: "User", targetId: user.id });
  return generic;
}

export async function checkResetToken(token: string): Promise<boolean> {
  if (!token || token.length < 20) return false;
  const row = await db.platformSetting.findUnique({ where: { key: keyFor(token) } });
  const v = row?.value as { exp?: number } | undefined;
  return !!v?.exp && v.exp > Date.now();
}

const pwSchema = z.object({ token: z.string().min(20), password: z.string().min(10, "Use at least 10 characters").max(200), confirm: z.string() });

export async function resetPassword(_: ResetState, fd: FormData): Promise<ResetState> {
  const p = pwSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  if (p.data.password !== p.data.confirm) return { error: "The two passwords do not match." };
  const key = keyFor(p.data.token);
  const row = await db.platformSetting.findUnique({ where: { key } });
  const v = row?.value as { userId?: string; exp?: number } | undefined;
  if (!v?.userId || !v.exp || v.exp < Date.now()) return { error: "This link has expired or was already used. Request a new one." };
  await db.platformSetting.delete({ where: { key } });
  await db.user.update({ where: { id: v.userId }, data: { passwordHash: await hashPassword(p.data.password) } });
  await db.session.deleteMany({ where: { userId: v.userId } });
  await audit("auth.password_reset", { actorId: v.userId, targetType: "User", targetId: v.userId });
  const user = await db.user.findUnique({ where: { id: v.userId } });
  if (user) {
    const m = renderEmail({ title: "Your password was changed", intro: "The password for your account was just changed and all other sessions were signed out.", blocks: [{ note: "If this was not you, reply to this email straight away." }], cta: { label: "Sign in", url: siteUrl("/login") } });
    await sendMail({ to: user.email, subject: "Your password was changed", html: m.html, text: m.text, tag: "password-changed" });
  }
  return { ok: true };
}
