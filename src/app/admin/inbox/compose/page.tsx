import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getMailSettings } from "@/lib/email";
import { inboxAddress } from "@/lib/mailbox";
import { brand } from "@/config/brand";
import { ComposeForm } from "@/components/app/InboxClient";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: { to?: string; subject?: string } }) {
  await requireAdmin();
  const s = await getMailSettings();
  const from = brand.name + " <" + inboxAddress(s) + ">";
  return (
    <section className="panel p-6 lg:p-8 max-w-[860px]">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="eyebrow">Inbox</p>
          <h2 className="mt-3 font-display text-[30px] leading-tight text-white">New email</h2>
        </div>
        <Link href="/admin/inbox" className="btn-quiet btn-sm">Back to inbox</Link>
      </div>
      <div className="mt-7">
        {s.token ? (
          <ComposeForm from={from} to={String(searchParams.to ?? "").slice(0, 300)} subject={String(searchParams.subject ?? "").slice(0, 300)} />
        ) : (
          <p className="text-[14px] text-warn">Postmark is not connected yet. Add the server token in Settings to send email.</p>
        )}
      </div>
    </section>
  );
}
