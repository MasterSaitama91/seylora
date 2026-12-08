import { db } from "@/lib/db";
import { fmtDate } from "@/lib/catalog";
export default async function Page() {
  const events = await db.auditEvent.findMany({ include: { actor: true }, orderBy: { createdAt: "desc" }, take: 300 });
  return (
    <div className="panel overflow-x-auto">
      <table className="table min-w-[900px]"><thead><tr><th>When</th><th>Actor</th><th>Action</th><th>Target</th><th>Details</th><th>IP</th></tr></thead>
        <tbody>{events.map((e) => <tr key={e.id}><td className="whitespace-nowrap text-[12px] text-slate">{fmtDate(e.createdAt)}</td><td className="text-[13px]">{e.actor?.email ?? "system"}</td><td className="text-[13px] font-medium">{e.action}</td><td className="text-[12px] text-slate">{e.targetType} {e.targetId?.slice(0, 12)}</td><td className="text-[12px] text-slate max-w-[360px] truncate" title={JSON.stringify(e.meta)}>{e.meta ? JSON.stringify(e.meta) : ""}</td><td className="text-[12px] text-slate">{e.ip}</td></tr>)}</tbody></table>
    </div>
  );
}
