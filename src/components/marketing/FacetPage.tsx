import Link from "next/link";
import { MarketingShell } from "./Shell";
import { PageIntro, Section, breadcrumbLd } from "./Editorial";
import { Catalog } from "./Catalog";
import { Swatch } from "./Swatch";
import { ShapeIcon } from "./ShapeIcon";
import { resolveFaqs } from "./ColorPage";
import { COLORS, listGemstones, parseFilters, shapeLabel, treatmentLabel, gemTitle } from "@/lib/catalog";
import { facetScope, getNavData, stoneStats, type StoneStats } from "@/lib/nav";
import { COLOR_PAGES } from "@/content/colors";
import type { FacetPageDef } from "@/content/facets";
import { heroFor } from "@/config/heroes";
import { brand } from "@/config/brand";

const ct = (n: number) => (n ? n.toFixed(2) : "0");
const colorName = (k: string) => (COLORS.find((c) => c.key === k)?.label ?? k).toLowerCase();

function stockSentence(page: FacetPageDef, s: StoneStats) {
  if (!s.count) return `No ${page.plural} are listed at this moment. New stones are added as suppliers list them; apply for trade access to hear when they arrive.`;
  const heated = s.treatments.find(([t]) => t === "HEATED")?.[1] ?? 0;
  const unheated = s.treatments.find(([t]) => t === "UNHEATED")?.[1] ?? 0;
  const one = s.count === 1;
  const colors = s.colors.slice(0, 3).map(([c]) => colorName(c)).join(", ");
  const shapes = s.shapes.slice(0, 3).map(([sh]) => shapeLabel(sh).toLowerCase()).join(", ");
  const parts = [
    `Right now the catalog holds ${s.count} ${one ? page.name.toLowerCase() : page.plural}${one ? ` of ${ct(s.min)} ct` : `, from ${ct(s.min)} to ${ct(s.max)} ct`}, and ${s.available} ${s.available === 1 ? "is" : "are"} available to reserve.`,
    colors ? `${one ? "Its color is" : "The most common colors are"} ${colors}.` : "",
    page.kind === "carat" && shapes ? (one ? `It is cut as ${/^[aeiou]/.test(shapes) ? "an" : "a"} ${shapes}.` : `The most common shapes are ${shapes}.`) : "",
    heated || unheated ? `By the suppliers' own statements, ${heated} ${heated === 1 ? "is" : "are"} heated and ${unheated} unheated${s.certified ? `, and ${s.certified} ${s.certified === 1 ? "has" : "have"} a laboratory report attached` : ""}.` : "",
    s.video ? `${s.video} ${s.video === 1 ? "listing includes" : "listings include"} a video.` : "",
  ];
  return parts.filter(Boolean).join(" ");
}

function Badge({ page, size = 30 }: { page: FacetPageDef; size?: number }) {
  if (page.kind === "shape") return <span className="grid place-items-center rounded-full bg-white/[0.06] text-goldl" style={{ width: size, height: size }}><ShapeIcon shape={page.key} size={Math.round(size * 0.72)} /></span>;
  return <span className="grid place-items-center rounded-full bg-goldl/15 text-goldl font-medium tnum" style={{ width: size, height: size, fontSize: size * 0.34 }}>{page.navName.replace(/ ct.*$/, "")}</span>;
}

export async function FacetPage({ page, searchParams }: { page: FacetPageDef; searchParams: Record<string, string | string[] | undefined> }) {
  const scope = facetScope(page);
  const [stats, nav, top] = await Promise.all([stoneStats(scope), getNavData().catch(() => null), listGemstones({ ...scope, perPage: 12 })]);
  const faqs = resolveFaqs(page, stats);
  const url = `${brand.domain}/${page.slug}`;
  const ld = [
    breadcrumbLd([{ name: "Home", url: brand.domain }, { name: "Sapphires", url: `${brand.domain}/sapphires` }, { name: page.h1, url }]),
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
  const siblings = ((page.kind === "shape" ? nav?.shapes : nav?.carats) ?? []).filter((x) => x.slug !== page.slug);
  const filters = parseFilters(searchParams);
  const colorPage = (k: string) => COLOR_PAGES.find((c) => c.key === k);

  return (
    <MarketingShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <PageIntro title={page.h1} lede={page.lede} crumbs={[["/sapphires", "Sapphires"], [`/${page.slug}`, page.h1]]} image={heroFor("/sapphires")}>
        <span className="flex items-center gap-3 rounded-full border border-white/12 bg-white/[0.06] backdrop-blur pl-1.5 pr-4 py-1.5">
          <Badge page={page} />
          <span className="text-[13.5px] text-white/85 tnum">{stats.count ? `${stats.count} listed · ${ct(stats.min)} to ${ct(stats.max)} ct` : "Sourcing now"}</span>
        </span>
        {stats.video > 0 && <Link href={`/${page.slug}?video=1`} className="btn-quiet btn-sm">{stats.video} with video</Link>}
        <Link href="/apply/retailer" className="btn-primary btn-sm">Trade access</Link>
      </PageIntro>

      {siblings.length > 0 && (
        <Section className="pt-0 pb-6">
          <nav aria-label={page.kind === "shape" ? "Other sapphire shapes" : "Other carat weights"} className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            {siblings.map((x) => (
              <Link key={x.slug} href={`/${x.slug}`} className="shrink-0 flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] pl-2 pr-3.5 py-1.5 text-[13px] text-white/75 hover:text-white hover:border-goldl/40">
                {x.shape && <ShapeIcon shape={x.shape} size={20} className="text-goldl/80" />} {x.name} <span className="text-white/40 tnum">{x.count}</span>
              </Link>
            ))}
          </nav>
        </Section>
      )}

      <Section className="pt-0">
        <Catalog filters={filters} basePath={`/${page.slug}`} lockType="sapphire" lockShapes={page.shapes} lockCarat={page.carat} />
      </Section>

      <Section>
        <div className="grid gap-12 lg:grid-cols-[1fr_300px]">
          <article className="prose-editorial">
            <h2>{page.h1} at a glance</h2>
            <div className="not-prose panel overflow-hidden my-6">
              <table className="table">
                <tbody>
                  {page.facts.map(([k, v]) => (
                    <tr key={k}><th scope="row" className="w-[34%] text-slate font-normal text-left">{k}</th><td>{v}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h2>What is listed right now</h2>
            <p>{stockSentence(page, stats)}</p>
            {stats.colors.length > 0 && (
              <p>
                By color:{" "}
                {stats.colors.slice(0, 6).map(([c, n], i) => (
                  <span key={c}>{i > 0 && ", "}<Link href={`/${page.slug}?color=${encodeURIComponent(c)}`}>{COLORS.find((x) => x.key === c)?.label ?? c}</Link> ({n})</span>
                ))}
                .
              </p>
            )}
            {page.kind === "carat" && stats.shapes.length > 0 && (
              <p>
                By shape:{" "}
                {stats.shapes.slice(0, 6).map(([sh, n], i) => (
                  <span key={sh}>{i > 0 && ", "}<Link href={`/${page.slug}?shape=${encodeURIComponent(sh)}`}>{shapeLabel(sh)}</Link> ({n})</span>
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
            {stats.colors.length > 0 && (
              <div className="glass p-6">
                <h2 className="kicker !text-goldl/80 mb-4">By color</h2>
                <ul className="space-y-2.5 text-[14px]">
                  {stats.colors.map(([c, n]) => {
                    const cp = colorPage(c);
                    return (
                      <li key={c} className="flex items-center justify-between gap-3">
                        <Link href={`/${page.slug}?color=${encodeURIComponent(c)}`} className="flex items-center gap-2.5 text-white/80 hover:text-goldl">
                          {cp && <Swatch tones={cp.tones} colorKey={cp.key} size={22} />}
                          {COLORS.find((x) => x.key === c)?.label ?? c}
                        </Link>
                        <span className="text-white/45 tnum">{n}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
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
                <Link href="/contact?topic=retailer" className="btn-quiet btn-sm">Ask a question</Link>
              </div>
            </div>
          </aside>
        </div>
      </Section>
    </MarketingShell>
  );
}

/** Row of sapphire shape pages with stock (internal links for collection pages). */
export async function ShapeStrip({ current }: { current?: string }) {
  const nav = await getNavData().catch(() => null);
  const items = (nav?.shapes ?? []).filter((s) => s.slug !== current);
  if (!items.length) return null;
  return (
    <nav aria-label="Sapphires by shape" className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
      <span className="shrink-0 self-center kicker !text-white/45 mr-1">By shape</span>
      {items.map((s) => (
        <Link key={s.slug} href={`/${s.slug}`} className="shrink-0 flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] pl-2 pr-3.5 py-1.5 text-[13px] text-white/75 hover:text-white hover:border-goldl/40">
          <ShapeIcon shape={s.shape ?? s.key} size={20} className="text-goldl/80" /> {s.name} <span className="text-white/40 tnum">{s.count}</span>
        </Link>
      ))}
    </nav>
  );
}

/** Row of carat weight pages with stock. */
export async function CaratStrip({ current }: { current?: string }) {
  const nav = await getNavData().catch(() => null);
  const items = (nav?.carats ?? []).filter((s) => s.slug !== current);
  if (!items.length) return null;
  return (
    <nav aria-label="Sapphires by carat weight" className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
      <span className="shrink-0 self-center kicker !text-white/45 mr-1">By carat</span>
      {items.map((s) => (
        <Link key={s.slug} href={`/${s.slug}`} className="shrink-0 flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-[13px] text-white/75 hover:text-white hover:border-goldl/40 tnum">
          {s.name} <span className="text-white/40">{s.count}</span>
        </Link>
      ))}
    </nav>
  );
}
