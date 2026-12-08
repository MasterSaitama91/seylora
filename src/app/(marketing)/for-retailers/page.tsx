import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/Shell";
import { PageIntro, Section } from "@/components/marketing/Editorial";
import { SAMPLE_GEM_RESPONSE } from "@/content/api-docs";

export const metadata: Metadata = { title: "For retailers: catalog, API and reservations", description: "How jewelry retailers and e-commerce merchants get access: application, verification, account pricing, catalog portal, scoped API keys, webhooks and reservations.", alternates: { canonical: "/for-retailers" } };

const steps = [
  ["Apply", "Tell us about your business, where you sell, and what you source. We verify that you are a trade buyer."],
  ["Get account pricing", "Once approved, every stone shows one trade price for your account, in US dollars."],
  ["Browse or integrate", "Use the portal, or create a scoped API key and pull the catalog into your own site. Updates come through without re-downloading the whole catalog."],
  ["Reserve and order", "A reservation locks the stone on the platform at once. The supplier confirms possession, then you place the order. Webhooks notify you at each step."],
];

export default function Page() {
  return (
    <MarketingShell>
      <PageIntro title="Retail access: one catalog, one price per stone, an API you can build on." lede="For jewelers and e-commerce merchants who want reviewed loose stones without managing twenty supplier relationships and twenty formats." crumbs={[["/for-retailers", "For retailers"]]} />
      <Section className="pt-0">
        <ol className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {steps.map(([t, b], i) => (
            <li key={t} className="panel p-6">
              <span className="font-display text-[22px] text-gold tnum">{i + 1}</span>
              <h2 className="text-[17px] font-semibold mt-2">{t}</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-slate">{b}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex gap-3 flex-wrap"><Link href="/apply/retailer" className="btn-primary">Apply for retail access</Link><Link href="/gemstone-api" className="btn-secondary">Read the API docs</Link></div>
      </Section>
      <Section>
        <div className="grid gap-10 lg:grid-cols-2 items-start">
          <div className="prose-editorial">
            <h2>What the integration looks like</h2>
            <p>Your site calls our API with a scoped key. You get the catalog at your price, with the same photos and video, and a stable public ID per stone. When one of your customers buys, you reserve the stone with one request. If two shops try to reserve the same stone in the same second, only one succeeds; the other gets a clear 409 response.</p>
            <h3>Honest availability</h3>
            <p>Reservations and orders update instantly. The API's available flag means available to reserve, not a guarantee that the supplier has the stone in hand; that is what the confirmation step is for. If a supplier's stock cannot be confirmed, their stones are paused and cannot be reserved.</p>
            <h3>Private by design</h3>
            <p>Other retailers' prices and supplier contact details are never shown, in the portal, the API or exports.</p>
          </div>
          <div className="panel overflow-hidden">
            <div className="px-4 h-10 flex items-center text-[12px] text-slate border-b border-rule bg-sunken/60">GET /api/v1/gemstones/gem_… (sample response)</div>
            <pre className="p-4 text-[12.5px] leading-relaxed overflow-x-auto"><code>{SAMPLE_GEM_RESPONSE}</code></pre>
          </div>
        </div>
      </Section>
    </MarketingShell>
  );
}
