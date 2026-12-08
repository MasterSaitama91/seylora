import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { InboxView } from "@/components/app/InboxView";

export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: { params: { id: string }; searchParams: { folder?: string; q?: string; sent?: string; err?: string } }) {
  await requireAdmin();
  const t = await db.mailThread.findUnique({ where: { id: params.id }, select: { id: true, unread: true, folder: true } });
  if (!t) notFound();
  if (t.unread > 0) await db.mailThread.update({ where: { id: t.id }, data: { unread: 0 } });
  return (
    <InboxView
      folder={searchParams.folder ?? t.folder.toLowerCase()}
      q={(searchParams.q ?? "").trim().slice(0, 100)}
      threadId={t.id}
      sent={searchParams.sent === "1"}
      err={searchParams.err ? String(searchParams.err).slice(0, 300) : undefined}
    />
  );
}
