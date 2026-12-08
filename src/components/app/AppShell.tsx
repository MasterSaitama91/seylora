import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import type { SessionUser } from "@/lib/auth";
import { NavLinks } from "./NavLinks";

export type NavItem = { href: string; label: string; badge?: number };

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "S";
}

export function AppShell({ user, nav, title, children, area }: { user: SessionUser; nav: NavItem[]; title: string; area: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[268px_1fr]">
      <aside className="relative z-30 lg:sticky lg:top-0 lg:h-screen flex flex-col border-b lg:border-b-0 lg:border-r border-white/[0.07] bg-[rgba(5,9,18,0.72)] backdrop-blur-xl">
        <div className="px-5 h-[72px] flex items-center justify-between border-b border-white/[0.07]">
          <Logo size={30} />
          <details className="lg:hidden relative">
            <summary aria-label="Menu" className="list-none [&::-webkit-details-marker]:hidden cursor-pointer h-10 w-10 grid place-items-center rounded-full border border-white/15 bg-white/5">
              <span aria-hidden className="block w-4">
                <span className="block h-px bg-white mb-[5px]" />
                <span className="block h-px bg-white mb-[5px]" />
                <span className="block h-px bg-white" />
              </span>
            </summary>
            <nav className="absolute right-0 mt-3 w-64 glass-strong p-2 z-40 flex flex-col gap-0.5 shadow-2xl">
              <NavLinks nav={nav} />
              <div className="mt-2 pt-2 border-t border-white/10 flex gap-2">
                <Link href="/" className="btn-quiet btn-sm flex-1">Public site</Link>
                <form action="/logout" method="post" className="flex-1"><button className="btn-secondary btn-sm w-full">Sign out</button></form>
              </div>
            </nav>
          </details>
        </div>
        <div className="hidden lg:block px-6 pt-6 pb-3"><span className="eyebrow !text-[10px]">{area}</span></div>
        <nav className="hidden lg:flex flex-col gap-0.5 px-3 pb-3 flex-1 overflow-y-auto" aria-label={area + " navigation"}>
          <NavLinks nav={nav} />
        </nav>
        <div className="hidden lg:block m-3 glass p-4 text-[13px]">
          <div className="flex items-center gap-3">
            <span aria-hidden className="h-10 w-10 flex-none rounded-full grid place-items-center font-display text-[17px] font-semibold text-[#0b1020] bg-[linear-gradient(135deg,#f6e3ad,#d4af37_55%,#a8801f)]">{initials(user.name)}</span>
            <div className="min-w-0">
              <div className="text-white truncate font-medium">{user.name}</div>
              <div className="text-white/50 truncate text-[12px]">{user.orgName ?? user.role}</div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link href="/" className="btn-quiet btn-sm">Public site</Link>
            <form action="/logout" method="post"><button className="btn-secondary btn-sm w-full">Sign out</button></form>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-20 h-[72px] border-b border-white/[0.07] bg-[rgba(6,10,19,0.6)] backdrop-blur-xl px-5 lg:px-8 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-[0.24em] text-goldl/70">{area}</div>
            <h1 className="font-display text-[26px] leading-none mt-1.5 text-white truncate">{title}</h1>
          </div>
          <span className="hidden sm:inline-flex items-center gap-2 text-[12px] text-white/50">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-ok shadow-[0_0_10px_rgba(94,214,160,0.8)]" />
            Times shown in UTC
          </span>
        </header>
        <main className="p-5 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

export function Stat({ label, value, tone }: { label: string; value: React.ReactNode; tone?: "ok" | "warn" | "danger" }) {
  const c = tone === "danger" ? "text-danger" : tone === "warn" ? "text-warn" : tone === "ok" ? "text-ok" : "text-white";
  return (
    <div className="panel px-5 py-4 min-w-[160px]">
      <div className="kicker">{label}</div>
      <div className={"tnum font-display text-[34px] leading-none mt-2.5 " + c}>{value}</div>
    </div>
  );
}

export function Empty({ title, body, cta }: { title: string; body: string; cta?: React.ReactNode }) {
  return (
    <div className="panel p-10 text-center">
      <p className="font-display text-[24px] text-white">{title}</p>
      <p className="mt-2 text-[14px] text-slate max-w-[48ch] mx-auto">{body}</p>
      {cta && <div className="mt-6">{cta}</div>}
    </div>
  );
}
