import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/Shell";
import { PageIntro, Section, breadcrumbLd } from "@/components/marketing/Editorial";
import { brand } from "@/config/brand";

export const metadata: Metadata = {
  title: "Sell Gemstones to Jewelry Retailers Abroad",
  description: "Sri Lankan gem suppliers: sell gemstones to approved jewelry retailers abroad without giving up your stock or your other channels. How to apply, list stones and confirm sales.",
  alternates: { canonical: "/for-suppliers" },
};

const steps = [
  ["Apply", "Tell us about your business, the stones you handle and how you sell today. Every application is reviewed by the team."],
  ["Get set up", "Once approved, we show you how to list your stock in one standard format, with photos and, where you have one, a short video of each stone."],
  ["Go live", "Each listing is reviewed before it is shown. Approved retailers can then find your stones by color, size, shape and treatment."],
  ["Confirm the sale", "When a retailer reserves a stone, you confirm you still have it. The order goes ahead only after your confirmation."],
];

const routes = [
  ["Local gem markets", "Ratnapura, Beruwala and Colombo trade rough and cut stones every day. Payment is quick, but prices are set by a small circle of local buyers."],
  ["Visiting foreign buyers", "Dealers from Thailand, Hong Kong, India, Europe and the United States buy in person. Top goods fetch good prices, but visits are irregular."],
  ["Trade fairs", "Facets Sri Lanka in Colombo and international shows in Tucson, Hong Kong and Bangkok reach many buyers at once, at the cost of a booth, travel and security."],
  ["Consumer marketplaces and social media", "These reach end buyers directly, but an unknown seller has to earn trust stone by stone, and returns and payment disputes take time."],
  ["Trade platforms", "A business-to-business catalog such as Seylora puts your stones in front of vetted jewelry retailers without travel, and you keep the stones until a sale is confirmed."],
];

const tips = [
  "Clear photos and a short daylight video showing the face-up color and the side profile.",
  "Exact weight to two decimals, and length, width and depth in millimeters.",
  "Honest treatment disclosure. Heated stones are normal and accepted; undisclosed treatment ends trade relationships.",
  "A laboratory report for higher value stones and for any unheated claim. Reports from the NGJA laboratory and from international labs such as GIA, GRS, SSEF or Gübelin carry weight with buyers abroad.",
  "A look at recutting deep native cuts. A better proportioned stone can face up larger and brighter, which can outweigh the weight lost.",
  "Calibrated sizes and matched pairs, which retailers who make jewelry in series need again and again.",
];

const asks = [
  "A gem business based in Sri Lanka, licensed by the National Gem and Jewellery Authority where the law requires it.",
  "Natural stones only, described honestly, with every treatment disclosed.",
  "Photos and video of the actual stone, never stock images.",
  "Listings kept up to date, so a stone sold elsewhere is marked as sold.",
  "A quick answer when a retailer reserves one of your stones.",
];

const faqs = [
  { q: "Do I have to send my stones to Seylora?", a: "No. Your stones stay with you. When a retailer reserves one, you confirm you still have it, and shipping, insurance and inspection are agreed for that order before anything moves." },
  { q: "Can I keep selling the same stones elsewhere?", a: "Yes. Keep your own channels. If a stone sells elsewhere, mark it as sold, and if a retailer has already reserved it, release the reservation so they can choose another stone." },
  { q: "Who can apply to sell gemstones on Seylora?", a: "Gem dealers, cutters and exporters based on the island who sell loose natural stones. Every application is reviewed, and we may ask for business details before approval." },
  { q: "Can I list stones without a laboratory report?", a: "Yes. Treatment and origin are shown as you state them, and buyers can see that no report is attached. For valuable stones and any unheated claim, a report usually helps the sale." },
  { q: "Where to sell gems if I only have a few stones?", a: "Start with the stones that have good photos and complete details. There is no need to list everything at once; a small, accurate list sells better than a large, vague one." },
  { q: "Can I talk to someone in Sinhala?", a: "Yes. Write to us through the contact form or by email in Sinhala or English." },
];

export default function Page() {
  const ld = [
    breadcrumbLd([{ name: "Home", url: brand.domain }, { name: "For suppliers", url: `${brand.domain}/for-suppliers` }]),
    { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
  ];
  return (
    <MarketingShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <PageIntro
        title="Sell your gemstones to jewelry retailers abroad"
        lede="Seylora is a trade platform where reviewed gem suppliers in Sri Lanka list loose sapphires, rubies and other natural stones for approved jewelry retailers and online stores. You keep your stones and keep selling through your own channels. A retailer reserves online, you confirm you still hold the stone, and only then does the order go ahead."
        crumbs={[["/for-suppliers", "For suppliers"]]}
      >
        <Link href="/apply/supplier" className="btn-primary">Apply as a supplier</Link>
        <Link href="/contact?topic=supplier" className="btn-secondary">Talk to the team</Link>
      </PageIntro>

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
      </Section>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[1fr_320px]">
          <article className="prose-editorial">
            <h2>Why Sri Lankan suppliers sell through Seylora</h2>
            <p>Most gem businesses on the island sell through a mix of local brokers, visiting buyers, trade fairs and messaging groups. Each channel works, but each reaches a small circle of buyers and takes time: photos sent one by one, prices negotiated in chats, stones held for buyers who never confirm.</p>
            <p>Seylora adds a way to sell gemstones that keeps working while you get on with your business. Your stones sit in a catalog built for jewelry retailers abroad, described the same way as every other listing, so buyers compare the stones themselves rather than how well each one was photographed in a chat. Prices are shown only to approved trade accounts, never to the public.</p>

            <h2>Where to sell gems from Sri Lanka</h2>
            <p>There are five common ways to sell gemstones from the island, and most established dealers use several of them at once. Each suits a different kind of stone and a different kind of seller.</p>
            <ul>
              {routes.map(([h, b]) => <li key={h}><strong>{h}.</strong> {b}</li>)}
            </ul>
            <p>Local markets are best for fast turnover of commercial goods. Fairs and visiting buyers suit dealers with large, high value stock. A trade platform suits suppliers who want steady access to retailers abroad without the cost of travelling to meet them.</p>

            <h2>How to sell sapphires for a better price</h2>
            <p>Retail buyers pay for confidence. The same stone sells faster, and often for more, when the buyer can see exactly what they are getting before they commit. Whether you sell through Seylora or anywhere else, these habits make a difference:</p>
            <ul>
              {tips.map((t) => <li key={t}>{t}</li>)}
            </ul>
            <p>Rubies and other colored stones follow the same rules. The more complete and consistent the information, the less a buyer has to discount for risk.</p>

            <h2>What retailers expect from gem suppliers</h2>
            <p>The jewelers and online stores on the platform buy loose stones to set and sell under their own name, so they value consistency more than a single exceptional piece. They look for accurate descriptions, quick answers when they reserve, stones that match their photos, and suppliers who disclose treatment without being asked. Suppliers who work this way earn repeat orders, because a retailer who trusts a listing comes back for the next one.</p>

            <h2>What we ask of suppliers</h2>
            <ul>
              {asks.map((a) => <li key={a}>{a}</li>)}
            </ul>

            <h2>Stones you can list</h2>
            <p>Sapphires in every color and rubies are the heart of the catalog today, from classic Ceylon blue to padparadscha, yellow, pink, teal and parti stones. Spinel, garnet, alexandrite and other natural stones can be listed as well. The catalog lists loose, cut stones, each with its own photos, weight, measurements and treatment.</p>

            <h2 lang="si">සිංහලෙන්</h2>
            <p lang="si">Seylora යනු ශ්‍රී ලංකාවේ මැණික් සැපයුම්කරුවන් විදෙස් ස්වර්ණාභරණ වෙළෙඳුන් සමඟ සම්බන්ධ කරන වේදිකාවකි. ඔබේ මැණික් ඔබ ළඟම තබාගෙන, ඔබේ තොගය එක් සම්මත ආකෘතියකට ලැයිස්තුගත කරන්න. වෙළෙන්දෙක් මැණිකක් වෙන් කළ විට ඔබට දැනුම් දෙනු ලබන අතර, ඔබ තහවුරු කළ පසුව පමණක් ඇණවුම ඉදිරියට යයි. අයදුම් කිරීමට හෝ ප්‍රශ්න ඇසීමට අපට සිංහලෙන් හෝ ඉංග්‍රීසියෙන් ලියන්න.</p>

            <h2>Questions suppliers ask</h2>
            {faqs.map((f) => (
              <div key={f.q}>
                <h3>{f.q}</h3>
                <p>{f.a}</p>
              </div>
            ))}
          </article>
          <aside className="space-y-4 lg:sticky lg:top-24 h-fit">
            <div className="glass p-6">
              <p className="eyebrow">Ready to start?</p>
              <p className="mt-3 text-[15px] text-white/80 leading-relaxed">Applying takes a few minutes. We review every application and reply by email.</p>
              <div className="mt-5 flex flex-col gap-2">
                <Link href="/apply/supplier" className="btn-primary">Apply as a supplier</Link>
                <Link href="/contact?topic=supplier" className="btn-quiet">Ask a question first</Link>
              </div>
            </div>
            <div className="glass p-6">
              <h2 className="kicker !text-goldl/80 mb-4">Useful reading</h2>
              <ul className="space-y-2 text-[15px]">
                <li><Link href="/learn/sapphire-heat-treatment-basics" className="text-white/80 hover:text-goldl underline underline-offset-4 decoration-white/20">Disclosing heat treatment</Link></li>
                <li><Link href="/learn/reading-a-gemstone-certificate" className="text-white/80 hover:text-goldl underline underline-offset-4 decoration-white/20">Laboratory reports explained</Link></li>
                <li><Link href="/sapphire-supply-chain-sri-lanka" className="text-white/80 hover:text-goldl underline underline-offset-4 decoration-white/20">The Sri Lankan supply chain</Link></li>
                <li><Link href="/sapphires" className="text-white/80 hover:text-goldl underline underline-offset-4 decoration-white/20">See the sapphire catalog</Link></li>
              </ul>
            </div>
          </aside>
        </div>
      </Section>
    </MarketingShell>
  );
}
