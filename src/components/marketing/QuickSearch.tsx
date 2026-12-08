"use client";
import { useState } from "react";

type Opt = { value: string; label: string };

/** Glass search bar on the homepage: sends people straight into the filtered catalog. */
export function QuickSearch({ shapes, treatments }: { shapes: Opt[]; treatments: Opt[] }) {
  const [type, setType] = useState("sapphires");
  return (
    <form action={"/" + type} method="get" className="glass grid gap-1 p-2 lg:p-2.5 lg:rounded-full lg:grid-cols-[1fr_1fr_1fr_1fr_auto] items-stretch">
      <Cell label="Gemstone">
        <select aria-label="Gemstone" value={type} onChange={(e) => setType(e.target.value)} className="qs-select">
          <option value="sapphires">Sapphire</option>
          <option value="rubies">Ruby</option>
        </select>
      </Cell>
      <Cell label="Shape">
        <select aria-label="Shape" name="shape" defaultValue="" className="qs-select">
          <option value="">Any shape</option>
          {shapes.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </Cell>
      <Cell label="Treatment">
        <select aria-label="Treatment" name="treatment" defaultValue="" className="qs-select">
          <option value="">Any treatment</option>
          {treatments.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
      </Cell>
      <Cell label="Carats from" last>
        <input aria-label="Carats from" name="carat_min" type="number" min="0" step="0.1" placeholder="e.g. 1.5" className="qs-select tnum placeholder:text-white/35" />
      </Cell>
      <button type="submit" className="btn-primary h-14 lg:h-auto lg:min-h-[58px] lg:px-9">Search stones</button>
    </form>
  );
}

function Cell({ label, children, last = false }: { label: string; children: React.ReactNode; last?: boolean }) {
  return (
    <label className={"flex flex-col justify-center gap-1.5 px-5 py-3 rounded-2xl lg:rounded-none hover:bg-white/[0.03] cursor-pointer " + (last ? "" : "lg:border-r lg:border-white/10")}>
      <span className="text-[10px] font-semibold uppercase tracking-[0.22em] text-white/50">{label}</span>
      {children}
    </label>
  );
}
