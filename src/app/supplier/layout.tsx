import { AppShell } from "@/components/app/AppShell";
import { requireSupplier } from "@/lib/auth";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireSupplier();
  const pending = user.orgId ? await db.availabilityHold.count({ where: { status: "PENDING_SUPPLIER_CONFIRMATION", gemstone: { supplierOrgId: user.orgId } } }) : 0;
  const nav = [{ href: "/supplier", label: "Overview" }, { href: "/supplier/analytics", label: "Analytics" }, { href: "/supplier/feed", label: "Inventory sheet" }, { href: "/supplier/inventory", label: "Listings" }, { href: "/supplier/holds", label: "Reservations", badge: pending }];
  return <AppShell user={user} nav={nav} area="Supplier" title={user.orgName ?? "Supplier"}>{children}</AppShell>;
}
