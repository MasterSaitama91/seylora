import { supplierAnalytics, type Range } from "@/lib/analytics";
import { fmt, fmtHours } from "@/lib/fmt";
import { ColumnChart, BarList, Funnel } from "@/components/app/Charts";
import { Kpi, Card } from "@/components/app/AnalyticsKit";
import { Badge } from "@/components/app/StatusBadge";

/** One supplier's performance. Used by suppliers for their own account and by SuperAdmin per supplier. */
export async function SupplierAnalyticsView({ orgId, range }: { orgId: string; range: Range }) {
  const a = await supplierAnalytics(orgId, range);
  const inv = a.inventory;
  return (
    <div className="grid gap-5">
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="Live listings" value={fmt(inv.live)} sub={fmt(inv.available) + " available now, " + fmt(inv.total) + " in total"} tone={inv.live ? "ok" : undefined} />
        <Kpi label="Available stock" value={fmt(inv.availableValue, "usd")} sub="At your supplier price" />
        <Kpi label="Listing views" value={fmt(a.views.total)} sub={fmt(a.views.trade) + " by approved retailers"} />
        <Kpi label="Reservation requests" value={fmt(a.holds.total)} sub={a.holds.pending ? a.holds.pending + " waiting for you" : "None waiting"} tone={a.holds.pending ? "warn" : undefined} />
        <Kpi label="Confirmation rate" value={fmt(a.holds.confirmRate, "pct")} sub={"Median reply " + fmtHours(a.holds.medianHours)} />
        <Kpi label="Orders" value={fmt(a.orders.count)} sub={fmt(a.orders.revenue, "usd") + " at your price"} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Listing views" note={"Views of your stones, " + range.label + ". Each browser counts once per session; your own team is not counted."}>
          <ColumnChart title="Listing views" data={a.series.views} empty="No views recorded yet. Views are counted from 28 Oct 2026." />
        </Card>
        <Card title="Reservation requests" note={"Retailers asking you to confirm a stone, " + range.label + "."}>
          <ColumnChart title="Reservation requests" data={a.series.holds} empty="No reservation requests in this period yet." />
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_1fr_1fr]">
        <Card title="From interest to order" note="Reservations you received and what happened next.">
          <Funnel steps={[{ label: "Requests", value: a.holds.total }, { label: "Confirmed by you", value: a.holds.confirmed }, { label: "Became orders", value: a.holds.ordered }]} />
          <dl className="mt-5 grid grid-cols-3 gap-3 text-[12px]">
            <div><dt className="text-slate">Rejected</dt><dd className="text-white tnum text-[15px] mt-0.5">{a.holds.rejected}</dd></div>
            <div><dt className="text-slate">Expired</dt><dd className={"tnum text-[15px] mt-0.5 " + (a.holds.expired ? "text-warn" : "text-white")}>{a.holds.expired}</dd></div>
            <div><dt className="text-slate">Cancelled</dt><dd className="text-white tnum text-[15px] mt-0.5">{a.holds.cancelled}</dd></div>
          </dl>
        </Card>
        <Card title="Inventory health" note="Where your stones are in the listing pipeline.">
          <BarList rows={[
            { label: "Live", value: inv.live },
            { label: "Drafts (incomplete)", value: inv.drafts },
            { label: "In review", value: inv.review },
            { label: "Rejected", value: inv.rejected },
            { label: "Rows with issues", value: inv.issues },
            { label: "Media complete", value: inv.mediaComplete },
          ]} empty="No stones imported yet." />
        </Card>
        <Card title="Your mix" note="Stones by type and treatment.">
          <BarList rows={a.byType} empty="No stones imported yet." />
          <div className="my-5 hairline" />
          <BarList rows={a.byTreatment} empty="No stones imported yet." />
        </Card>
      </div>

      <Card title="Stones drawing the most interest" note={"Ranked by reservation requests, then views, " + range.label + "."}>
        {a.views.top.length === 0 ? (
          <p className="text-[13px] text-slate py-6 text-center">Interest shows up here once retailers start viewing and reserving your stones.</p>
        ) : (
          <div className="overflow-x-auto -mx-2">
            <table className="table min-w-[640px]">
              <thead><tr><th>SKU</th><th>Stone</th><th className="!text-right">Views</th><th className="!text-right">Retailer views</th><th className="!text-right">Reservations</th><th>Status</th></tr></thead>
              <tbody>
                {a.views.top.map((t) => (
                  <tr key={t.sku}>
                    <td className="font-medium text-white">{t.sku}</td>
                    <td className="text-white/80">{t.name}</td>
                    <td className="text-right tnum">{fmt(t.views)}</td>
                    <td className="text-right tnum">{fmt(t.trade)}</td>
                    <td className="text-right tnum">{fmt(t.holds)}</td>
                    <td><Badge v={t.state === "APPROVED" ? t.availability : t.state} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Orders" note={"Orders placed for your stones, " + range.label + "."}>
          <ColumnChart title="Orders" data={a.series.orders} empty="No orders in this period yet." />
        </Card>
        <Card title="Inventory sheet sync" note={"Imports of your sheet, " + range.label + "."}>
          <div className="grid grid-cols-3 gap-3">
            <Kpi label="Imports" value={fmt(a.feed.runs)} />
            <Kpi label="Success rate" value={fmt(a.feed.successRate, "pct")} tone={a.feed.successRate != null && a.feed.successRate < 0.9 ? "warn" : undefined} />
            <Kpi label="Rows to fix" value={fmt(Math.round(a.feed.quarantinedAvg))} sub="Average per import" />
          </div>
        </Card>
      </div>
    </div>
  );
}
