import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/Shell";
import { PageIntro, Section } from "@/components/marketing/Editorial";
import { searchSite } from "@/lib/search";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true }, alternates: { canonical: "/search" } };

/** Full results page for the header search (used when JavaScript is off or Enter is pressed without a selection). */
export default async function Page({ searchParams }: { searchParams: { q?: string } }) {
  const q = (searchParams.q ?? "").trim().slice(0, 120);
  const res = q.length >= 2 ? await searchSite(q) : null;
  return (
    <MarketingShell>
      <PageIntro title={q ? `Results for "${q}"` : "Search"} lede="Search by color, carat weight, shape, treatment, listing ID or topic." crumbs={[["/search", "Search"]]}>
        <form action="/search" method="get" className="flex w-full max-w-[560px] gap-2">
          <input name="q" defaultValue={q} placeholder="e.g. 2 ct blue oval unheated" aria-label="Search" className="field h-12 flex-1" />
          <button type="submit" className="btn-primary">Search</button>
        </form>
      </PageIntro>
      <Section className="pt-0">
        {!res && <p className="text-slate">Type at least two characters.</p>}
        {res && (
          <div className="grid gap-10 lg:grid-cols-[1fr_340px]">
            <div>
              {res.labels.length > 0 && <p className="text-[14px] text-slate mb-4">Understood as: {res.labels.join(", ")}</p>}
              {res.catalog && <Link href={res.catalog.href} className="btn-secondary mb-6 inline-flex">{res.catalog.label}</Link>}
              {res.stones.length === 0 && <p className="text-slate">No stones matched. Try a color, a carat weight or a shape.</p>}
              <ul className="grid gap-3">
                {res.stones.map((s) => (
                  <li key={s.href}>
                    <Link href={s.href} className="panel p-3 flex items-center gap-4 glass-hover">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {s.img ? <img src={s.img} alt="" className="h-16 w-16 rounded-lg object-cover" loading="lazy" /> : <span className="h-16 w-16 rounded-lg bg-white/5" />}
                      <span className="flex-1 min-w-0"><span className="block text-white">{s.title}</span><span className="block text-[13px] text-slate truncate">{s.sub}</span></span>
                      <span className={s.status === "Available" ? "status-ok" : "status-neutral"}>{s.status}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <aside>
              <h2 className="kicker !text-goldl/80 mb-3">Pages and guides</h2>
              {res.pages.length === 0 ? <p className="text-slate text-[14px]">No pages matched.</p> : (
                <ul className="space-y-3">
                  {res.pages.map((p) => <li key={p.href}><Link href={p.href} className="block glass p-4 hover:border-goldl/40"><span className="block text-white">{p.title}</span><span className="block text-[13px] text-slate">{p.desc}</span></Link></li>)}
                </ul>
              )}
            </aside>
          </div>
        )}
      </Section>
    </MarketingShell>
  );
}
