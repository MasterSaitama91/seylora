// Set-password links for accounts a SuperAdmin creates.
// They reuse the password-reset token store ("pwreset:<sha256>" in PlatformSetting), so the existing
// /reset-password page and resetPassword action handle them. Invite links last 72 hours instead of 60 minutes.
// Not a "use server" file on purpose: nothing here may be callable from the browser.
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { sha256 } from "@/lib/auth";
import { sendMail, renderEmail, siteUrl, getMailSettings } from "@/lib/email";
import { brand } from "../config/brand";

export const INVITE_TTL_HOURS = 72;
const keyFor = (token: string) => "pwreset:" + sha256(token);

export async function resetTokenInfo(token: string): Promise<{ valid: boolean; invite: boolean }> {
  if (!token || token.length < 20) return { valid: false, invite: false };
  const row = await db.platformSetting.findUnique({ where: { key: keyFor(token) } });
  const v = row?.value as { exp?: number; invite?: boolean } | undefined;
  return { valid: !!v?.exp && v.exp > Date.now(), invite: !!v?.invite };
}

/** Removes any live set-password or reset links for this user, then issues a fresh invite link. */
async function issueInviteLink(userId: string) {
  const rows = await db.platformSetting.findMany({ where: { key: { startsWith: "pwreset:" } } });
  const now = Date.now();
  for (const r of rows) {
    const v = r.value as { userId?: string; exp?: number };
    if (v?.userId === userId || !v?.exp || v.exp < now) await db.platformSetting.delete({ where: { key: r.key } }).catch(() => null);
  }
  const token = randomBytes(32).toString("base64url");
  await db.platformSetting.create({ data: { key: keyFor(token), value: { userId, exp: now + INVITE_TTL_HOURS * 3_600_000, at: now, invite: true } } });
  return siteUrl("/reset-password?token=" + token);
}

export type InviteResult = { sent: boolean; reason?: string };

export async function sendAccountInvite(userId: string): Promise<InviteResult> {
  const user = await db.user.findUnique({ where: { id: userId }, include: { memberships: { include: { org: true }, take: 1 } } });
  if (!user) return { sent: false, reason: "User not found." };
  const mail = await getMailSettings();
  if (!mail.token) return { sent: false, reason: "No email sent: add the Postmark token in Settings, then use Resend invite." };
  const link = await issueInviteLink(user.id);
  const org = user.memberships[0]?.org;
  const hi = "Hi " + (user.name || "there") + ", ";
  const what =
    user.role === "SUPPLIER" ? "a supplier account for " + (org?.name ?? "your business") + " has been created on " + brand.name + "."
    : user.role === "RETAILER" ? "a trade account for " + (org?.name ?? "your business") + " has been created on " + brand.name + ". It is already approved, so trade prices and the API are open to you."
    : "an operations team account has been created for you on " + brand.name + ".";
  const rows: [string, string][] =
    user.role === "SUPPLIER" ? [["Step 1", "Set your password with the button below"], ["Step 2", "Connect your inventory sheet in Supplier, Feed"], ["Step 3", "Add five photos and one video per stone"]]
    : user.role === "RETAILER" ? [["Step 1", "Set your password with the button below"], ["Step 2", "Browse reviewed stones with your trade prices"], ["Step 3", "Create scoped API keys under Developers"]]
    : [["Step 1", "Set your password with the button below"], ["Step 2", "Sign in to the administration area"]];
  const m = renderEmail({
    title: "Your " + brand.name + " account is ready",
    intro: hi + what,
    blocks: [{ rows: [["Sign-in email", user.email], ...rows] }, { p: "The link works once and expires in " + INVITE_TTL_HOURS + " hours. If it expires, use Forgot password on the sign-in page or reply to this email." }],
    cta: { label: "Set your password", url: link },
  });
  const res = await sendMail({ to: user.email, subject: "Your " + brand.name + " account is ready: set your password", html: m.html, text: m.text, tag: "account-invite" });
  if (!res.ok) return { sent: false, reason: "The account was created but the email failed: " + (res.error ?? "unknown error") + ". Use Resend invite." };
  return { sent: true };
}
