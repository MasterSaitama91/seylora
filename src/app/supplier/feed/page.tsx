import { db } from "@/lib/db";
import { requireSupplier } from "@/lib/auth";
import { FeedSetup } from "@/components/app/FeedSetup";
import { INVENTORY_COLUMNS } from "@/lib/feeds/contract";

export default async function Page() {
  const u = await requireSupplier();
  const feed = await db.supplierFeed.findFirst({ where: { orgId: u.orgId! } });
  const serviceAccount = process.env.GOOGLE_SERVICE_ACCOUNT_JSON ? (JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON) as { client_email: string }).client_email : null;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <FeedSetup feed={feed ? { id: feed.id, name: feed.name, sourceType: feed.sourceType, sheetId: feed.sheetId, sourceUrl: feed.sourceUrl, tabName: feed.tabName, status: feed.status } : null} serviceAccount={serviceAccount} />
      <aside className="grid gap-4 h-fit">
        <div className="panel p-4 text-[14px]">
          <p className="font-medium">1. Copy the template</p>
          <p className="mt-1 text-slate text-[13px]">Download the XLSX, then in Google Sheets use File › Import to create your copy. Keep the tab named Inventory.</p>
          <a href="/downloads/inventory-template.xlsx" className="btn-secondary btn-sm mt-3">Download template</a>
        </div>
        <div className="panel p-4 text-[14px]">
          <p className="font-medium">2. Share it read-only</p>
          {serviceAccount ? <p className="mt-1 text-slate text-[13px]">Share the sheet with <code className="text-ink break-all">{serviceAccount}</code> as Viewer. Nothing else is needed.</p> : <p className="mt-1 text-slate text-[13px]">Set link sharing to <em>Anyone with the link: Viewer</em>. Never use editor access. We only read the sheet.</p>}
          <p className="mt-2 text-slate text-[13px]">You can revoke access at any time from the sheet's Share dialog; imports stop and existing listings stay as they are until you decide.</p>
        </div>
        <div className="panel p-4 text-[14px]">
          <p className="font-medium">3. What gets checked</p>
          <p className="mt-1 text-slate text-[13px]">All {INVENTORY_COLUMNS.length} column headers, allowed values, positive numbers, https media links, unique SKUs. Rows with problems are listed with the reason and never publish.</p>
        </div>
      </aside>
    </div>
  );
}
