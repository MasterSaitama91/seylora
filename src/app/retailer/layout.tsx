import { AppShell } from "@/components/app/AppShell";
import { requireRetailer } from "@/lib/auth";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireRetailer();
  const confirmed = user.orgId ? await db.availabilityHold.count({ where: { retailerOrgId: user.orgId, status: "CONFIRMED" } }) : 0;
  const nav = [{ href: "/retailer", label: "Catalog" }, { href: "/retailer/reservations", label: "Reservations", badge: confirmed }, { href: "/retailer/orders", label: "Orders" }, { href: "/retailer/developers", label: "Developers" }];
  return <AppShell user={user} nav={nav} area="Retail partner" title={user.orgName ?? "Retailer"}>{children}</AppShell>;
}
