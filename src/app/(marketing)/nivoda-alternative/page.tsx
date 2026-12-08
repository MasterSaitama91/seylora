import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/Shell";
import { PageIntro, Section } from "@/components/marketing/Editorial";
import { brand } from "@/config/brand";

// Nivoda facts are limited to its own public announcements and trade press coverage
// (National Jeweler and InStore, February 2026). Review before changing any row.
export const metadata: Metadata = {
  title: { absolute: `Nivoda Alternative for Sri Lankan Sapphires and Rubies | ${brand.name}` },
  description: `How ${brand.name} and Nivoda compare for coloured gemstone sourcing: product focus, origin, how stock is listed, pricing display, reservations and API. Nivoda facts dated February 2026.`,
  alternates: { canonical: "/nivoda-alternative" },
};

const rows: [string, string, string][] = [
  ["Main focus", "Global B2B marketplace for natural and lab grown diamonds, melee and jewelry, with coloured gemstones as an added category", "Sri Lankan sapphires and rubies only, from suppliers reviewed one by one"],
  ["Gemstone range", "More than 40 gemstone varieties and sub types from a curated global partner network, per its February 2026 relaunch", "Sapphire and ruby today, with spinel and other Sri Lankan varieties added as suppliers are reviewed"],
  ["Origin", "Suppliers worldwide", "Declared Sri Lankan origin on every listing"],
  ["How stock is listed", "Supplier inventory aggregated into the marketplace", "Every stone described in one standard format and reviewed before it goes live"],
  ["Treatment and evidence", "Treatment shown in listing details", "Heated, unheated, fracture filled or not stated in a fixed field, with supplier reported and laboratory documented claims labelled separately"],
  ["Pricing display", "All inclusive pricing, per its 2026 relaunch", "One sell price per stone per retail account in US dollars, fixed at the moment you reserve"],
  ["Reservations", "See Nivoda for its current terms", "A reservation locks the stone at once, and the supplier confirms possession before it becomes an order"],
  ["Integration", "API feeds and ecommerce tools for retailers", "Gemstone API with scoped keys, a sandbox key and webhooks for supplier confirmations"],
];

const whenNivoda = [
  "You need diamonds, lab grown diamonds or melee alongside coloured stones from one supplier.",
  "You want the widest range of gemstone varieties from many countries in one marketplace.",
  "You prefer a single large platform that also handles finished and custom jewelry.",
];

const whenUs = [
  "You sell Sri Lankan sapphire and ruby and want origin specific sourcing, not a global mix.",
  "You want every stone listed in the same format, with treatment and certificate evidence labelled the same way.",
  "You want reservations that cannot double book and supplier confirmation before an order is placed.",
  "You want to put Sri Lankan stones on your own website through an API with a sandbox for testing.",
];

const intro = `Nivoda is a London based B2B marketplace best known for diamonds, which added coloured gemstones and relaunched its gemstone marketplace in February 2026. ${brand.name} is narrower by design: a gemstone supplier network for Sri Lankan sapphires and rubies. This page sets out where each one fits so you can choose the right source for coloured stones.`;

const note = `Nivoda is a trademark of its owner. ${brand.name} is not affiliated with Nivoda. Details about Nivoda come from its public announcements and trade press coverage as of February 2026 and may have changed, so confirm current terms with Nivoda directly.`;

export default function Page() {
  return (
    <MarketingShell>
      <PageIntro title="A Nivoda alternative for Sri Lankan sapphires and rubies" lede={intro} />
      <Section className="pt-0">
        <h2 className="font-display font-medium text-[26px] text-white">{"Side by side"}</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="table">
            <thead>
              <tr><th>{"Aspect"}</th><th>{"Nivoda"}</th><th>{brand.name}</th></tr>
            </thead>
            <tbody>
              {rows.map(([a, n, s]) => (
                <tr key={a}><td className="font-medium">{a}</td><td className="text-slate">{n}</td><td>{s}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="panel p-8">
            <h2 className="font-display font-medium text-[22px] text-white">{"When Nivoda is the better fit"}</h2>
            <ul className="mt-4 grid gap-2 text-slate list-disc pl-5">{whenNivoda.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
          <div className="panel p-8">
            <h2 className="font-display font-medium text-[22px] text-white">{`When ${brand.name} is the better fit`}</h2>
            <ul className="mt-4 grid gap-2 text-slate list-disc pl-5">{whenUs.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/sapphire-supplier-sri-lanka" className="btn-primary btn-sm">{"Sapphire supplier in Sri Lanka"}</Link>
          <Link href="/ruby-supplier-sri-lanka" className="btn-quiet btn-sm">{"Ruby supplier in Sri Lanka"}</Link>
          <Link href="/for-retailers" className="btn-quiet btn-sm">{"How retail access works"}</Link>
        </div>
        <p className="mt-8 text-[13px] text-slate max-w-prose">{note}</p>
      </Section>
    </MarketingShell>
  );
}
