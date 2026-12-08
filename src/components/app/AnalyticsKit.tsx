import Link from "next/link";

/** Stat tile: label, value in sans semibold, optional supporting line. */
export function Kpi({ label, value, sub, tone }: { label: string; value: string; sub?: string; tone?: "ok" | "warn" | "danger" }) {
  const dot = tone === "ok" ? "bg-ok" : tone === "warn" ? "bg-warn" : tone === "danger" ? "bg-danger" : null;
  return (
    <div className="panel px-5 py-4 min-w-0">
      <div className="kicker flex items-center gap-2">{dot && <span aria-hidden className={"h-1.5 w-1.5 rounded-full " + dot} />}{label}</div>
      <div className="mt-2.5 text-[28px] leading-none font-semibold text-white tnum tracking-tight">{value}</div>
      {sub && <div className="mt-2 text-[12px] leading-snug text-white/55">{sub}</div>}
    </div>
  );
}

export function Card({ title, note, children, action }: { title: string; note?: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section className="panel p-5 lg:p-6 min-w-0">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h2 className="text-[15px] font-semibold text-white">{title}</h2>
          {note && <p className="mt-1 text-[12.5px] text-slate">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Date range filter: one row of pills above the charts. */
export function RangeTabs({ current, base, extra = "" }: { current: string; base: string; extra?: string }) {
  const opts: [string, string][] = [["30", "30 days"], ["90", "90 days"], ["365", "12 months"]];
  return (
    <nav aria-label="Date range" className="inline-flex p-1 rounded-full border border-white/10 bg-white/[0.04]">
      {opts.map(([k, l]) => (
        <Link key={k} href={base + "?range=" + k + extra} aria-current={current === k ? "page" : undefined} className={"px-4 h-8 inline-flex items-center rounded-full text-[12px] font-medium transition-colors " + (current === k ? "bg-[linear-gradient(135deg,#f6e3ad,#d4af37)] text-[#0b1020]" : "text-white/70 hover:text-white")}>{l}</Link>
      ))}
    </nav>
  );
}
