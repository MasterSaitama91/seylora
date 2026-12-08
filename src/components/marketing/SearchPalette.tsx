"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Swatch } from "./Swatch";

type Stone = { href: string; title: string; sub: string; img: string | null; status: string };
type Page = { href: string; title: string; kind: string; desc: string };
type Result = { query: string; labels: string[]; note?: string | null; stones: Stone[]; total: number; catalog: { href: string; label: string } | null; pages: Page[] };
type Item = { href: string; key: string };
export type PaletteColor = { slug: string; name: string; tones: [string, string, string]; count: number };

const TRY = ["2 ct blue oval", "Unheated padparadscha", "Teal with video", "Pink cushion 1 to 2 ct", "Sell my gemstones", "Gemstone API"];

/** Command-palette search. Opens with Ctrl/Cmd+K, "/" or any element that dispatches the "seylora:search" event. */
export function SearchPalette({ colors }: { colors: PaletteColor[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const seq = useRef(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setOpen((o) => !o); }
      else if (e.key === "/" && !typing) { e.preventDefault(); setOpen(true); }
    };
    const onOpen = (e: Event) => { setOpen(true); const d = (e as CustomEvent<string>).detail; if (typeof d === "string" && d) setQ(d); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("seylora:search", onOpen);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("seylora:search", onOpen); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => input.current?.focus(), 30);
    return () => { document.body.style.overflow = prev; clearTimeout(t); };
  }, [open]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setRes(null); setBusy(false); return; }
    const id = ++seq.current;
    setBusy(true);
    const t = setTimeout(async () => {
      try {
        const r = await fetch("/api/search?q=" + encodeURIComponent(term));
        const j = (await r.json()) as Result;
        if (id === seq.current) { setRes(j); setActive(0); }
      } catch {
        if (id === seq.current) setRes(null);
      } finally {
        if (id === seq.current) setBusy(false);
      }
    }, 160);
    return () => clearTimeout(t);
  }, [q]);

  const items: Item[] = useMemo(() => {
    if (!res) return [];
    const out: Item[] = [];
    if (res.catalog && res.total > 0) out.push({ href: res.catalog.href, key: "catalog" });
    res.stones.forEach((s) => out.push({ href: s.href, key: s.href }));
    res.pages.forEach((p) => out.push({ href: p.href, key: "p" + p.href }));
    return out;
  }, [res]);

  const go = useCallback((href: string) => { setOpen(false); router.push(href); }, [router]);
  const close = () => setOpen(false);

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, Math.max(items.length - 1, 0))); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") {
      e.preventDefault();
      if (items[active]) go(items[active].href);
      else if (q.trim().length >= 2) go("/search?q=" + encodeURIComponent(q.trim()));
    }
  };

  if (!open) return null;
  const hasCatalog = !!(res && res.catalog && res.total > 0);
  let idx = hasCatalog ? 0 : -1;
  const rowCls = (i: number) => "flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors " + (i === active ? "bg-white/[0.08]" : "hover:bg-white/[0.05]");

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center px-3 sm:px-6 pt-[8vh]" role="dialog" aria-modal="true" aria-label="Search">
      <button aria-label="Close search" className="absolute inset-0 bg-[rgba(3,6,12,0.72)] backdrop-blur-sm cursor-default" onClick={close} />
      <div className="relative w-full max-w-[720px] rounded-[22px] border border-white/12 bg-[rgba(9,14,26,0.97)] shadow-[0_40px_120px_-30px_rgba(0,0,0,0.95)] overflow-hidden">
        <div className="flex items-center gap-3 px-5 h-16 border-b border-white/[0.08]">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden className="text-goldl shrink-0"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" /><path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onInputKey}
            placeholder="Search by color, carat, shape, listing ID or topic"
            aria-label="Search"
            className="flex-1 bg-transparent outline-none text-[16px] text-white placeholder:text-white/40"
            autoComplete="off"
            spellCheck={false}
          />
          {busy && <span className="h-4 w-4 rounded-full border-2 border-white/20 border-t-goldl animate-spin" aria-hidden />}
          <kbd className="hidden sm:inline-flex text-[11px] text-white/50 border border-white/15 rounded-md px-1.5 py-0.5">Esc</kbd>
        </div>

        <div className="max-h-[62vh] overflow-y-auto p-3">
          {!res && (
            <div className="p-2">
              <p className="kicker !text-goldl/75 mb-3">Sapphires by color</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {colors.map((c) => (
                  <button key={c.slug} onClick={() => go("/" + c.slug)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-white/[0.06] text-left">
                    <Swatch tones={c.tones} size={28} />
                    <span className="text-[14px] text-white/90">{c.name}</span>
                    <span className="ml-auto text-[12px] text-white/45 tnum">{c.count}</span>
                  </button>
                ))}
              </div>
              <p className="kicker !text-goldl/75 mt-6 mb-3">Try</p>
              <div className="flex flex-wrap gap-2">
                {TRY.map((t) => (
                  <button key={t} onClick={() => setQ(t)} className="rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-[13px] text-white/80 hover:border-goldl/50 hover:text-white">{t}</button>
                ))}
              </div>
            </div>
          )}

          {res && (
            <>
              {res.labels.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 px-2 pb-3">
                  <span className="text-[12px] text-white/45 mr-1">Understood as</span>
                  {res.labels.map((l) => <span key={l} className="rounded-full bg-goldl/10 border border-goldl/25 text-goldl text-[12px] px-2.5 py-0.5">{l}</span>)}
                </div>
              )}
              {res.note && <p className="px-3 pb-2 text-[12.5px] text-goldl/80">{res.note}</p>}
              {hasCatalog && res.catalog && (
                <button onClick={() => go(res.catalog!.href)} onMouseEnter={() => setActive(0)} className={rowCls(0) + " w-full text-left"}>
                  <span className="h-10 w-10 grid place-items-center rounded-lg bg-goldl/15 text-goldl shrink-0" aria-hidden>→</span>
                  <span className="text-[15px] font-medium text-white">{res.catalog.label}</span>
                </button>
              )}
              {res.stones.length > 0 && <p className="kicker !text-white/45 px-3 mt-3 mb-1.5">Stones</p>}
              {res.stones.map((s) => {
                const i = ++idx;
                return (
                  <button key={s.href} onClick={() => go(s.href)} onMouseEnter={() => setActive(i)} className={rowCls(i) + " w-full text-left"}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {s.img ? <img src={s.img} alt="" className="h-11 w-11 rounded-lg object-cover bg-[#0b1222] shrink-0" loading="lazy" /> : <span className="h-11 w-11 rounded-lg bg-white/5 shrink-0" />}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14.5px] text-white truncate">{s.title}</span>
                      <span className="block text-[12.5px] text-white/50 truncate">{s.sub}</span>
                    </span>
                    <span className={(s.status === "Available" ? "status-ok" : "status-neutral") + " shrink-0"}>{s.status}</span>
                  </button>
                );
              })}
              {res.pages.length > 0 && <p className="kicker !text-white/45 px-3 mt-3 mb-1.5">Pages and guides</p>}
              {res.pages.map((p) => {
                const i = ++idx;
                return (
                  <button key={p.href} onClick={() => go(p.href)} onMouseEnter={() => setActive(i)} className={rowCls(i) + " w-full text-left"}>
                    <span className="h-9 w-9 grid place-items-center rounded-lg border border-white/10 text-[10px] uppercase tracking-[0.12em] text-white/55 shrink-0">{p.kind.slice(0, 3)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[14.5px] text-white truncate">{p.title}</span>
                      <span className="block text-[12.5px] text-white/50 truncate">{p.desc}</span>
                    </span>
                  </button>
                );
              })}
              {res.total === 0 && res.stones.length === 0 && res.pages.length === 0 && (
                <div className="px-4 py-8 text-center">
                  <p className="text-white/85">Nothing matched that yet.</p>
                  <p className="mt-1 text-[14px] text-white/50">Try a color, a carat weight such as 1.5 ct, a shape, or a listing ID.</p>
                </div>
              )}
            </>
          )}
        </div>
        <div className="hidden sm:flex items-center gap-4 px-5 h-11 border-t border-white/[0.08] text-[11.5px] text-white/40">
          <span><kbd className="font-sans">↑ ↓</kbd> to move</span>
          <span><kbd className="font-sans">Enter</kbd> to open</span>
          <span className="ml-auto">Prices show after sign-in for approved retailers</span>
        </div>
      </div>
    </div>
  );
}
