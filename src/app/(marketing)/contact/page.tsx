import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/Shell";
import { PageIntro, Section, breadcrumbLd } from "@/components/marketing/Editorial";
import { ContactForm } from "@/components/marketing/ContactForm";
import { newChallenge } from "@/lib/challenge";
import { getMailSettings } from "@/lib/email";
import { inboxAddress } from "@/lib/mailbox";
import { brand } from "@/config/brand";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Contact Seylora",
  description: "Contact Seylora about selling gemstones as a Sri Lankan supplier, trade access for jewelry retailers, investment or general questions. We reply by email.",
  alternates: { canonical: "/contact" },
};

export default async function Page({ searchParams }: { searchParams: { topic?: string; stone?: string } }) {
  const { question, token } = newChallenge();
  const inbox = await getMailSettings().then(inboxAddress).catch(() => brand.supportEmail);
  const stone = (searchParams.stone ?? "").replace(/[^A-Za-z0-9-]/g, "").slice(0, 40) || undefined;
  const ld = [
    breadcrumbLd([{ name: "Home", url: brand.domain }, { name: "Contact", url: `${brand.domain}/contact` }]),
    { "@context": "https://schema.org", "@type": "ContactPage", name: "Contact Seylora", url: `${brand.domain}/contact`, mainEntity: { "@type": "Organization", name: brand.name, url: brand.domain, email: inbox, contactPoint: [{ "@type": "ContactPoint", contactType: "customer support", email: inbox, availableLanguage: ["English", "Sinhala"] }] } },
  ];
  return (
    <MarketingShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <PageIntro title="Contact Seylora" lede="Selling gemstones, opening a trade account, investing, or something else? Pick a topic, tell us what you need, and the team will reply by email." crumbs={[["/contact", "Contact"]]} />
      <Section className="pt-0">
        <div className="grid gap-10 lg:grid-cols-[1fr_340px] items-start">
          <ContactForm question={question} token={token} defaultTopic={searchParams.topic ?? "general"} stone={stone} inbox={inbox} />
          <aside className="space-y-4">
            <div className="glass p-6">
              <h2 className="kicker !text-goldl/80 mb-3">Email</h2>
              <a href={"mailto:" + inbox} className="text-[17px] text-white hover:text-goldl">{inbox}</a>
              <p className="mt-2 text-[13.5px] text-slate leading-relaxed">Messages from this form and to this address arrive in the same place, so either works.</p>
            </div>
            <div className="glass p-6">
              <h2 className="kicker !text-goldl/80 mb-3">Suppliers</h2>
              <p className="text-[14px] text-white/75 leading-relaxed">Gem dealers and cutters in Sri Lanka can apply directly. You can write to us in Sinhala or English.</p>
              <Link href="/for-suppliers" className="mt-3 inline-block text-[14px] text-goldl hover:underline underline-offset-4">How selling works</Link>
            </div>
            <div className="glass p-6">
              <h2 className="kicker !text-goldl/80 mb-3">Retailers</h2>
              <p className="text-[14px] text-white/75 leading-relaxed">Jewelers and online stores can apply for a trade account to see prices and reserve stones.</p>
              <Link href="/apply/retailer" className="mt-3 inline-block text-[14px] text-goldl hover:underline underline-offset-4">Apply for trade access</Link>
            </div>
          </aside>
        </div>
      </Section>
    </MarketingShell>
  );
}
