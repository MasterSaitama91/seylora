"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { createSession, destroySession, verifyPassword, homeFor, getSessionUser, audit } from "@/lib/auth";

const attempts = new Map<string, { n: number; t: number }>();

export async function loginAction(_: { error?: string }, fd: FormData): Promise<{ error?: string }> {
  const p = z.object({ email: z.string().trim().email(), password: z.string().min(1) }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: "Enter your email and password." };
  const email = p.data.email.toLowerCase();
  const a = attempts.get(email);
  if (a && a.n >= 8 && Date.now() - a.t < 15 * 60_000) return { error: "Too many attempts. Try again in 15 minutes." };
  const user = await db.user.findUnique({ where: { email } });
  const ok = user && user.status === "ACTIVE" && (await verifyPassword(p.data.password, user.passwordHash));
  if (!ok) {
    attempts.set(email, { n: (a && Date.now() - a.t < 15 * 60_000 ? a.n : 0) + 1, t: Date.now() });
    return { error: "Email or password is incorrect." };
  }
  attempts.delete(email);
  await createSession(user.id);
  await audit("session.login", { actorId: user.id });
  const u = await getSessionUser();
  redirect(u ? homeFor(u) : "/");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
