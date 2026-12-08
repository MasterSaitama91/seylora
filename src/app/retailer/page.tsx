import { requireRetailer } from "@/lib/auth";
import { Catalog } from "@/components/marketing/Catalog";
import { parseFilters } from "@/lib/catalog";

export default async function Page({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const u = await requireRetailer();
  if (u.orgStatus !== "APPROVED") return <div className="panel p-6 text-[14px]"><p className="font-medium">Your application is {u.orgStatus?.toLowerCase()}.</p><p className="mt-2 text-slate">Prices, reservations and API keys are enabled on approval. Until then you can browse the public catalog and read the API docs under Developers.</p></div>;
  return (
    <div className="grid gap-4">
      <p className="text-[13px] text-slate">Prices shown are your account prices per stone in USD. Reserve from a listing; the supplier confirms before you place the order.</p>
      <Catalog filters={parseFilters(searchParams)} basePath="/retailer" />
    </div>
  );
}
