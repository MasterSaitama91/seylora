import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MarketingShell } from "@/components/marketing/Shell";
import { PageIntro, Section } from "@/components/marketing/Editorial";
import { brand } from "@/config/brand";

const policies: Record<string, { title: string; lede: string; body: string[] }> = {
  terms: { title: "Terms of trade (draft)", lede: "These terms are a working draft pending legal review. Trade on the platform is not enabled until they are finalized and accepted by both suppliers and retailers.", body: ["The platform provides a catalog and reservation service between independent suppliers and independent retailers. It does not take title to gemstones unless stated in a specific order agreement.", "Listing data is supplied by suppliers. The platform validates format and completeness and labels the evidence behind treatment and origin claims; it does not itself certify gemstones.", "Reservations are requests confirmed by the supplier. Orders are formed only after supplier confirmation and acceptance of the order-specific logistics terms."] },
  privacy: { title: "Privacy notice (draft)", lede: "How account, application and integration data is handled. Draft pending review.", body: ["We store the business and contact information you provide in applications, account settings and orders, plus operational logs (sign-ins, API usage with request ids, sync runs). We do not sell this data.", "API keys are stored as hashes and cannot be recovered; webhook secrets are stored encrypted. Supplier pricing is visible only to the supplier and platform administrators.", `Requests about your data: ${brand.supportEmail}.`] },
  fulfillment: { title: "Logistics, inspection and returns (draft)", lede: "What happens after a supplier confirms your reservation. Draft pending review; terms are disclosed per order before payment.", body: ["Shipping, insurance and export/import formalities are arranged per order and disclosed before payment. Duties and taxes in the destination country are the retailer's responsibility unless the order says otherwise.", "Inspection periods, return conditions and who bears return shipping are set per order. Nothing on a listing page constitutes a guarantee of grade, treatment or origin beyond what an attached laboratory report states.", "The platform does not provide customs, legal, laboratory or tax certification."] },
};

export function generateStaticParams() { return Object.keys(policies).map((slug) => ({ slug })); }
export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = policies[params.slug];
  return p ? { title: p.title, description: p.lede, robots: { index: false, follow: true } } : { title: "Not found" };
}
export default function Page({ params }: { params: { slug: string } }) {
  const p = policies[params.slug];
  if (!p) notFound();
  return (
    <MarketingShell>
      <PageIntro title={p.title} lede={p.lede} crumbs={[[`/policies/${params.slug}`, p.title]]} />
      <Section className="pt-0"><div className="prose-editorial">{p.body.map((b, i) => <p key={i}>{b}</p>)}</div></Section>
    </MarketingShell>
  );
}
