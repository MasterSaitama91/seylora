import Link from "next/link";
import type { Gemstone, GemstoneMedia, SupplierFeed } from "@prisma/client";
import { mediaUrl } from "@/lib/serialize";
import { cap, treatmentLabel, gemTitle } from "@/lib/catalog";

type Gem = Gemstone & { media: GemstoneMedia[]; supplier: { feeds: SupplierFeed[] } };

/**
 * A gemstone record laid out like a trading-desk ticket, in glass. Uses a real approved
 * stone when one exists; otherwise a clearly labelled illustrative layout with
 * no fabricated identifiers.
 */
export function SpecimenTicket({ gem }: { gem: Gem | null }) {
  const photo = gem?.media.filter((m) => m.kind === "PHOTO" && m.status === "APPROVED").sort((a, b) => a.slot - b.slot)[0];
  const dims = gem && gem.lengthMm ? Number(gem.lengthMm).toFixed(2) + " × " + Number(gem.widthMm ?? 0).toFixed(2) + " × " + Number(gem.depthMm ?? 0).toFixed(2) + " mm" : "not stated";
  const rows: [string, React.ReactNode][] = gem
    ? [
        ["Identity", gemTitle({ ...gem, caratWeight: null }) + (gem.species ? ", " + gem.species : "")],
        ["Weight", <span className="tnum" key="w">{gem.caratWeight ? Number(gem.caratWeight).toFixed(2) : "?"} ct</span>],
        ["Dimensions", <span className="tnum" key="d">{dims}</span>],
        ["Shape / colour", cap(gem.shape) + " · " + (gem.colorDescription ?? cap(gem.color) ?? "not stated")],
        ["Treatment", <Evidence key="t" label={treatmentLabel[gem.treatment]} documented={!!gem.certificateUrl} />],
        ["Origin", <Evidence key="o" label={gem.originCountry ?? "Not stated"} documented={gem.originEvidence === "LAB_DOCUMENTED"} />],
        ["Certificate", gem.certificationLab ? (gem.certificationLab + " " + (gem.certificateNumber ?? "")).trim() : "none attached"],
      ]
    : [
        ["Identity", "Blue sapphire, corundum"],
        ["Weight", <span className="tnum" key="w">? ct</span>],
        ["Dimensions", <span className="tnum" key="d">? × ? × ? mm</span>],
        ["Shape / colour", "Oval · vivid medium blue"],
        ["Treatment", <Evidence key="t" label="Heated" documented={false} />],
        ["Origin", <Evidence key="o" label="Sri Lanka" documented={false} />],
        ["Certificate", "none attached"],
      ];
  const available = gem?.availabilityState === "AVAILABLE";

  return (
    <div className="glass glass-ticket shadow-ticket overflow-hidden" aria-label="Example gemstone record">
      <div className="flex items-center justify-between gap-3 px-5 h-12 border-b border-white/[0.08] text-[11px] uppercase tracking-[0.16em] text-white/55">
        <span className="truncate">{gem ? "Listing " + gem.publicId : "Listing record"}</span>
        <span className={available ? "status-ok" : "status-neutral"}>{gem ? (available ? "Available" : "Not available") : "Illustrative layout"}</span>
      </div>
      <div className="grid grid-cols-[104px_1fr] sm:grid-cols-[120px_1fr] gap-5 p-5">
        <div className="aspect-square rounded-xl overflow-hidden bg-[#0b1222] ring-1 ring-white/10">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={mediaUrl(photo)} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[11px] text-slate text-center px-2">5 photos + video required</div>
          )}
        </div>
        <dl className="text-[13.5px] leading-snug">
          {rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[96px_1fr] sm:grid-cols-[104px_1fr] gap-2 py-[6px] border-b border-white/[0.07] last:border-0">
              <dt className="text-white/50">{k}</dt>
              <dd className="text-white/90">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="px-5 py-3.5 border-t border-white/[0.08] flex items-center justify-between gap-3 text-[12px] text-white/55">
        <span>{gem ? "Reviewed listing" : "Reviewed listings"}</span>
        {gem ? (
          <Link href={"/" + (gem.gemstoneType === "ruby" ? "rubies" : "sapphires") + "/" + gem.slug} className="text-goldl hover:underline underline-offset-4">Open listing →</Link>
        ) : (
          <span>Trade price on sign-in</span>
        )}
      </div>
    </div>
  );
}

function Evidence({ label, documented }: { label: string; documented: boolean }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {label}
      <span className={documented ? "status-info" : "status-neutral"}>{documented ? "lab documented" : "supplier-reported"}</span>
    </span>
  );
}
