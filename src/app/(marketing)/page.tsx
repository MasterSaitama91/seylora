import { envScope } from "@/lib/sandbox";
import Link from "next/link";
import type { Metadata } from "next";
import { MarketingShell } from "@/components/marketing/Shell";
import { GemCard } from "@/components/marketing/GemCard";
import { SpecimenTicket } from "@/components/marketing/SpecimenTicket";
import { QuickSearch } from "@/components/marketing/QuickSearch";
import { db } from "@/lib/db";
import { gemInclude, treatmentLabel, cap } from "@/lib/catalog";
import { ALLOWED } from "@/lib/feeds/contract";
import { brand } from "@/config/brand";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { absolute: "Sri Lanka Gemstone Supplier: Sapphires and Rubies | " + brand.name },
  description: "B2B gemstone supplier network for Sri Lankan sapphires and rubies. Wholesale trade pricing, verified listings with photos and video, a retailer API and reservations that cannot double book.",
  alternates: { canonical: "/" },
};

const steps = [
  { n: 1, title: "Suppliers list in a standard sheet", body: "Each supplier keeps inventory in our Google Sheets template: identity, carats, millimetres, treatment, origin, certificate, price, five photos and a video." },
  { n: 2, title: "We check every listing", body: "Incomplete or contradictory details go back to the supplier to fix. Nothing goes live until it has been reviewed." },
  { n: 3, title: "Retailers browse one catalog", body: "Approved stones appear in the trade portal and the API at your account's price, with supplier-reported and lab-documented claims labelled separately." },
  { n: 4, title: "Reserve, confirm, fulfil", body: "A reservation locks the stone in our database at once. The supplier confirms possession before it becomes an order." },
];

const highlights = [
  { k: "Every listing", v: "Five photos and a video" },
  { k: "Listings", v: "Reviewed before going live" },
  { k: "Reservations", v: "Cannot double-book" },
  { k: "Supplier cost", v: "Never shown to buyers" },
];

const supplierLinks = [
  { href: "/sapphire-supplier-sri-lanka", title: "Sapphire supplier in Sri Lanka", body: "Ceylon blue, pink, yellow and padparadscha sapphires from reviewed Sri Lankan dealers, with treatment and certificate status on every stone." },
  { href: "/ruby-supplier-sri-lanka", title: "Ruby supplier in Sri Lanka", body: "Sri Lankan rubies with treatment disclosed in a standard field, including fracture filling, before you quote a customer." },
  { href: "/gemstone-wholesale-supplier", title: "Gemstone wholesale supplier", body: "Trade prices per stone in US dollars for approved retail and ecommerce accounts, with reservations that cannot double book." },
  { href: "/gemstone-supplier", title: "Gemstone supplier from Asia", body: "One catalog and one set of listing rules for coloured gemstones sourced in Sri Lanka, one of the main gem origins in Asia." },
  { href: "/sapphire-supply-chain-sri-lanka", title: "Sapphire supply chain in Sri Lanka", body: "How a sapphire moves from a Ratnapura gem pit to your display case, and what is recorded at each step." },
  { href: "/nivoda-alternative", title: "A Nivoda alternative for coloured stones", body: "How a Sri Lanka focused sapphire and ruby network compares with a global diamond and gemstone marketplace." },
];

const faqs = [
  { q: "Where do your gemstones come from?", a: "Sapphires and rubies on the platform come from suppliers in Sri Lanka, and every listing states its declared origin. Spinel and other Sri Lankan varieties will be added as suppliers are reviewed." },
  { q: "Are you a gemstone wholesale supplier?", a: "Yes. Approved jewelry retailers and ecommerce brands buy loose stones at trade prices, shown as one price per stone in US dollars." },
  { q: "How is treatment disclosed?", a: "Every stone is marked heated, unheated, fracture filled or not stated, and supplier reported claims are labelled separately from laboratory documented ones." },
  { q: "Can I show your stones on my own website?", a: "Yes. The gemstone API gives approved retailers scoped keys, a sandbox key for testing and webhooks for supplier confirmations." },
  { q: "How do suppliers in Sri Lanka join?", a: "Suppliers apply and are reviewed by the team. Once approved, they list their stones in one standard format, and each listing is checked before it goes live." },
];

const faqLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

const supplierIntro = brand.name + " works as a gemstone supplier network. Reviewed dealers in Sri Lanka list sapphires and rubies in one standard format, and jewelry retailers buy them wholesale through a trade portal or API.";

export default async function HomePage() {
  const featured = await db.gemstone.findMany({ where: { listingState: "APPROVED", mediaComplete: true, ...envScope(false) }, include: gemInclude, orderBy: { platformUpdatedAt: "desc" }, take: 4 });
  const hero = featured[0] ?? null;
  const shapes = ALLOWED.shape.map((s) => ({ value: s, label: cap(s) ?? s }));
  const treatments = ALLOWED.treatment.map((t) => ({ value: t, label: treatmentLabel[t] ?? t }));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: brand.name,
    url: brand.domain,
    logo: brand.domain + brand.markLarge,
    description: "B2B gemstone supplier network connecting jewelry retailers with Sri Lankan sapphire and ruby suppliers.",
  };

  return (
    <MarketingShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />

      {/* Hero: Higgsfield sapphire film behind a glass specimen ticket */}
      <section className="relative isolate -mt-[76px] overflow-hidden min-h-[100svh] flex items-center">
        <div className="hero-img" aria-hidden>
          <picture>
            <source media="(max-width: 767px)" srcSet="/hero/home-sapphire-m.webp" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/hero/home-sapphire.webp" alt="" className="animate-kb" />
          </picture>
          <video className="hidden md:block" autoPlay muted loop playsInline preload="metadata" poster="/hero/home-sapphire.webp">
            <source src="/hero/home-sapphire.mp4" type="video/mp4" />
          </video>
        </div>
        <div className="hero-shade" aria-hidden />
        <div className="max-w-marketing mx-auto w-full px-5 lg:px-8 pt-[124px] pb-32 lg:pt-[136px] lg:pb-40 grid gap-12 lg:grid-cols-[minmax(0,1fr)_430px] items-center">
          <div>
            <p className="eyebrow animate-rise">{brand.tagline}</p>
            <h1 className="mt-7 font-display font-medium text-[40px] leading-[1.04] sm:text-[54px] lg:text-[62px] xl:text-[68px] tracking-[-0.015em] max-w-[17ch] text-white animate-rise [animation-delay:80ms]">
              Sri Lankan gemstone supplier for sapphires and rubies, <span className="hl">with the paperwork in order.</span>
            </h1>
            <p className="mt-7 text-[17px] lg:text-[18px] leading-relaxed text-white/75 max-w-[54ch] animate-rise [animation-delay:160ms]">
              A wholesale gemstone supply network for jewelry retailers. Sapphire and ruby suppliers in Sri Lanka list stones in one standard format, we review every listing, and you buy wholesale through a portal or API with reservations that cannot double-book.
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3 animate-rise [animation-delay:240ms]">
              <Link href="/sapphires" className="btn-primary">Explore gemstones <span aria-hidden>→</span></Link>
              <Link href="/apply/retailer" className="btn-secondary">Become a retail partner</Link>
            </div>
            <p className="mt-6 text-[14px] text-white/60 animate-rise [animation-delay:300ms]">
              Supplier in Sri Lanka? <Link href="/for-suppliers" className="text-goldl underline underline-offset-4 decoration-goldl/40 hover:decoration-goldl">See how listing works</Link>.
            </p>
          </div>
          <div className="animate-rise [animation-delay:360ms]">
            <SpecimenTicket gem={hero} />
          </div>
        </div>
      </section>

      {/* Glass search bar overlapping the hero */}
      <div className="relative z-10 -mt-24 lg:-mt-28 max-w-marketing mx-auto px-5 lg:px-8">
        <QuickSearch shapes={shapes} treatments={treatments} />
        <dl className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
          {highlights.map((h) => (
            <div key={h.k} className="glass px-5 py-4">
              <dt className="kicker">{h.k}</dt>
              <dd className="mt-1.5 font-display text-[21px] leading-tight text-white">{h.v}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Process */}
      <section className="max-w-marketing mx-auto px-5 lg:px-8 pt-28 pb-10">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div>
            <p className="eyebrow">How it works</p>
            <h2 className="mt-5 font-display font-medium text-[34px] lg:text-[48px] leading-[1.06] text-white max-w-[22ch]">From a supplier's spreadsheet to a stone on your bench, <span className="hl">in four checked steps.</span></h2>
          </div>
          <Link href="/for-retailers" className="btn-secondary btn-sm">How retail access works</Link>
        </div>
        <ol className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <li key={s.n} className="glass glass-hover p-7">
              <span className="font-display text-[46px] leading-none hl tnum">{"0" + s.n}</span>
              <h3 className="mt-6 text-[17px] font-semibold leading-snug text-white">{s.title}</h3>
              <p className="mt-2.5 text-[15px] leading-relaxed text-white/60">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Recent listings */}
      <section className="max-w-marketing mx-auto px-5 lg:px-8 py-20">
        <div className="flex items-end justify-between gap-6 flex-wrap">
          <div>
            <p className="eyebrow">Inventory</p>
            <h2 className="mt-5 font-display font-medium text-[34px] lg:text-[48px] leading-tight text-white">Recently reviewed stones</h2>
            <p className="mt-3 text-white/60 max-w-[52ch]">Prices are shown to approved trade accounts. Every listing here has five photos, a video, and a checked data row.</p>
          </div>
          <Link href="/sapphires" className="btn-secondary btn-sm">View all sapphires</Link>
        </div>
        {featured.length ? (
          <div className="gem-grid mt-10">{featured.map((g) => <GemCard key={g.id} gem={g} />)}</div>
        ) : (
          <div className="mt-10 glass p-10 text-center text-white/60">Approved inventory will appear here after the first supplier feeds are reviewed.</div>
        )}
      </section>

      {/* What is and isn't claimed */}
      <section className="max-w-marketing mx-auto px-5 lg:px-8 py-10">
        <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr] items-stretch">
          <div className="relative min-h-[380px] rounded-xl overflow-hidden border border-white/10 group">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/hero/rough-to-cut.webp" alt="A rough Ceylon sapphire crystal beside a faceted oval blue sapphire" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-[2000ms] group-hover:scale-[1.03]" />
            <div aria-hidden className="absolute inset-0 bg-[linear-gradient(0deg,rgba(6,10,19,0.85),transparent_55%)]" />
            <div className="absolute left-6 right-6 bottom-6 glass p-5">
              <p className="kicker text-goldl/80">Evidence first</p>
              <p className="mt-2 font-display text-[24px] leading-snug text-white">Every claim is labelled by what supports it: the supplier's word, or a laboratory document.</p>
            </div>
          </div>
          <div className="grid gap-4">
            <Trust n="01" title="Supplier-declared vs documented" body="Origin and treatment are labelled by their evidence. A stone is only shown as lab-documented when a certificate is attached to the listing and checked during review." />
            <Trust n="02" title="Stock that cannot be sold twice" body="Reservations use an atomic database transition. Two retailers cannot hold the same single stone, even if the supplier's sheet is an hour behind." />
            <Trust n="03" title="One trade price per stone" body="Approved retailers see a single price for their account on every stone, the same in the portal, the API and exports. Prices are never shown to the public." />
          </div>
        </div>
      </section>

      {/* Ceylon colour band */}
      <section className="relative isolate my-16 overflow-hidden border-y border-white/[0.07]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hero/sapphire-spectrum.webp" alt="Sri Lankan sapphires in blue, pink, padparadscha, yellow, violet and teal" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-70" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(6,10,19,0.95)_0%,rgba(6,10,19,0.75)_45%,rgba(6,10,19,0.15)_100%)]" />
        <div className="max-w-marketing mx-auto px-5 lg:px-8 py-24 lg:py-32">
          <div className="max-w-[560px]">
            <p className="eyebrow">Ceylon sapphires</p>
            <h2 className="mt-5 font-display font-medium text-[34px] lg:text-[50px] leading-[1.05] text-white">Blue, padparadscha, yellow and pink, <span className="hl">from one island.</span></h2>
            <p className="mt-5 text-[16px] leading-relaxed text-white/70">Sri Lankan production is known for blue in light to medium tones, padparadscha in pink-orange, yellow, and a range of pinks and purples. Each listing carries the supplier's own colour description, five photos and a video, so you can judge saturation and windowing yourself.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/ceylon-sapphires" className="btn-primary">Ceylon sapphires</Link>
              <Link href="/unheated-sapphires" className="btn-secondary">Unheated sapphires</Link>
            </div>
          </div>
        </div>
      </section>

      {/* Supplier keywords */}
      <section className="max-w-marketing mx-auto px-5 lg:px-8 py-12">
        <p className="eyebrow">Sourcing guides</p>
        <h2 className="mt-5 font-display font-medium text-[34px] lg:text-[44px] leading-tight text-white max-w-[24ch]">Sapphire and ruby supplier in Sri Lanka, built for the trade</h2>
        <p className="mt-4 text-white/60 max-w-[70ch]">{supplierIntro}</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {supplierLinks.map((s) => (
            <Link key={s.href} href={s.href} className="group glass glass-hover p-7 flex flex-col gap-4 no-underline">
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-display text-[24px] leading-tight text-white">{s.title}</h3>
                <span className="circ !w-9 !h-9" aria-hidden>→</span>
              </div>
              <p className="text-[14.5px] leading-relaxed text-white/60">{s.body}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-marketing mx-auto px-5 lg:px-8 py-12 grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <p className="eyebrow">Questions</p>
          <h2 className="mt-5 font-display font-medium text-[34px] lg:text-[44px] leading-tight text-white">Questions buyers ask a gemstone supplier</h2>
          <p className="mt-4 text-white/60">Anything else, write to <a href={"mailto:" + brand.supportEmail} className="text-goldl underline underline-offset-4">{brand.supportEmail}</a>.</p>
        </div>
        <div className="faq grid gap-3">
          {faqs.map((f) => (
            <details key={f.q} className="glass px-6 py-5">
              <summary className="font-medium text-[16.5px] text-white">{f.q}</summary>
              <p className="mt-3 text-white/65 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Dual audience */}
      <section className="max-w-marketing mx-auto px-5 lg:px-8 pt-8 grid gap-5 lg:grid-cols-2">
        <Audience img="/hero/jeweler-bench.webp" eyebrow="Retailers" title="For retailers and e-commerce jewelers" body="Browse a reviewed catalog, list stones on your own site through the API, and reserve with a single request. Keys are scoped and revocable; webhooks tell you when a supplier confirms.">
          <Link href="/for-retailers" className="btn-primary btn-sm">How retail access works</Link>
          <Link href="/gemstone-api" className="btn-secondary btn-sm">Read the API docs</Link>
        </Audience>
        <Audience img="/hero/gem-mining.webp" eyebrow="Suppliers" title="For gemstone suppliers" body="Keep selling through your own channels. List your stones once, reach approved retailers abroad, and confirm every reservation before anything is committed.">
          <Link href="/for-suppliers" className="btn-primary btn-sm">Supplier onboarding</Link>
          <a href="/downloads/inventory-template.xlsx" className="btn-secondary btn-sm">Download the template</a>
        </Audience>
      </section>
    </MarketingShell>
  );
}

function Trust({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <div className="glass p-7 flex gap-5">
      <span className="font-display text-[30px] leading-none hl tnum">{n}</span>
      <div>
        <h3 className="text-[17px] font-semibold text-white">{title}</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-white/60">{body}</p>
      </div>
    </div>
  );
}

function Audience({ img, eyebrow, title, body, children }: { img: string; eyebrow: string; title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="relative isolate overflow-hidden rounded-xl border border-white/10 p-8 lg:p-10 min-h-[420px] flex flex-col justify-end group">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img} alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-[2000ms] group-hover:scale-[1.04]" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(6,10,19,0.96)_10%,rgba(6,10,19,0.55)_60%,rgba(6,10,19,0.25)_100%)]" />
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-4 font-display font-medium text-[30px] lg:text-[36px] leading-tight text-white">{title}</h2>
      <p className="mt-3 text-white/70 max-w-[52ch]">{body}</p>
      <div className="mt-7 flex gap-3 flex-wrap">{children}</div>
    </div>
  );
}
