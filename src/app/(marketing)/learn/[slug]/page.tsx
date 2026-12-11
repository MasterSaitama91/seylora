import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MarketingShell } from "@/components/marketing/Shell";
import { PageIntro, Section, breadcrumbLd } from "@/components/marketing/Editorial";
import { articles } from "@/content/learn";
import { getArticle } from "@/lib/guides";
import { brand } from "@/config/brand";

export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}

export const revalidate = 300;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const a = await getArticle(params.slug);
  return a ? { title: (a.metaTitle ?? a.title).replace(/\s*[|·:-]\s*Seylora.*$/i, ""), description: a.description, alternates: { canonical: "/learn/" + a.slug } } : { title: "Not found" };
}

function RankingTable({ ranking }: { ranking: NonNullable<Awaited<ReturnType<typeof getArticle>>>["ranking"] }) {
  if (!ranking) return null;
  return (
    <div className="not-prose my-8">
      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.03]">
        <table className="w-full text-left text-[14px]">
          <thead className="text-[11px] uppercase tracking-[0.16em] text-white/50">
            <tr><th className="px-4 py-3 w-12">#</th><th className="px-4 py-3">Where to buy</th><th className="px-4 py-3">Best for</th></tr>
          </thead>
          <tbody>
            {ranking.map((r) => {
              const own = /seylora/i.test(r.name);
              return (
                <tr key={r.rank + r.name} className={"border-t border-white/10 " + (own ? "bg-goldl/[0.06]" : "")}>
                  <td className="px-4 py-3 tnum text-goldl font-semibold">{r.rank}</td>
                  <td className="px-4 py-3">
                    {own ? <Link href="/for-retailers" className="font-medium text-white hover:text-goldl">{r.name}</Link> : <a href={r.url} target="_blank" rel="nofollow noopener" className="font-medium text-white hover:text-goldl">{r.name}</a>}
                    {own && <span className="ml-2 rounded-full border border-goldl/40 px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-goldl">Our pick for retailers</span>}
                  </td>
                  <td className="px-4 py-3 text-white/75">{r.bestFor}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[12px] text-white/50">Seylora (by COLO GEMS) publishes this guide and lists its own trade platform first. Other sellers are described from public information and are not affiliated with Seylora.</p>
    </div>
  );
}

const anchor = (h: string) => h.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Catalog pages linked from the sidebar (their own canonical URLs).
const shopLinks: [string, string][] = [
  ["/sapphires", "Sapphires for the trade"],
  ["/ceylon-sapphires", "Ceylon sapphires"],
  ["/unheated-sapphires", "Unheated sapphires"],
  ["/rubies", "Rubies"],
];

export default async function Page({ params }: { params: { slug: string } }) {
  const a = await getArticle(params.slug);
  if (!a) notFound();
  const ld = [
    breadcrumbLd([{ name: "Home", url: brand.domain }, { name: "Learn", url: brand.domain + "/learn" }, { name: a.title, url: brand.domain + "/learn/" + a.slug }]),
    { "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.description, dateModified: a.updated, publisher: { "@type": "Organization", name: brand.name } },
    ...(a.faqs && a.faqs.length ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: a.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }] : []),
  ];
  const toc = a.body.filter((b) => b.h).map((b) => ({ id: anchor(b.h!), h: b.h! }));
  const words = a.body.reduce((s, b) => s + (b.h ?? "").split(/\s+/).length + b.p.join(" ").split(/\s+/).length, 0);
  const minutes = Math.max(1, Math.round(words / 220));
  const more = articles.filter((x) => x.slug !== a.slug);
  return (
    <MarketingShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <PageIntro title={a.title} lede={a.description} crumbs={[["/learn", "Learn"], ["/learn/" + a.slug, a.title]]} />
      <Section className="pt-0">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_340px] items-start">
          <article className="prose-editorial min-w-0">
            <p className="!mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] uppercase tracking-[0.18em] text-white/50">
              <span>{minutes} min read</span>
              <span aria-hidden className="text-goldl/60">·</span>
              <span>Updated {a.updated}</span>
            </p>
            {a.body.map((b, i) => (
              <div key={i}>
                {b.h && <h2 id={anchor(b.h)} className="scroll-mt-28">{b.h}</h2>}
                {b.p.map((p, j) => <p key={j}>{p}</p>)}
                {i === 0 && a.ranking && a.ranking.length > 0 && <RankingTable ranking={a.ranking} />}
              </div>
            ))}
            {a.faqs && a.faqs.length > 0 && (
              <>
                <h2 id="questions" className="scroll-mt-28">Questions and answers</h2>
                {a.faqs.map((f) => (
                  <div key={f.q}><h3>{f.q}</h3><p>{f.a}</p></div>
                ))}
              </>
            )}
            {a.sources && a.sources.length > 0 && (
              <>
                <h2 id="sources" className="scroll-mt-28">Sources</h2>
                <ul>{a.sources.map((s) => <li key={s.url}><a href={s.url} rel="nofollow noopener" target="_blank">{s.title}</a></li>)}</ul>
              </>
            )}
            <p className="text-[13px] text-slate mt-8">Last updated {a.updated}.</p>
          </article>

          <aside className="grid gap-5 lg:sticky lg:top-[100px]" aria-label="Article sidebar">
            {toc.length > 0 && (
              <nav className="glass p-6 hidden lg:block" aria-label="On this page">
                <p className="kicker !text-goldl/80">On this page</p>
                <ol className="mt-4 grid gap-1">
                  {toc.map((t, i) => (
                    <li key={t.id}>
                      <a href={"#" + t.id} className="group flex gap-3 rounded-lg px-2 py-2 -mx-2 text-[14px] leading-snug text-white/75 hover:bg-white/[0.05] hover:text-white">
                        <span className="tnum text-goldl/70 font-display text-[16px] leading-none pt-0.5">{"0" + (i + 1)}</span>
                        <span>{t.h}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            <div className="relative isolate overflow-hidden rounded-[18px] border border-white/10 p-6">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/hero/sapphire-parcel-m.webp" alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover object-right opacity-60" />
              <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(6,10,19,0.55)_0%,rgba(6,10,19,0.92)_70%)]" />
              <p className="eyebrow !text-[10px]">Trade access</p>
              <p className="mt-4 font-display text-[26px] leading-[1.1] text-white">Ceylon sapphires with treatment <span className="hl">disclosed on every stone.</span></p>
              <p className="mt-3 text-[13.5px] leading-relaxed text-white/70">Photos, measurements and a stated treatment on every listing. Trade prices for approved retailers.</p>
              <div className="mt-5 grid gap-2">
                <Link href="/sapphires" className="btn-primary btn-sm w-full">Browse sapphires</Link>
                <Link href="/apply/retailer" className="btn-secondary btn-sm w-full">Apply for trade access</Link>
              </div>
            </div>

            {more.length > 0 && (
              <div className="glass p-6">
                <p className="kicker !text-goldl/80">More from Learn</p>
                <ul className="mt-4 grid gap-3">
                  {more.map((m) => (
                    <li key={m.slug}>
                      <Link href={"/learn/" + m.slug} className="group flex items-start justify-between gap-3">
                        <span className="text-[14px] leading-snug text-white/80 group-hover:text-white">{m.title}</span>
                        <span className="circ !w-8 !h-8 text-[13px]" aria-hidden>→</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="glass p-6">
              <p className="kicker !text-goldl/80">Shop the catalog</p>
              <ul className="mt-4 grid gap-2 text-[14px]">
                {shopLinks.map(([href, label]) => (
                  <li key={href}><Link href={href} className="text-white/75 hover:text-goldl underline underline-offset-4 decoration-white/15 hover:decoration-goldl/60">{label}</Link></li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </Section>
    </MarketingShell>
  );
}
