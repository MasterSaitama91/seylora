import Link from "next/link";
import type { ReactNode } from "react";
import { MarketingShell } from "./Shell";
import { PageIntro, Section, breadcrumbLd } from "./Editorial";
import { Catalog } from "./Catalog";
import { ColorStrip } from "./ColorPage";
import { ShapeStrip, CaratStrip } from "./FacetPage";
import { parseFilters } from "@/lib/catalog";
import type { Landing } from "@/content/landings";
import { brand } from "@/config/brand";

/** Inline links in content are written as [anchor](/path); only site-relative paths become links. */
function Rich({ text }: { text: string }) {
  const re = /\[([^\]]+)\]\((\/[^)\s]*)\)/g;
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(<Link key={m.index} href={m[2]}>{m[1]}</Link>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}
const plain = (t: string) => t.replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, "$1");

export function LandingPage({ landing, searchParams }: { landing: Landing; searchParams: Record<string, string | string[] | undefined> }) {
  const filters = { ...landing.filters, ...stripUndefined(parseFilters(searchParams)) };
  const ld = breadcrumbLd([{ name: "Home", url: brand.domain }, { name: landing.title, url: `${brand.domain}/${landing.slug}` }]);
  const faqs = landing.faqs ?? [];
  const faqLd = faqs.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: plain(f.a) } })),
      }
    : null;
  return (
    <MarketingShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      {faqLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />}
      <PageIntro title={landing.title} lede={plain(landing.lede)} crumbs={[[`/${landing.slug}`, landing.title]]} />
      {landing.lockType === "sapphire" && <Section className="pt-0 pb-6 space-y-3"><ColorStrip /><ShapeStrip /><CaratStrip /></Section>}
      <Section className="pt-0">
        <Catalog filters={filters} basePath={`/${landing.slug}`} lockType={landing.lockType} />
      </Section>
      <Section>
        <div className="grid gap-10 lg:grid-cols-[1fr_280px]">
          <article className="prose-editorial min-w-0">
            {landing.sections.map((s) => (
              <section key={s.h}>
                <h2>{s.h}</h2>
                {s.p.map((p, i) => <p key={i}><Rich text={p} /></p>)}
                {s.list && <ul>{s.list.map((li, i) => <li key={i}><Rich text={li} /></li>)}</ul>}
                {s.table && (
                  <div className="overflow-x-auto -mx-1 px-1">
                    <table>
                      <thead><tr>{s.table.head.map((h) => <th key={h} className="text-white font-semibold">{h}</th>)}</tr></thead>
                      <tbody>{s.table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j === 0 ? "text-white/90 font-medium" : undefined}><Rich text={c} /></td>)}</tr>)}</tbody>
                    </table>
                  </div>
                )}
              </section>
            ))}
            {faqs.length > 0 && (
              <section>
                <h2>Frequently asked questions</h2>
                {faqs.map((f) => (
                  <div key={f.q}>
                    <h3>{f.q}</h3>
                    <p><Rich text={f.a} /></p>
                  </div>
                ))}
              </section>
            )}
          </article>
          <aside className="glass p-6 h-fit lg:sticky lg:top-24">
            <h2 className="kicker !text-goldl/80 mb-4">Related</h2>
            <ul className="space-y-2 text-[15px]">{landing.related.map(([h, l]) => <li key={h}><Link href={h} className="text-white/80 hover:text-goldl underline underline-offset-4 decoration-white/20">{l}</Link></li>)}</ul>
          </aside>
        </div>
      </Section>
    </MarketingShell>
  );
}

function stripUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== false && v !== "")) as Partial<T>;
}
