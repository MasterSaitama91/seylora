import Link from "next/link";
import { MarketingShell } from "./Shell";
import { PageIntro, Section, breadcrumbLd } from "./Editorial";
import { Catalog } from "./Catalog";
import { Swatch, colorImage } from "./Swatch";
import { cap, listGemstones, parseFilters, treatmentLabel, gemTitle } from "@/lib/catalog";
import { colorStats, getNavData, type ColorStats } from "@/lib/nav";
import type { ColorPageDef } from "@/content/colors";
import { heroFor } from "@/config/heroes";
import { brand } from "@/config/brand";

const ct = (n: number) => (n ? n.toFixed(2) : "0");

/** FAQ answers with {count}/{min}/{max} are filled from live stock; they are dropped while nothing is listed. */
export function resolveFaqs(page: { faqs: { q: string; a: string }[] }, s: { count: number; min: number; max: number }) {
  return page.faqs
    .filter((f) => s.count > 0 || !/\{(count|min|max)\}/.test(f.a))
    .map((f) => ({ q: f.q, a: f.a.replace("{count}", String(s.count)).replace("{min}", ct(s.min)).replace("{max}", ct(s.max)) }));
}

function stockSentence(page: ColorPageDef, s: ColorStats) {
  if (!s.count) return `No ${page.plural} are listed at this moment. New stones are added as suppliers list them; apply for trade access to hear when they arrive.`;
  const heated = s.treatments.find(([t]) => t === "HEATED")?.[1] ?? 0;
  const unheated = s.treatments.find(([t]) => t === "UNHEATED")?.[1] ?? 0;
  const shapes = s.shapes.slice(0, 3).map(([sh]) => sh).join(", ");
  const parts = [
    `Right now the catalog holds ${s.count} ${s.count === 1 ? page.name.toLowerCase() : page.plural}, from ${ct(s.min)} to ${ct(s.max)} ct, and ${s.available} ${s.available === 1 ? "is" : "are"} available to reserve.`,
    shapes ? `The most common shapes are ${shapes}.` : "",
    heated || unheated ? `By the suppliers' own statements, ${heated} ${heated === 1 ? "is" : "are"} heated and ${unheated} unheated${s.certified ? `, and ${s.certified} ${s.certified === 1 ? "has" : "have"} a laboratory report attached` : ""}.` : "",
    s.video ? `${s.video} ${s.video === 1 ? "listing includes" : "listings include"} a video.` : "",
  ];
  return parts.filter(Boolean).join(" ");
}

export async function ColorPage({ page, searchParams }: { page: ColorPageDef; searchParams: Record<string, string | string[] | undefined> }) {
  const [stats, nav, top] = await Promise.all([
    colorStats(page.key),
    getNavData().catch(() => null),
    listGemstones({ type: "sapphire", color: page.key, perPage: 12 }),
  ]);
  const faqs = resolveFaqs(page, stats);
  const url = `${brand.domain}/${page.slug}`;
  const ld = [
    breadcrumbLd([{ name: "Home", url: brand.domain }, { name: "Sapphires", url: `${brand.domain}/sapphires` }, { name: page.name, url }]),
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: page.h1,
      description: page.description,
      url,
      about: { "@type": "Thing", name: page.name },
      mainEntity: { "@type": "ItemList", numberOfItems: stats.count, itemListElement: top.items.map((g, i) => ({ "@type": "ListItem", position: i + 1, url: `${brand.domain}/sapphires/${g.slug}`, name: gemTitle(g, true) })) },
    },
    ...(faqs.length ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }] : []),
  ];
  const others = (nav?.colors ?? []).filter((c) => c.slug !== page.slug);
  const filters = { ...parseFilters(searchParams), color: page.key };

  return (
    <MarketingShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <PageIntro title={page.h1} lede={page.lede} crumbs={[["/sapphires", "Sapphires"], [`/${page.slug}`, page.name]]} image={heroFor("/sapphires")}>
        <span className="flex items-center gap-3 rounded-full border border-white/12 bg-white/[0.06] backdrop-blur pl-1.5 pr-4 py-1.5">
          <Swatch tones={page.tones} colorKey={page.key} size={30} />
          <span className="text-[13.5px] text-white/85 tnum">{stats.count ? `${stats.count} listed · ${ct(stats.min)} to ${ct(stats.max)} ct` : "Sourcing now"}</span>
        </span>
        {stats.video > 0 && <Link href={`/${page.slug}?video=1`} className="btn-quiet btn-sm">{stats.video} with video</Link>}
        <Link href="/apply/retailer" className="btn-primary btn-sm">Trade access</Link>
      </PageIntro>

      {others.length > 0 && (
        <Section className="pt-0 pb-6">
          <nav aria-label="Other sapphire colors" className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {others.map((c) => (
              <Link key={c.slug} href={`/${c.slug}`} className="shrink-0 flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] pl-1.5 pr-3.5 py-1.5 text-[13px] text-white/75 hover:text-white hover:border-goldl/40">
                <Swatch tones={c.tones} colorKey={c.key} size={22} /> {c.name}
              </Link>
            ))}
          </nav>
        </Section>
      )}

      <Section className="pt-0">
        <Catalog filters={filters} basePath={`/${page.slug}`} lockType="sapphire" lockColor={page.key} />
      </Section>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[1fr_300px]">
          <article className="prose-editorial">
            <h2>{page.name} at a glance</h2>
            <div className={"not-prose my-6 grid gap-5 items-start " + (colorImage(page.key, true) ? "sm:grid-cols-[1fr_190px]" : "")}>
              <div className="panel overflow-hidden">
                <table className="table">
                  <tbody>
                    {page.facts.map(([k, v]) => (
                      <tr key={k}><th scope="row" className="w-[34%] text-slate font-normal text-left">{k}</th><td>{v}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {colorImage(page.key, true) && (
                <figure className="m-0 sm:order-none order-first">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={colorImage(page.key, true)} alt={`Reference image of a round ${page.name.toLowerCase()}`} width={190} height={190} loading="lazy" className="w-[150px] sm:w-full h-auto rounded-full bg-black shadow-[0_24px_60px_-28px_rgba(0,0,0,0.9)] ring-1 ring-white/10" />
                  <figcaption className="mt-3 text-[12px] leading-snug text-white/45">Color reference image. Each listing shows the supplier&apos;s own photos of that stone.</figcaption>
                </figure>
              )}
            </div>
            <h2>What is listed right now</h2>
            <p>{stockSentence(page, stats)}</p>
            {stats.shapes.length > 0 && (
              <p>
                Jump to a shape:{" "}
                {stats.shapes.slice(0, 5).map(([sh, n], i) => (
                  <span key={sh}>{i > 0 && ", "}<Link href={`/${page.slug}?shape=${encodeURIComponent(sh ?? "")}`}>{cap(sh)}</Link> ({n})</span>
                ))}
                .
              </p>
            )}
            {page.sections.map((s) => (
              <div key={s.h}>
                <h2>{s.h}</h2>
                {s.p.map((p, i) => <p key={i}>{p}</p>)}
              </div>
            ))}
            {faqs.length > 0 && (
              <>
                <h2>Questions buyers ask</h2>
                {faqs.map((f) => (
                  <div key={f.q}>
                    <h3>{f.q}</h3>
                    <p>{f.a}</p>
                  </div>
                ))}
              </>
            )}
          </article>
          <aside className="space-y-4 lg:sticky lg:top-24 h-fit">
            <div className="glass p-6">
              <h2 className="kicker !text-goldl/80 mb-4">Related</h2>
              <ul className="space-y-2 text-[15px]">
                {page.related.map(([h, l]) => <li key={h}><Link href={h} className="text-white/80 hover:text-goldl underline underline-offset-4 decoration-white/20">{l}</Link></li>)}
              </ul>
            </div>
            {stats.treatments.length > 0 && (
              <div className="glass p-6">
                <h2 className="kicker !text-goldl/80 mb-4">By treatment</h2>
                <ul className="space-y-2 text-[14px]">
                  {stats.treatments.map(([t, n]) => (
                    <li key={t} className="flex justify-between gap-3"><Link href={`/${page.slug}?treatment=${t}`} className="text-white/80 hover:text-goldl">{treatmentLabel[t] ?? t}</Link><span className="text-white/45 tnum">{n}</span></li>
                  ))}
                </ul>
                <p className="mt-4 text-[12.5px] text-white/45 leading-relaxed">As stated by suppliers. Stones with a laboratory report show the report on the listing.</p>
              </div>
            )}
            <div className="glass p-6">
              <p className="text-[14px] text-white/75 leading-relaxed">Trade prices are visible to approved jewelry retailers.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/apply/retailer" className="btn-primary btn-sm">Apply</Link>
                <Link href={`/contact?topic=retailer`} className="btn-quiet btn-sm">Ask a question</Link>
              </div>
            </div>
          </aside>
        </div>
      </Section>
    </MarketingShell>
  );
}

/** Swatch row of sapphire colors for collection pages (internal links to every color page with stock). */
export async function ColorStrip({ current }: { current?: string }) {
  const nav = await getNavData().catch(() => null);
  const colors = (nav?.colors ?? []).filter((c) => c.slug !== current);
  if (!colors.length) return null;
  return (
    <nav aria-label="Sapphires by color" className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
      <span className="shrink-0 self-center kicker !text-white/45 mr-1">By color</span>
      {colors.map((c) => (
        <Link key={c.slug} href={`/${c.slug}`} className="shrink-0 flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] pl-1.5 pr-3.5 py-1.5 text-[13px] text-white/75 hover:text-white hover:border-goldl/40">
          <Swatch tones={c.tones} colorKey={c.key} size={22} /> {c.name} <span className="text-white/40 tnum">{c.count}</span>
        </Link>
      ))}
    </nav>
  );
}
