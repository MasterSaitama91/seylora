"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import type { MailFolder } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin, audit } from "@/lib/auth";
import { sendFromInbox, setSignature, type OutFile } from "@/lib/mailbox";

export type InboxFormState = { ok?: boolean; error?: string; message?: string; threadId?: string; sentAt?: number };

async function filesFrom(fd: FormData): Promise<OutFile[]> {
  const out: OutFile[] = [];
  for (const v of fd.getAll("files")) {
    if (typeof v === "string" || !v.size) continue;
    out.push({ name: v.name || "attachment", type: v.type || "application/octet-stream", data: Buffer.from(await v.arrayBuffer()) });
    if (out.length >= 8) break;
  }
  return out;
}

const field = (fd: FormData, k: string) => String(fd.get(k) ?? "");

export async function replyAction(_: InboxFormState, fd: FormData): Promise<InboxFormState> {
  const u = await requireAdmin();
  const threadId = field(fd, "threadId");
  const r = await sendFromInbox({ threadId, to: field(fd, "to"), cc: field(fd, "cc"), text: field(fd, "text"), files: await filesFrom(fd), userId: u.id });
  if (!r.ok) return { error: r.error };
  revalidatePath("/admin/inbox", "layout");
  return { ok: true, threadId: r.threadId, sentAt: Date.now() };
}

export async function composeAction(_: InboxFormState, fd: FormData): Promise<InboxFormState> {
  const u = await requireAdmin();
  const subject = field(fd, "subject").trim().slice(0, 300);
  if (!subject) return { error: "Add a subject." };
  const r = await sendFromInbox({ threadId: null, to: field(fd, "to"), cc: field(fd, "cc"), subject, text: field(fd, "text"), files: await filesFrom(fd), userId: u.id });
  if (!r.ok) return { error: r.error };
  revalidatePath("/admin/inbox", "layout");
  return { ok: true, threadId: r.threadId, sentAt: Date.now() };
}

const MOVES: Record<string, MailFolder> = { archive: "ARCHIVED", inbox: "INBOX", spam: "SPAM", trash: "TRASH" };

export async function threadAction(fd: FormData) {
  const u = await requireAdmin();
  const id = field(fd, "id");
  const action = field(fd, "action");
  const back = field(fd, "folder") || "inbox";
  const t = await db.mailThread.findUnique({ where: { id }, select: { id: true, folder: true } });
  if (!t) redirect("/admin/inbox");
  if (action === "delete") {
    if (t.folder === "TRASH" || t.folder === "SPAM") {
      await db.mailThread.delete({ where: { id } });
      await audit("inbox.delete", { actorId: u.id, targetType: "MailThread", targetId: id });
    }
    revalidatePath("/admin/inbox", "layout");
    redirect("/admin/inbox?folder=" + t.folder.toLowerCase());
  }
  if (MOVES[action]) await db.mailThread.update({ where: { id }, data: { folder: MOVES[action] } });
  else if (action === "unread") await db.mailThread.update({ where: { id }, data: { unread: 1 } });
  else if (action === "star" || action === "unstar") await db.mailThread.update({ where: { id }, data: { starred: action === "star" } });
  else redirect("/admin/inbox/" + id);
  await audit("inbox." + action, { actorId: u.id, targetType: "MailThread", targetId: id });
  revalidatePath("/admin/inbox", "layout");
  if (action === "archive" || action === "spam" || action === "trash" || action === "unread") redirect("/admin/inbox?folder=" + encodeURIComponent(back));
  redirect("/admin/inbox/" + id);
}

export async function saveSignatureAction(_: InboxFormState, fd: FormData): Promise<InboxFormState> {
  const u = await requireAdmin();
  await setSignature(field(fd, "signature"));
  await audit("inbox.signature", { actorId: u.id, targetType: "PlatformSetting", targetId: "mail_signature" });
  revalidatePath("/admin/inbox", "layout");
  return { ok: true, message: "Signature saved." };
}
