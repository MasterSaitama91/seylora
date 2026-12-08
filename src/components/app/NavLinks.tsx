"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string; badge?: number };

/** Sidebar links with an active state. Top-level area links ("/admin") only match exactly. */
export function NavLinks({ nav }: { nav: Item[] }) {
  const path = usePathname() ?? "";
  return (
    <>
      {nav.map((n) => {
        const deep = n.href.split("/").length > 2;
        const active = path === n.href || (deep && path.startsWith(n.href + "/"));
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={
              "relative flex items-center justify-between gap-3 px-3.5 h-11 rounded-xl text-[14px] transition-colors " +
              (active ? "bg-white/[0.08] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]" : "text-white/70 hover:bg-white/[0.05] hover:text-white")
            }
          >
            {active && <span aria-hidden className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-[linear-gradient(180deg,#f2d99f,#d4af37)]" />}
            <span>{n.label}</span>
            {n.badge ? <span className="tnum text-[11px] rounded-full px-2 py-0.5 font-semibold text-[#0b1020] bg-[linear-gradient(135deg,#f6e3ad,#d4af37)]">{n.badge}</span> : null}
          </Link>
        );
      })}
    </>
  );
}
