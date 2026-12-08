import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { brand } from "@/config/brand";

const cols = [
  { title: "Sourcing", links: [["/sapphires", "Sapphires"], ["/rubies", "Rubies"], ["/ceylon-sapphires", "Ceylon sapphires"], ["/unheated-sapphires", "Unheated sapphires"], ["/sri-lankan-gemstones", "Sri Lankan gemstones"]] },
  { title: "Sapphire colors", links: [["/blue-sapphire", "Blue sapphires"], ["/padparadscha-sapphire", "Padparadscha"], ["/yellow-sapphire", "Yellow sapphires"], ["/pink-sapphire", "Pink sapphires"], ["/teal-sapphire", "Teal sapphires"], ["/parti-sapphire", "Parti sapphires"]] },
  { title: "Shapes and sizes", links: [["/oval-sapphire", "Oval sapphires"], ["/cushion-cut-sapphire", "Cushion cut sapphires"], ["/round-sapphire", "Round sapphires"], ["/emerald-cut-sapphire", "Emerald cut sapphires"], ["/1-carat-sapphire", "1 carat sapphires"], ["/2-carat-sapphire", "2 carat sapphires"]] },
  { title: "Trade", links: [["/for-retailers", "For retailers"], ["/wholesale-sapphires", "Wholesale sapphires"], ["/wholesale-rubies", "Wholesale rubies"], ["/gemstone-api", "Gemstone API"], ["/apply/retailer", "Apply as a retailer"]] },
  { title: "Suppliers", links: [["/for-suppliers", "For suppliers"], ["/contact?topic=supplier", "Talk to the team"], ["/apply/supplier", "Apply as a supplier"]] },
  { title: "Company", links: [["/learn", "Learn"], ["/contact", "Contact"], ["/policies/terms", "Terms"], ["/policies/privacy", "Privacy"], ["/policies/fulfillment", "Logistics and inspection"]] },
];

export function SiteFooter() {
  return (
    <footer className="relative mt-24">
      <div className="max-w-marketing mx-auto px-5 lg:px-8">
        <div className="relative isolate overflow-hidden rounded-xl border border-white/10 px-7 py-12 lg:px-14 lg:py-16">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero/sapphire-spectrum.webp" alt="" loading="lazy" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-55" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(6,10,19,0.96)_0%,rgba(6,10,19,0.78)_50%,rgba(6,10,19,0.35)_100%)]" />
          <div className="grid gap-8 lg:grid-cols-[1.5fr_1fr] items-end">
            <div>
              <p className="eyebrow">Trade access</p>
              <h2 className="mt-5 font-display font-medium text-[34px] lg:text-[50px] leading-[1.04] text-white max-w-[19ch]">
                Ceylon sapphires and rubies, <span className="hl">with the paperwork in order.</span>
              </h2>
            </div>
            <div className="flex flex-wrap gap-3 lg:justify-end">
              <Link href="/apply/retailer" className="btn-primary">Apply as a retailer</Link>
              <Link href="/apply/supplier" className="btn-secondary">List as a supplier</Link>
            </div>
          </div>
        </div>
      </div>
      <div className="mt-16 border-t border-white/[0.07] bg-[rgba(3,6,12,0.55)]">
        <div className="max-w-marketing mx-auto px-5 lg:px-8 py-14 grid gap-10 lg:grid-cols-[1.3fr_repeat(6,1fr)] lg:gap-8">
          <div>
            <Logo withTagline size={40} />
            <p className="mt-6 text-[14px] leading-relaxed text-white/60 max-w-[34ch]">A sourcing network for natural sapphires and rubies. Supplier inventory is standardized, reviewed, and distributed to verified retailers through a portal and API.</p>
            <a href={"mailto:" + brand.supportEmail} className="mt-5 inline-block text-[13px] text-goldl/90 hover:text-goldl">{brand.supportEmail}</a>
          </div>
          {cols.map((c) => (
            <div key={c.title}>
              <h2 className="kicker text-goldl/80 mb-4">{c.title}</h2>
              <ul className="space-y-2.5 text-[14px]">
                {c.links.map(([href, label]) => (
                  <li key={href}><Link href={href} className="text-white/65 hover:text-white transition-colors">{label}</Link></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/[0.06]">
          <div className="max-w-marketing mx-auto px-5 lg:px-8 py-5 text-[12.5px] text-white/45 flex flex-wrap gap-x-6 gap-y-2 justify-between">
            <span>© {new Date().getFullYear()} {brand.name}. Origin and treatment statements are supplier-declared unless a laboratory document is attached.</span>
            <span className="tracking-[0.18em] uppercase text-[11px] text-goldl/60">{brand.values}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
