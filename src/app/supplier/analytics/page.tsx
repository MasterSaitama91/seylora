import { requireSupplier } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseRange } from "@/lib/analytics";
import { RangeTabs } from "@/components/app/AnalyticsKit";
import { SupplierAnalyticsView } from "@/components/app/SupplierAnalyticsView";
import { Empty } from "@/components/app/AppShell";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: { range?: string } }) {
  const u = await requireSupplier();
  const range = parseRange(searchParams.range);
  const org = u.orgId ? await db.organization.findUnique({ where: { id: u.orgId }, select: { id: true, name: true, type: true } }) : null;
  if (!org || org.type !== "SUPPLIER") return <Empty title="No supplier account" body="Analytics are shown for supplier accounts. SuperAdmins can open any supplier from Admin, Analytics." />;
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Performance</p>
          <h2 className="mt-3 font-display text-[34px] leading-tight text-white">How your stones are doing</h2>
          <p className="mt-1 text-[13px] text-slate">Showing the {range.label}. Prices are your supplier prices; retailer prices are never shown here.</p>
        </div>
        <RangeTabs current={range.key} base="/supplier/analytics" />
      </div>
      <SupplierAnalyticsView orgId={org.id} range={range} />
    </div>
  );
}
