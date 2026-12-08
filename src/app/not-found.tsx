import Link from "next/link";
import { MarketingShell } from "@/components/marketing/Shell";
export default function NotFound() {
  return <MarketingShell><div className="max-w-marketing mx-auto px-5 py-24 text-center"><h1 className="font-display text-[40px] font-medium">Page not found</h1><p className="mt-3 text-slate">The listing may have been withdrawn or the address mistyped.</p><Link href="/sapphires" className="btn-primary mt-8">Browse sapphires</Link></div></MarketingShell>;
}
