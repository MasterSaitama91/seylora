import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth";
import { fmtDate } from "@/lib/catalog";
import { Badge } from "@/components/app/StatusBadge";
import { CreateAccountForm, ResendInvite } from "@/components/app/AccountForms";

export const dynamic = "force-dynamic";

const ROLE_LABEL: Record<string, string> = { SUPERADMIN: "SuperAdmin", OPS: "Operations", SUPPLIER: "Supplier", RETAILER: "Retailer" };
const ROLES = ["ALL", "SUPPLIER", "RETAILER", "OPS", "SUPERADMIN"] as const;

export default async function Page({ searchParams }: { searchParams: { type?: string; role?: string } }) {
  await requireSuperAdmin();
  const role = ROLES.includes(searchParams.role as (typeof ROLES)[number]) ? (searchParams.role as (typeof ROLES)[number]) : "ALL";
  const initialKind = searchParams.type === "RETAILER" || searchParams.type === "OPS" ? searchParams.type : "SUPPLIER";
  const [users, counts, never] = await Promise.all([
    db.user.findMany({ where: role === "ALL" ? {} : { role }, include: { memberships: { include: { org: true }, take: 1 } }, orderBy: { createdAt: "desc" }, take: 300 }),
    db.user.groupBy({ by: ["role"], _count: { _all: true } }),
    db.user.count({ where: { lastLoginAt: null, role: { not: "SUPERADMIN" } } }),
  ]);
  const n = (r: string) => counts.find((c) => c.role === r)?._count._all ?? 0;
  const tiles = [
    { label: "Suppliers", v: n("SUPPLIER") },
    { label: "Retailers", v: n("RETAILER") },
    { label: "Operations", v: n("OPS") },
    { label: "Never signed in", v: never },
  ];
  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {tiles.map((t) => (
          <div key={t.label} className="panel p-4">
            <div className="text-[11px] uppercase tracking-[0.14em] text-slate">{t.label}</div>
            <div className="mt-1 text-[26px] font-medium tnum">{t.v}</div>
          </div>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[440px_1fr] items-start">
        <CreateAccountForm initialKind={initialKind} />
        <div className="panel overflow-x-auto">
          <div className="flex flex-wrap items-center gap-2 p-4 pb-2">
            <h2 className="font-medium text-[15px] mr-2">Accounts</h2>
            {ROLES.map((r) => (
              <a key={r} href={r === "ALL" ? "/admin/accounts" : "/admin/accounts?role=" + r} className={"rounded-full px-3 py-1 text-[12px] border " + (role === r ? "border-[rgba(242,217,159,0.7)] text-white bg-white/[0.07]" : "border-white/10 text-white/60 hover:text-white")}>
                {r === "ALL" ? "All" : ROLE_LABEL[r]}
              </a>
            ))}
          </div>
          <table className="table min-w-[760px]">
            <thead><tr><th>Person</th><th>Type</th><th>Organization</th><th>Sign-in</th><th>Created</th><th></th></tr></thead>
            <tbody>
              {users.map((u) => {
                const org = u.memberships[0]?.org;
                return (
                  <tr key={u.id}>
                    <td><div className="font-medium">{u.name}</div><div className="text-[12px] text-slate">{u.email}</div></td>
                    <td className="text-[13px]">{ROLE_LABEL[u.role] ?? u.role}</td>
                    <td className="text-[13px]">{org && org.type !== "PLATFORM" ? <><div>{org.name}</div><div className="mt-1"><Badge v={org.status} /></div></> : <span className="text-slate">Platform</span>}</td>
                    <td className="text-[12px] text-slate whitespace-nowrap">{u.status !== "ACTIVE" ? <Badge v={u.status} /> : u.lastLoginAt ? "Last " + fmtDate(u.lastLoginAt, false) : <span className="text-warn">Never signed in</span>}</td>
                    <td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(u.createdAt, false)}</td>
                    <td>{u.role !== "SUPERADMIN" && !u.lastLoginAt && <ResendInvite userId={u.id} />}</td>
                  </tr>
                );
              })}
              {users.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-slate">No accounts here yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
