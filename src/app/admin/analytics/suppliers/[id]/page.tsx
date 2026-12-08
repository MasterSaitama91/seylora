import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSuperAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseRange } from "@/lib/analytics";
import { RangeTabs } from "@/components/app/AnalyticsKit";
import { SupplierAnalyticsView } from "@/components/app/SupplierAnalyticsView";
import { Badge } from "@/components/app/StatusBadge";

export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: { params: { id: string }; searchParams: { range?: string } }) {
  await requireSuperAdmin();
  const org = await db.organization.findUnique({ where: { id: params.id }, select: { id: true, name: true, type: true, status: true, city: true, country: true } });
  if (!org || org.type !== "SUPPLIER") notFound();
  const range = parseRange(searchParams.range);
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href={"/admin/analytics?range=" + range.key} className="text-[12px] text-goldl hover:underline underline-offset-4">← Platform analytics</Link>
          <h2 className="mt-3 font-display text-[34px] leading-tight text-white flex items-center gap-3 flex-wrap">{org.name} <Badge v={org.status} /></h2>
          <p className="mt-1 text-[13px] text-slate">{[org.city, org.country].filter(Boolean).join(", ")} · showing the {range.label}, at supplier prices.</p>
        </div>
        <RangeTabs current={range.key} base={"/admin/analytics/suppliers/" + org.id} />
      </div>
      <SupplierAnalyticsView orgId={org.id} range={range} />
    </div>
  );
}
