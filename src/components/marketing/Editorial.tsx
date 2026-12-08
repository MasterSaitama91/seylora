import Link from "next/link";
import { heroFor, heroSrc, heroSrcMobile } from "@/config/heroes";

/** Full-bleed image hero used by every marketing page (art picked from the first breadcrumb path). */
export function PageIntro({ title, lede, crumbs, image, children }: { title: string; lede: string; crumbs?: [string, string][]; image?: string; children?: React.ReactNode }) {
  const art = image ?? heroFor(crumbs && crumbs.length ? crumbs[0][0] : "/");
  return (
    <section className="relative isolate -mt-[76px] overflow-hidden">
      <div className="hero-img" aria-hidden>
        <picture>
          <source media="(max-width: 767px)" srcSet={heroSrcMobile(art)} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={heroSrc(art)} alt="" className="animate-kb" decoding="async" />
        </picture>
      </div>
      <div className="hero-shade" aria-hidden />
      <div className="max-w-marketing mx-auto px-5 lg:px-8 pt-[150px] pb-16 lg:pt-[200px] lg:pb-24">
        {crumbs && (
          <nav aria-label="Breadcrumb" className="mb-6 text-[11px] uppercase tracking-[0.2em] text-white/55">
            <ol className="flex flex-wrap items-center gap-2">
              <li><Link href="/" className="hover:text-goldl">Home</Link></li>
              {crumbs.map(([href, label], i) => (
                <li key={href} className="flex items-center gap-2">
                  <span aria-hidden className="text-goldl/60">/</span>
                  {i === crumbs.length - 1 ? <span className="text-white/85">{label}</span> : <Link href={href} className="hover:text-goldl">{label}</Link>}
                </li>
              ))}
            </ol>
          </nav>
        )}
        <h1 className="font-display font-medium text-[40px] sm:text-[52px] lg:text-[66px] leading-[1.03] tracking-[-0.01em] max-w-[18ch] text-white animate-rise">{title}</h1>
        <p className="mt-6 text-[17px] lg:text-[18px] leading-relaxed text-white/75 max-w-[60ch] animate-rise [animation-delay:120ms]">{lede}</p>
        {children && <div className="mt-9 flex flex-wrap items-center gap-3 animate-rise [animation-delay:220ms]">{children}</div>}
      </div>
    </section>
  );
}

export function Section({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={"max-w-marketing mx-auto px-5 lg:px-8 py-12 " + className}>{children}</section>;
}

export function breadcrumbLd(items: { name: string; url: string }[]) {
  return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: it.url })) };
}
