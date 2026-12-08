"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Swatch } from "./Swatch";
import { ShapeIcon } from "./ShapeIcon";
import type { NavData } from "@/lib/nav";

type MenuKey = "gems" | "suppliers" | "retailers";
type L = { href: string; title: string; meta?: string };

const SUPPLIER_LINKS: L[] = [
  { href: "/for-suppliers", title: "Sell your gemstones", meta: "How it works for suppliers" },
  { href: "/apply/supplier", title: "Apply as a supplier", meta: "Every application is reviewed" },
  { href: "/contact?topic=supplier", title: "Talk to the team", meta: "Write in Sinhala or English" },
];
const SUPPLIER_LEARN: L[] = [
  { href: "/learn/sapphire-heat-treatment-basics", title: "Disclosing heat treatment" },
  { href: "/learn/reading-a-gemstone-certificate", title: "Laboratory reports explained" },
  { href: "/sapphire-supply-chain-sri-lanka", title: "The Sri Lankan supply chain" },
];
const RETAILER_LINKS: L[] = [
  { href: "/for-retailers", title: "How trade accounts work", meta: "Pricing, reservations, orders" },
  { href: "/apply/retailer", title: "Apply for trade access", meta: "For jewelers and online stores" },
  { href: "/gemstone-api", title: "Gemstone API", meta: "Live stones on your own store" },
  { href: "/login", title: "Sign in" },
];
const RETAILER_GUIDES: L[] = [
  { href: "/sapphire-supplier-sri-lanka", title: "Sapphire supplier in Sri Lanka" },
  { href: "/ruby-supplier-sri-lanka", title: "Ruby supplier in Sri Lanka" },
  { href: "/gemstone-supplier", title: "Gemstone supplier" },
  { href: "/gemstone-wholesale-supplier", title: "Gemstone wholesale supplier" },
  { href: "/wholesale-rubies", title: "Wholesale rubies" },
  { href: "/nivoda-alternative", title: "Nivoda alternative" },
];

const openSearch = (text?: string) => window.dispatchEvent(new CustomEvent("seylora:search", { detail: text ?? "" }));

function SearchIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
      <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function MenuList({ title, links }: { title: string; links: L[] }) {
  return (
    <div>
      <p className="kicker !text-goldl/75 mb-3">{title}</p>
      <ul className="space-y-0.5">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="group flex items-baseline justify-between gap-3 rounded-xl px-3 py-2.5 -mx-3 hover:bg-white/[0.05]">
              <span className="text-[15px] text-white/90 group-hover:text-white">{l.title}</span>
              {l.meta && <span className="text-[12px] text-white/45 text-right">{l.meta}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PromoCard({ eyebrow, title, body, cta, href, img }: { eyebrow: string; title: string; body: string; cta: string; href: string; img?: string }) {
  return (
    <div className="relative isolate overflow-hidden rounded-2xl border border-white/10 p-6 flex flex-col">
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-45" loading="lazy" />
      )}
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(160deg,rgba(6,10,19,0.55),rgba(6,10,19,0.92))]" />
      <p className="eyebrow">{eyebrow}</p>
      <p className="mt-3 font-display text-[24px] leading-[1.1] text-white">{title}</p>
      <p className="mt-2 text-[13.5px] leading-relaxed text-white/65">{body}</p>
      <Link href={href} className="btn-primary btn-sm mt-5 self-start">{cta}</Link>
    </div>
  );
}

export function MegaNav({ logo, dashboardHref, data }: { logo: React.ReactNode; dashboardHref: string | null; data: NavData }) {
  const [open, setOpen] = useState<MenuKey | null>(null);
  const [mobile, setMobile] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const root = useRef<HTMLElement>(null);
  const pathname = usePathname();

  useEffect(() => { setOpen(null); setMobile(false); }, [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); setMobile(false); } };
    const onDown = (e: MouseEvent) => { if (root.current && !root.current.contains(e.target as Node)) setOpen(null); };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => { window.removeEventListener("keydown", onKey); document.removeEventListener("mousedown", onDown); };
  }, []);
  useEffect(() => {
    if (!mobile) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [mobile]);

  const clear = () => { if (timer.current) clearTimeout(timer.current); };
  const enter = (k: MenuKey) => { clear(); timer.current = setTimeout(() => setOpen(k), 70); };
  const leave = () => { clear(); timer.current = setTimeout(() => setOpen(null), 180); };

  const trigger = (k: MenuKey, label: string) => (
    <button
      type="button"
      aria-expanded={open === k}
      aria-controls={"mega-" + k}
      onMouseEnter={() => enter(k)}
      onClick={() => { clear(); setOpen((o) => (o === k ? null : k)); }}
      className={"flex items-center gap-1.5 px-3.5 py-3 text-[11.5px] font-medium uppercase tracking-[0.18em] transition-colors " + (open === k ? "text-goldl" : "text-white/75 hover:text-goldl")}
    >
      {label}
      <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden className={"transition-transform " + (open === k ? "rotate-180" : "")}><path d="M1 3l4 4 4-4" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" /></svg>
    </button>
  );

  const gemLinks: L[] = [
    { href: "/sapphires", title: "All sapphires", meta: `${data.sapphires} stones` },
    { href: "/rubies", title: "Rubies", meta: data.rubies ? `${data.rubies} stones` : "Coming soon" },
    { href: "/ceylon-sapphires", title: "Ceylon sapphires" },
    { href: "/unheated-sapphires", title: "Unheated sapphires", meta: data.unheated ? `${data.unheated}` : undefined },
    { href: "/sapphires?video=1", title: "Stones with video", meta: data.video ? `${data.video}` : undefined },
    { href: "/wholesale-sapphires", title: "Wholesale sapphires" },
    { href: "/sri-lankan-gemstones", title: "Sri Lankan gemstones" },
  ];

  return (
    <header ref={root} onMouseLeave={leave} className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.07] bg-[rgba(6,10,19,0.62)] backdrop-blur-xl backdrop-saturate-150">
      <div className="max-w-marketing mx-auto px-5 lg:px-8 h-[76px] flex items-center justify-between gap-4">
        <div onMouseEnter={leave}>{logo}</div>
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-0.5">
          {trigger("gems", "Gemstones")}
          {trigger("suppliers", "Suppliers")}
          {trigger("retailers", "Retailers")}
          <Link href="/learn" onMouseEnter={leave} className="px-3.5 py-3 text-[11.5px] font-medium uppercase tracking-[0.18em] text-white/75 hover:text-goldl transition-colors">Learn</Link>
          <Link href="/contact" onMouseEnter={leave} className="px-3.5 py-3 text-[11.5px] font-medium uppercase tracking-[0.18em] text-white/75 hover:text-goldl transition-colors">Contact</Link>
        </nav>
        <div className="flex items-center gap-2" onMouseEnter={leave}>
          <button type="button" onClick={() => openSearch()} className="hidden md:flex items-center gap-2.5 h-10 pl-3.5 pr-2 rounded-full border border-white/12 bg-white/[0.05] text-[13px] text-white/55 hover:text-white hover:border-white/25 transition-colors w-[200px] xl:w-[250px]">
            <SearchIcon size={16} />
            <span className="flex-1 text-left">Search stones</span>
            <kbd className="text-[10.5px] text-white/45 border border-white/15 rounded-md px-1.5 py-0.5 font-sans">Ctrl K</kbd>
          </button>
          <button type="button" onClick={() => openSearch()} aria-label="Search" className="md:hidden h-10 w-10 grid place-items-center rounded-full border border-white/15 bg-white/5 text-white/85">
            <SearchIcon />
          </button>
          {dashboardHref ? (
            <Link href={dashboardHref} className="btn-primary btn-sm">Open dashboard</Link>
          ) : (
            <>
              <Link href="/login" className="btn-quiet btn-sm hidden sm:inline-flex">Sign in</Link>
              <Link href="/apply/retailer" className="btn-primary btn-sm hidden sm:inline-flex">Trade access</Link>
            </>
          )}
          <button type="button" aria-label={mobile ? "Close menu" : "Open menu"} aria-expanded={mobile} aria-controls="mobile-nav" onClick={() => setMobile((m) => !m)} className="lg:hidden h-10 w-10 grid place-items-center rounded-full border border-white/15 bg-white/5">
            {mobile ? (
              <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden><path d="M1 1l12 12M13 1L1 13" stroke="white" strokeWidth="1.5" strokeLinecap="round" /></svg>
            ) : (
              <span aria-hidden className="block w-4"><span className="block h-px bg-white mb-[5px]" /><span className="block h-px bg-white mb-[5px]" /><span className="block h-px bg-white" /></span>
            )}
          </button>
        </div>
      </div>

      {open && (
        <div id={"mega-" + open} onMouseEnter={clear} className="hidden lg:block absolute inset-x-0 top-[76px] border-y border-white/[0.08] bg-[#070b15] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.9)]">
          <div className="max-w-marketing mx-auto px-8 py-8">
            {open === "gems" && (
              <>
                <div className="grid grid-cols-[190px_1fr_190px_150px] gap-9">
                  <MenuList title="Shop by stone" links={gemLinks} />
                  <div>
                    <div className="flex items-baseline justify-between mb-3">
                      <p className="kicker !text-goldl/75">Sapphires by color</p>
                      <Link href="/sapphires" className="text-[12px] text-white/50 hover:text-goldl">View all</Link>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {data.colors.map((c) => (
                        <Link key={c.slug} href={"/" + c.slug} className="group flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 hover:border-goldl/35 hover:bg-white/[0.05] transition-colors">
                          <Swatch tones={c.tones} colorKey={c.key} size={40} className="transition-transform duration-300 group-hover:scale-110" />
                          <span className="min-w-0">
                            <span className="block text-[14.5px] text-white">{c.name}</span>
                            <span className="block text-[12px] text-white/50 tnum">{c.count} {c.count === 1 ? "stone" : "stones"}</span>
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="kicker !text-goldl/75 mb-3">By shape</p>
                    <ul className="space-y-0.5">
                      {data.shapes.map((sh) => (
                        <li key={sh.slug}>
                          <Link href={"/" + sh.slug} className="group flex items-center gap-3 rounded-xl px-3 py-2 -mx-3 hover:bg-white/[0.05]">
                            <ShapeIcon shape={sh.shape ?? sh.key} size={22} className="text-goldl/70 group-hover:text-goldl" />
                            <span className="flex-1 text-[14.5px] text-white/90 group-hover:text-white">{sh.name}</span>
                            <span className="text-[12px] text-white/45 tnum">{sh.count}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="kicker !text-goldl/75 mb-3">By carat</p>
                    <ul className="space-y-0.5">
                      {data.carats.map((c) => (
                        <li key={c.slug}>
                          <Link href={"/" + c.slug} className="group flex items-center justify-between gap-3 rounded-xl px-3 py-2 -mx-3 hover:bg-white/[0.05]">
                            <span className="text-[14.5px] text-white/90 group-hover:text-white tnum">{c.name}</span>
                            <span className="text-[12px] text-white/45 tnum">{c.count}</span>
                          </Link>
                        </li>
                      ))}
                      <li>
                        <Link href="/sapphires?sort=carat_desc" className="flex items-center justify-between gap-3 rounded-xl px-3 py-2 -mx-3 text-[13px] text-white/55 hover:text-goldl hover:bg-white/[0.05]">Largest first</Link>
                      </li>
                    </ul>
                  </div>
                </div>
                <div className="mt-7 pt-5 border-t border-white/[0.07] flex flex-wrap items-center gap-3">
                  <p className="eyebrow mr-2">Find a stone fast</p>
                  {["2 ct blue oval", "Unheated yellow", "Padparadscha with video", "Cushion over 3 ct"].map((t) => (
                    <button key={t} type="button" onClick={() => { setOpen(null); openSearch(t); }} className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-left text-[13px] text-white/80 hover:border-goldl/40 hover:text-white">
                      <SearchIcon size={13} /> {t}
                    </button>
                  ))}
                  <p className="ml-auto text-[12.5px] text-white/50">Trade prices are shown to approved retailers. <Link href="/apply/retailer" className="text-goldl hover:underline underline-offset-4">Apply</Link></p>
                </div>
              </>
            )}
            {open === "suppliers" && (
              <div className="grid grid-cols-[1fr_1fr_320px] gap-10">
                <MenuList title="Sell with Seylora" links={SUPPLIER_LINKS} />
                <MenuList title="Useful for suppliers" links={SUPPLIER_LEARN} />
                <PromoCard eyebrow="For Sri Lankan suppliers" title="Keep your stones. Reach retailers abroad." body="List once and confirm each reservation before anything is committed." cta="Apply as a supplier" href="/apply/supplier" img="/hero/gem-mining.webp" />
              </div>
            )}
            {open === "retailers" && (
              <div className="grid grid-cols-[1fr_1fr_320px] gap-10">
                <MenuList title="Trade access" links={RETAILER_LINKS} />
                <MenuList title="Sourcing guides" links={RETAILER_GUIDES} />
                <PromoCard eyebrow="For jewelers and online stores" title="One catalog, one price per stone." body="Reviewed loose stones from Sri Lanka, with trade prices for approved accounts." cta="Apply for trade access" href="/apply/retailer" img="/hero/sapphire-spectrum.webp" />
              </div>
            )}
          </div>
        </div>
      )}

      {mobile && (
        <div id="mobile-nav" className="lg:hidden absolute inset-x-0 top-[76px] h-[calc(100dvh-76px)] overflow-y-auto overscroll-contain bg-[rgba(6,10,19,0.985)] border-t border-white/[0.08] px-5 pt-5 pb-10">
          <button type="button" onClick={() => { setMobile(false); openSearch(); }} className="w-full flex items-center gap-3 h-12 px-4 rounded-2xl border border-white/12 bg-white/[0.05] text-white/60 text-[15px]">
            <SearchIcon /> Search color, carat, shape or ID
          </button>
          <p className="kicker !text-goldl/75 mt-7 mb-3">Sapphires by color</p>
          <div className="grid grid-cols-3 gap-2">
            {data.colors.map((c) => (
              <Link key={c.slug} href={"/" + c.slug} className="flex flex-col items-center gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-2 py-3 text-center">
                <Swatch tones={c.tones} colorKey={c.key} size={36} />
                <span className="text-[13px] text-white/90 leading-tight">{c.name}</span>
                <span className="text-[11px] text-white/45 tnum">{c.count}</span>
              </Link>
            ))}
          </div>
          {data.shapes.length > 0 && (
            <>
              <p className="kicker !text-goldl/75 mt-7 mb-3">Sapphires by shape</p>
              <div className="grid grid-cols-3 gap-2">
                {data.shapes.map((sh) => (
                  <Link key={sh.slug} href={"/" + sh.slug} className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-2 py-3 text-center">
                    <ShapeIcon shape={sh.shape ?? sh.key} size={28} className="text-goldl/80" />
                    <span className="text-[13px] text-white/90 leading-tight">{sh.name}</span>
                    <span className="text-[11px] text-white/45 tnum">{sh.count}</span>
                  </Link>
                ))}
              </div>
            </>
          )}
          {data.carats.length > 0 && (
            <>
              <p className="kicker !text-goldl/75 mt-7 mb-3">Sapphires by carat</p>
              <div className="flex flex-wrap gap-2">
                {data.carats.map((c) => (
                  <Link key={c.slug} href={"/" + c.slug} className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-[13.5px] text-white/85 tnum">
                    {c.name} <span className="text-white/45">{c.count}</span>
                  </Link>
                ))}
              </div>
            </>
          )}
          {[
            { t: "Gemstones", links: gemLinks },
            { t: "Suppliers", links: [...SUPPLIER_LINKS, ...SUPPLIER_LEARN] },
            { t: "Retailers", links: [...RETAILER_LINKS, ...RETAILER_GUIDES] },
          ].map((g) => (
            <details key={g.t} className="mt-3 border-b border-white/[0.08] group">
              <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer flex items-center justify-between py-4 text-[13px] uppercase tracking-[0.16em] text-white/85">
                {g.t}
                <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className="transition-transform group-open:rotate-180"><path d="M1 3l4 4 4-4" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" /></svg>
              </summary>
              <ul className="pb-3">
                {g.links.map((l) => (
                  <li key={l.href}><Link href={l.href} className="flex justify-between gap-3 py-2.5 text-[15px] text-white/80"><span>{l.title}</span>{l.meta && <span className="text-[12px] text-white/40">{l.meta}</span>}</Link></li>
                ))}
              </ul>
            </details>
          ))}
          <Link href="/learn" className="block border-b border-white/[0.08] py-4 text-[13px] uppercase tracking-[0.16em] text-white/85">Learn</Link>
          <Link href="/contact" className="block border-b border-white/[0.08] py-4 text-[13px] uppercase tracking-[0.16em] text-white/85">Contact</Link>
          {!dashboardHref && (
            <div className="mt-7 grid grid-cols-2 gap-3">
              <Link href="/login" className="btn-secondary">Sign in</Link>
              <Link href="/apply/retailer" className="btn-primary">Trade access</Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
