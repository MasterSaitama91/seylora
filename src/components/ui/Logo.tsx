import Link from "next/link";
import { brand } from "@/config/brand";

// One wordmark for the whole (dark) app. "dark" is kept for older call sites.
export function Logo({ href = "/", size = 36, withTagline = false }: { dark?: boolean; href?: string; size?: number; withTagline?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-3 no-underline" aria-label={brand.name + " home"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={brand.mark} alt="" width={Math.round(size * 0.85)} height={size} className="block drop-shadow-[0_6px_18px_rgba(30,91,255,0.45)]" style={{ height: size, width: "auto" }} />
      <span className="leading-none">
        <span className="font-display font-semibold tracking-[0.24em] uppercase block text-white" style={{ fontSize: Math.round(size * 0.62) }}>
          {brand.name}
        </span>
        {withTagline && <span className="block mt-1.5 text-[10px] tracking-[0.2em] uppercase text-goldl/80">{brand.tagline}</span>}
      </span>
    </Link>
  );
}
