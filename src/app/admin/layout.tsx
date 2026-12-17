import { AppShell } from "@/components/app/AppShell";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { unreadCount } from "@/lib/mailbox";

export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const [applicants, review, holds, failedFeeds, unread] = await Promise.all([
    db.organization.count({ where: { status: "APPLICANT" } }),
    db.gemstone.count({ where: { listingState: "PENDING_REVIEW" } }),
    db.availabilityHold.count({ where: { status: "PENDING_SUPPLIER_CONFIRMATION" } }),
    db.supplierFeed.count({ where: { status: "ERROR" } }),
    unreadCount().catch(() => 0),
  ]);
  const nav = [
    { href: "/admin", label: "Control room" },
    { href: "/admin/inbox", label: "Inbox", badge: unread },
    { href: "/admin/ai", label: "AI agent" },
    { href: "/admin/guides", label: "Guides (blog)" },
    { href: "/admin/analytics", label: "Analytics" },
    { href: "/admin/feeds", label: "Feeds", badge: failedFeeds },
    { href: "/admin/inventory", label: "Inventory", badge: review },
    { href: "/admin/holds", label: "Reservations", badge: holds },
    { href: "/admin/orders", label: "Orders" },
    { href: "/admin/suppliers", label: "Suppliers", badge: applicants },
    { href: "/admin/retailers", label: "Retailers" },
    ...(user.role === "SUPERADMIN" ? [{ href: "/admin/accounts", label: "Accounts" }] : []),
    { href: "/admin/pricing", label: "Pricing" },
    { href: "/admin/audit", label: "Audit log" },
    { href: "/admin/settings", label: "Settings" },
  ];
  return <AppShell user={user} nav={nav} area="Administration" title="Administration">{children}</AppShell>;
}
