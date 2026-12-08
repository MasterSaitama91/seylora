import Link from "next/link";
import { requireSuperAdmin } from "@/lib/auth";
import { parseRange, platformAnalytics } from "@/lib/analytics";
import { fmt, fmtHours } from "@/lib/fmt";
import { ColumnChart, BarList, Funnel } from "@/components/app/Charts";
import { Kpi, Card, RangeTabs } from "@/components/app/AnalyticsKit";
import { Badge } from "@/components/app/StatusBadge";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: { range?: string } }) {
  await requireSuperAdmin();
  const range = parseRange(searchParams.range);
  const a = await platformAnalytics(range);
  const pending = a.orgs.suppliers.applicants + a.orgs.retailers.applicants;
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Platform analytics</p>
          <h2 className="mt-3 font-display text-[34px] leading-tight text-white">The whole network at a glance</h2>
          <p className="mt-1 text-[13px] text-slate">Showing the {range.label}. Sandbox reservations and orders are excluded. Costs and margins are SuperAdmin only.</p>
        </div>
        <RangeTabs current={range.key} base="/admin/analytics" />
      </div>

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        <Kpi label="Order value (GMV)" value={fmt(a.orders.gmv, "usd")} sub={fmt(a.orders.count) + " orders · avg " + fmt(a.orders.aov, "usd")} />
        <Kpi label="Gross margin" value={fmt(a.orders.margin, "usd")} sub={a.orders.marginPct == null ? "No orders yet" : fmt(a.orders.marginPct, "pct") + " of GMV"} />
        <Kpi label="Available stock" value={fmt(a.inventory.availableSell, "usd")} sub={fmt(a.inventory.available) + " stones · " + fmt(a.inventory.availableCost, "usd") + " at cost (+" + a.markup + "%)"} />
        <Kpi label="Reservations" value={fmt(a.holds.total)} sub={"Confirm rate " + fmt(a.holds.confirmRate, "pct") + " · reply " + fmtHours(a.holds.medianHours)} />
        <Kpi label="Listing views" value={fmt(a.views.total)} sub={fmt(a.views.trade) + " by approved retailers"} />
        <Kpi label="Partners" value={fmt(a.orgs.suppliers.approved) + " / " + fmt(a.orgs.retailers.approved)} sub={"Suppliers / retailers · " + pending + " pending"} tone={pending ? "warn" : undefined} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Order value" note={"GMV from non-cancelled orders, " + range.label + "."}>
          <ColumnChart title="Order value" data={a.series.gmv} format="usd" empty="No orders in this period yet." />
        </Card>
        <Card title="Reservations" note={"Reservation requests from retailers, " + range.label + "."}>
          <ColumnChart title="Reservations" data={a.series.holds} empty="No reservations in this period yet." />
        </Card>
        <Card title="Listing views" note="Each browser counts once per session; staff and the stone's own supplier are excluded. Counting began 28 Oct 2026.">
          <ColumnChart title="Listing views" data={a.series.views} empty="No views recorded yet." />
        </Card>
        <Card title="New applications" note={"Supplier and retailer sign-ups, " + range.label + "."} action={pending ? <Link href="/admin/suppliers" className="btn-secondary btn-sm">Review {pending}</Link> : undefined}>
          <ColumnChart title="New applications" data={a.series.signups} empty="No new applications in this period." />
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card title="Reservation funnel" note="From a retailer's request to a placed order.">
          <Funnel steps={[{ label: "Requests", value: a.holds.total }, { label: "Supplier confirmed", value: a.holds.confirmed }, { label: "Ordered", value: a.holds.ordered }]} />
          <dl className="mt-5 grid grid-cols-3 gap-3 text-[12px]">
            <div><dt className="text-slate">Rejected</dt><dd className="text-white tnum text-[15px] mt-0.5">{a.holds.rejected}</dd></div>
            <div><dt className="text-slate">Expired</dt><dd className={"tnum text-[15px] mt-0.5 " + (a.holds.expired ? "text-warn" : "text-white")}>{a.holds.expired}</dd></div>
            <div><dt className="text-slate">Pending</dt><dd className="text-white tnum text-[15px] mt-0.5">{a.holds.pending}</dd></div>
          </dl>
        </Card>
        <Card title="Inventory pipeline" note="All stones on the platform right now.">
          <BarList rows={[
            { label: "Live", value: a.inventory.live },
            { label: "Available to reserve", value: a.inventory.available },
            { label: "In review", value: a.inventory.review },
            { label: "Drafts (incomplete)", value: a.inventory.drafts },
          ]} empty="No stones imported yet." />
        </Card>
        <Card title="Operations health" note={"Feeds and email, " + range.label + "."}>
          <div className="grid grid-cols-2 gap-3">
            <Kpi label="Active feeds" value={fmt(a.feeds.active) + " / " + fmt(a.feeds.total)} tone={a.feeds.error ? "danger" : "ok"} sub={a.feeds.error ? a.feeds.error + " in error" : "None in error"} />
            <Kpi label="Sync success" value={fmt(a.feeds.successRate, "pct")} sub={fmt(a.feeds.runs) + " imports"} />
            <Kpi label="Emails sent" value={fmt(a.mail.sent)} tone={a.mail.failed ? "danger" : undefined} sub={a.mail.failed + " failed · " + a.mail.skipped + " skipped"} />
            <Kpi label="New partners" value={fmt(a.orgs.newInRange)} sub="Applications received" />
          </div>
          <Link href="/admin/settings" className="mt-4 inline-block text-[12px] text-goldl hover:underline underline-offset-4">Email settings and activity →</Link>
        </Card>
      </div>

      <Card title="Suppliers" note={"Ranked by revenue at supplier price, then reservations, " + range.label + ". Open a supplier for their full analytics."}>
        <div className="overflow-x-auto -mx-2">
          <table className="table min-w-[900px]">
            <thead><tr><th>Supplier</th><th>Status</th><th className="!text-right">Live / total</th><th className="!text-right">Views</th><th className="!text-right">Reservations</th><th className="!text-right">Confirm rate</th><th className="!text-right">Median reply</th><th className="!text-right">Orders</th><th className="!text-right">Revenue at cost</th></tr></thead>
            <tbody>
              {a.suppliers.map((s) => (
                <tr key={s.id}>
                  <td><Link href={"/admin/analytics/suppliers/" + s.id + "?range=" + range.key} className="font-medium text-white hover:text-goldl">{s.name}</Link></td>
                  <td><Badge v={s.status} /></td>
                  <td className="text-right tnum">{s.live} / {s.total}</td>
                  <td className="text-right tnum">{fmt(s.views)}</td>
                  <td className="text-right tnum">{fmt(s.holds)}</td>
                  <td className="text-right tnum">{fmt(s.confirmRate, "pct")}</td>
                  <td className="text-right tnum">{fmtHours(s.medianHours)}</td>
                  <td className="text-right tnum">{fmt(s.orders)}</td>
                  <td className="text-right tnum">{fmt(s.revenueCost, "usd")}</td>
                </tr>
              ))}
              {a.suppliers.length === 0 && <tr><td colSpan={9} className="p-8 text-center text-slate">No suppliers yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <Card title="Retailers" note={"Ranked by order value, " + range.label + "."}>
          <div className="overflow-x-auto -mx-2">
            <table className="table min-w-[480px]">
              <thead><tr><th>Retailer</th><th>Status</th><th className="!text-right">Reservations</th><th className="!text-right">Orders</th><th className="!text-right">GMV</th></tr></thead>
              <tbody>
                {a.retailers.map((r) => (
                  <tr key={r.id}>
                    <td className="font-medium text-white">{r.name}</td>
                    <td><Badge v={r.status} /></td>
                    <td className="text-right tnum">{fmt(r.holds)}</td>
                    <td className="text-right tnum">{fmt(r.orders)}</td>
                    <td className="text-right tnum">{fmt(r.gmv, "usd")}</td>
                  </tr>
                ))}
                {a.retailers.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate">No retailers yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Most viewed stones" note={range.label.charAt(0).toUpperCase() + range.label.slice(1) + "."}>
          <BarList rows={a.views.top} empty="No views recorded yet." />
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="By gemstone"><BarList rows={a.byType} empty="No stones yet." /></Card>
        <Card title="By treatment"><BarList rows={a.byTreatment} empty="No stones yet." /></Card>
        <Card title="By declared origin"><BarList rows={a.byOrigin} empty="No stones yet." /></Card>
      </div>
    </div>
  );
}
