"use client";
import { useState } from "react";
import { fmt, type Fmt } from "@/lib/fmt";

/*
 * Small dependency-free SVG charts for the dark glass dashboards (dataviz rules: one hue for a single
 * series, columns capped at 24px with 4px rounded data ends and a 2px gap, hairline grid, hover tooltip,
 * and a table view under every chart). Colours validated against the glass surface.
 */
const BLUE = "#3987e5";
const RAMP = ["#9ec5f4", "#5598e7", "#256abf"];

export type Pt = { key: string; label: string; value: number };

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

function colPath(x: number, w: number, top: number, base: number) {
  if (base - top <= 0.5) return "";
  const r = Math.min(4, w / 2, base - top);
  return "M" + x + "," + base + " V" + (top + r) + " Q" + x + "," + top + " " + (x + r) + "," + top + " H" + (x + w - r) + " Q" + (x + w) + "," + top + " " + (x + w) + "," + (top + r) + " V" + base + " Z";
}

export function ColumnChart({ data, format = "int", height = 200, title, empty = "No activity in this period yet." }: { data: Pt[]; format?: Fmt; height?: number; title: string; empty?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = data.reduce((s, d) => s + d.value, 0);
  const W = 720, H = height, L = 44, R = 8, T = 12, B = 28;
  const pw = W - L - R, ph = H - T - B;
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const n = Math.max(1, data.length);
  const band = pw / n;
  const bw = Math.max(2, Math.min(24, band - 2));
  const every = Math.max(1, Math.ceil(n / 8));
  const y = (v: number) => T + ph - (v / max) * ph;
  const ticks = [0, max / 2, max];
  const h = hover != null ? data[hover] : null;
  return (
    <figure className="m-0">
      {total === 0 ? (
        <div className="h-[160px] grid place-items-center rounded-xl border border-dashed border-white/10 text-[13px] text-slate px-4 text-center">{empty}</div>
      ) : (
        <div className="relative" onMouseLeave={() => setHover(null)}>
          <svg viewBox={"0 0 " + W + " " + H} className="w-full h-auto block" role="img" aria-label={title}>
            {ticks.map((t) => (
              <g key={t}>
                <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.08)" strokeWidth={1} />
                <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill="rgba(236,240,247,0.5)">{fmt(t, format, 1000)}</text>
              </g>
            ))}
            {data.map((d, i) => {
              const x = L + band * i + (band - bw) / 2;
              return (
                <g key={d.key}>
                  <path d={colPath(x, bw, y(d.value), T + ph)} fill={BLUE} opacity={hover == null || hover === i ? 1 : 0.45} />
                  <rect x={L + band * i} y={T} width={band} height={ph + B} fill="transparent" onMouseEnter={() => setHover(i)} />
                  {i % every === 0 && <text x={L + band * i + band / 2} y={H - 8} textAnchor="middle" fontSize={11} fill="rgba(236,240,247,0.5)">{d.label}</text>}
                </g>
              );
            })}
          </svg>
          {h && hover != null && (
            <div className="pointer-events-none absolute top-0 -translate-x-1/2 glass-strong px-3 py-2 text-[12px] whitespace-nowrap shadow-xl" style={{ left: Math.min(92, Math.max(8, ((L + band * hover + band / 2) / W) * 100)) + "%" }}>
              <div className="text-white/55">{h.label}</div>
              <div className="font-semibold text-white tnum">{fmt(h.value, format, 1_000_000)}</div>
            </div>
          )}
        </div>
      )}
      <details className="mt-2 text-[12px] text-slate">
        <summary className="cursor-pointer w-fit hover:text-white">Table view</summary>
        <div className="mt-2 max-h-56 overflow-auto rounded-lg border border-white/10">
          <table className="table">
            <thead><tr><th>Period</th><th className="!text-right">Value</th></tr></thead>
            <tbody>{data.map((d) => <tr key={d.key}><td>{d.label}</td><td className="text-right tnum">{fmt(d.value, format, 1_000_000)}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

export type BarRow = { label: string; value: number; sub?: string };

/** Horizontal bars, one hue, value at the tip. */
export function BarList({ rows, format = "int", empty = "Nothing to show yet." }: { rows: BarRow[]; format?: Fmt; empty?: string }) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  if (!rows.length || max === 0) return <p className="text-[13px] text-slate py-6 text-center">{empty}</p>;
  return (
    <ul className="grid gap-3">
      {rows.map((r) => (
        <li key={r.label + (r.sub ?? "")} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1.5 items-center">
          <div className="min-w-0 text-[13px] text-white/85 truncate">{r.label}{r.sub && <span className="text-white/45"> · {r.sub}</span>}</div>
          <div className="text-[13px] text-white tnum font-medium">{fmt(r.value, format)}</div>
          <div className="col-span-2 h-2 rounded-full bg-white/[0.06] overflow-hidden">
            <div className="h-full rounded-full" style={{ width: Math.max(2, (r.value / max) * 100) + "%", background: BLUE }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Ordinal funnel: every step as a share of the first step. */
export function Funnel({ steps, empty = "No reservations in this period yet." }: { steps: { label: string; value: number }[]; empty?: string }) {
  const first = steps[0]?.value ?? 0;
  if (!first) return <p className="text-[13px] text-slate py-6 text-center">{empty}</p>;
  return (
    <ol className="grid gap-4">
      {steps.map((s, i) => {
        const share = s.value / first;
        return (
          <li key={s.label}>
            <div className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="text-white/85">{s.label}</span>
              <span className="tnum text-white font-medium">{fmt(s.value)}<span className="text-white/45 font-normal">{i > 0 ? " · " + Math.round(share * 100) + "% of " + steps[0].label.toLowerCase() : ""}</span></span>
            </div>
            <div className="mt-1.5 h-3 rounded-full bg-white/[0.06] overflow-hidden">
              <div className="h-full rounded-full" style={{ width: Math.max(2, share * 100) + "%", background: RAMP[Math.min(i, RAMP.length - 1)] }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
