import { db } from "@/lib/db";
import { requireRetailer } from "@/lib/auth";
import { Badge } from "@/components/app/StatusBadge";
import { fmtDate } from "@/lib/catalog";
import { formatUsd } from "@/lib/money";

export default async function Page() {
  const u = await requireRetailer();
  const orders = await db.order.findMany({ where: { retailerOrgId: u.orgId! }, include: { items: { include: { gemstone: true } } }, orderBy: { createdAt: "desc" } });
  return (
    <div className="panel overflow-x-auto">
      <table className="table min-w-[800px]"><thead><tr><th>Order</th><th>Items</th><th>Status</th><th>Subtotal</th><th>Placed</th><th>Tracking</th></tr></thead>
        <tbody>{orders.map((o) => { const t = o.trackingJson as { carrier?: string; number?: string; url?: string } | null; return <tr key={o.id}><td className="text-[13px] font-medium">{o.publicId}</td><td className="text-[13px]">{o.items.map((i) => `${i.gemstone.publicId} (${formatUsd(i.sellPriceUsd)})`).join(", ")}</td><td><Badge v={o.status} /></td><td className="tnum text-[13px]">{formatUsd(o.subtotalUsd)}</td><td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(o.createdAt)}</td><td className="text-[12px]">{t?.number ? <>{t.carrier} {t.url ? <a href={t.url} className="text-sapphire underline" target="_blank" rel="noopener">{t.number}</a> : t.number}</> : "—"}</td></tr>; })}
        {orders.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-slate">No orders yet. Orders are placed from supplier-confirmed reservations.</td></tr>}</tbody></table>
      <p className="p-4 text-[12px] text-slate border-t border-rule">Shipping, insurance and duties are agreed per order and disclosed before payment. Prices are the snapshot taken when you reserved.</p>
    </div>
  );
}
