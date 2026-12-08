import Link from "next/link";
import type { Gemstone, GemstoneMedia } from "@prisma/client";
import { mediaUrl } from "@/lib/serialize";
import { treatmentLabel, cap, gemTitle } from "@/lib/catalog";

export function GemCard({ gem, price, href }: { gem: Gemstone & { media: GemstoneMedia[] }; price?: string | null; href?: string }) {
  const photo = gem.media.filter((m) => m.kind === "PHOTO" && m.status === "APPROVED").sort((a, b) => a.slot - b.slot)[0];
  const link = href ?? "/" + (gem.gemstoneType === "ruby" ? "rubies" : "sapphires") + "/" + gem.slug;
  const available = gem.availabilityState === "AVAILABLE";
  const certified = !!gem.certificateUrl;
  return (
    <Link href={link} className="group panel overflow-hidden flex flex-col glass-hover">
      <div className="aspect-square relative overflow-hidden bg-[#0b1222]">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={mediaUrl(photo)} alt={(gem.caratWeight ?? "") + " ct " + (gem.color ?? "") + " " + gem.gemstoneType} className="w-full h-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]" loading="lazy" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate text-[13px]">Photos pending</div>
        )}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(0deg,rgba(6,10,19,0.6),transparent_45%)]" />
        <span className={"absolute top-3 left-3 " + (available ? "status-ok" : "status-neutral") + " backdrop-blur-md"}>{available ? "Available" : gem.availabilityState === "SOLD" ? "Sold" : "Not available"}</span>
        {certified && <span className="absolute top-3 right-3 status-info backdrop-blur-md">Certificate</span>}
      </div>
      <div className="p-5 flex flex-col gap-2 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-display text-[22px] leading-tight text-white tnum">{gemTitle(gem)}</span>
        </div>
        <div className="text-[13px] text-slate flex flex-wrap gap-x-2">
          <span>{cap(gem.shape)}</span>
          {gem.lengthMm && <span className="tnum">{Number(gem.lengthMm).toFixed(2)} × {gem.widthMm ? Number(gem.widthMm).toFixed(2) : "?"} mm</span>}
          <span>{gem.originCountry ?? "Origin not stated"}</span>
        </div>
        <div className="mt-auto pt-3 border-t border-white/[0.08] flex items-center justify-between gap-3">
          <span className="text-[12px] text-white/60">{treatmentLabel[gem.treatment]} · {certified ? "certificate attached" : "supplier-reported"}</span>
          {price ? <span className="tnum font-display text-[20px] text-goldl">{price}</span> : <span className="circ !w-9 !h-9" aria-hidden>→</span>}
        </div>
      </div>
    </Link>
  );
}
