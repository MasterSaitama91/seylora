import { db } from "@/lib/db";
import { Badge } from "@/components/app/StatusBadge";
import { formatUsd } from "@/lib/money";
import { applyMarkup, DEFAULT_MARKUP_PCT } from "@/lib/pricing";
import { PricingRuleForm, DeactivateRule } from "@/components/app/PricingForms";
import { fmtDate } from "@/lib/catalog";
import { getSessionUser } from "@/lib/auth";
import Decimal from "decimal.js";

export default async function Page() {
  const u = await getSessionUser();
  const [rules, retailers] = await Promise.all([
    db.pricingRule.findMany({ include: { retailer: true, gemstone: true }, orderBy: [{ active: "desc" }, { createdAt: "desc" }] }),
    db.organization.findMany({ where: { type: "RETAILER", status: "APPROVED" }, orderBy: { name: "asc" } }),
  ]);
  const global = rules.find((r) => r.scope === "GLOBAL" && r.active);
  const pct = global ? new Decimal(global.markupPct) : DEFAULT_MARKUP_PCT;
  const example = [500, 1000, 3400].map((c) => ({ cost: c, sell: applyMarkup(c, pct) }));
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="grid gap-6">
        <div className="panel p-5">
          <h2 className="font-medium text-[15px]">How prices are calculated</h2>
          <p className="mt-2 text-[14px] text-slate">Retailer sell price = supplier price × (1 + markup%), rounded half-up to cents. The default is +{pct.toString()}% on supplier price (a gross margin of about {new Decimal(pct).div(new Decimal(100).plus(pct)).mul(100).toFixed(2)}% on the sell price), not a {pct.toString()}% margin.</p>
          <table className="table mt-3 max-w-[480px]"><thead><tr><th>Supplier price</th><th>Sell price</th><th>Spread</th></tr></thead><tbody>{example.map((e) => <tr key={e.cost}><td className="tnum">{formatUsd(e.cost)}</td><td className="tnum font-medium">{formatUsd(e.sell)}</td><td className="tnum text-slate">{formatUsd(e.sell.minus(e.cost))}</td></tr>)}</tbody></table>
          <p className="mt-3 text-[13px] text-slate">Precedence (highest first): negotiated (stone + retailer) › retailer rule › gemstone override › category rule › global default. Prices are snapshotted on every reservation and order; later rule changes never alter them.</p>
        </div>
        <div className="panel overflow-x-auto">
          <div className="px-4 h-11 flex items-center border-b border-rule font-medium text-[14px]">Rules</div>
          <table className="table min-w-[800px]"><thead><tr><th>Scope</th><th>Applies to</th><th>Markup</th><th>Fixed price</th><th>Effective</th><th>Reason</th><th></th></tr></thead>
            <tbody>{rules.map((r) => <tr key={r.id} className={r.active ? "" : "opacity-60"}><td><Badge v={r.scope} />{!r.active && <div className="text-[11px] text-slate">inactive</div>}</td><td className="text-[13px]">{r.retailer?.name}{r.gemstone ? ` · ${r.gemstone.supplierSku}` : ""}{r.category ? ` · ${r.category}` : ""}{r.scope === "GLOBAL" ? "everything" : ""}</td><td className="tnum">+{r.markupPct.toString()}%</td><td className="tnum">{r.fixedSellUsd ? formatUsd(r.fixedSellUsd) : "—"}</td><td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(r.effectiveFrom, false)}{r.effectiveTo ? ` → ${fmtDate(r.effectiveTo, false)}` : ""}</td><td className="text-[12px] text-slate max-w-[240px]">{r.reason}</td><td>{r.active && u?.role === "SUPERADMIN" && <DeactivateRule id={r.id} />}</td></tr>)}</tbody></table>
        </div>
      </div>
      {u?.role === "SUPERADMIN" ? <PricingRuleForm retailers={retailers.map((r) => ({ id: r.id, name: r.name }))} /> : <div className="panel p-5 text-[14px] text-slate">Only SuperAdmin can change pricing rules.</div>}
    </div>
  );
}
