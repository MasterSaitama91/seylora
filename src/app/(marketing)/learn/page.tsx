import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/Shell";
import { PageIntro, Section } from "@/components/marketing/Editorial";
import { articles } from "@/content/learn";
import { listGuides } from "@/lib/guides";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Learn: treatment, certificates and sourcing", description: "Short, factual guides on sapphire and ruby treatment, laboratory reports, origin claims and how the sourcing network operates.", alternates: { canonical: "/learn" } };

export default async function Page() {
  const guides = await listGuides().catch(() => []);
  const all = [...articles, ...guides];
  return (
    <MarketingShell>
      <PageIntro title="Learn" lede="Plain explanations of the terms that appear on every listing, written to help you buy correctly rather than to sell you anything." crumbs={[["/learn", "Learn"]]} />
      <Section className="pt-0">
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {all.map((a) => (
            <li key={a.slug} className="panel p-6 flex flex-col">
              <h2 className="text-[18px] font-semibold leading-snug"><Link href={`/learn/${a.slug}`} className="hover:text-sapphire">{a.title}</Link></h2>
              <p className="mt-2 text-[15px] text-slate leading-relaxed flex-1">{a.description}</p>
              <p className="mt-4 text-[12px] text-slate">Updated {a.updated}</p>
            </li>
          ))}
        </ul>
      </Section>
    </MarketingShell>
  );
}
