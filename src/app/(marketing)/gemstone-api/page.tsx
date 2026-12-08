import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/Shell";
import { PageIntro, Section } from "@/components/marketing/Editorial";
import { ApiDocs } from "@/components/app/ApiDocs";

export const metadata: Metadata = { title: "Gemstone API for retailers", description: "REST API for approved retailers: catalog at your account price, changes cursor, atomic reservations, orders, signed webhooks. Scoped keys, structured errors, OpenAPI 3.1.", alternates: { canonical: "/gemstone-api" } };

export default function Page() {
  return (
    <MarketingShell>
      <PageIntro title="A gemstone API built for shops that sell online." lede="Pull reviewed inventory into your own site at your account price, keep it in sync with a changes cursor, and reserve stones with a single request that cannot double-book." crumbs={[["/gemstone-api", "Gemstone API"]]} />
      <Section className="pt-0">
        <ApiDocs />
        <div className="mt-10 flex gap-3 flex-wrap"><Link href="/apply/retailer" className="btn-primary">Apply for API access</Link><a href="/api/v1/openapi.json" className="btn-secondary">OpenAPI 3.1 spec</a></div>
      </Section>
    </MarketingShell>
  );
}
