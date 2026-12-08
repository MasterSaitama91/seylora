"use client";
import { useFormState, useFormStatus } from "react-dom";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createPricingRule, deactivateRule } from "@/app/actions/admin";

export function PricingRuleForm({ retailers }: { retailers: { id: string; name: string }[] }) {
  const [state, action] = useFormState(createPricingRule, {});
  const [scope, setScope] = useState("RETAILER");
  const [pct, setPct] = useState("35");
  const [cost, setCost] = useState("1000");
  const sell = Number(cost) > 0 && /^\d+(\.\d+)?$/.test(pct) ? (Number(cost) * (1 + Number(pct) / 100)).toFixed(2) : "—";
  return (
    <form action={action} className="panel p-5 grid gap-3 h-fit">
      <h2 className="font-medium text-[15px]">New pricing rule</h2>
      <div><label className="label">Scope</label><select name="scope" value={scope} onChange={(e) => setScope(e.target.value)} className="field h-10">{["GLOBAL", "CATEGORY", "GEMSTONE", "RETAILER", "NEGOTIATED"].map((s) => <option key={s}>{s}</option>)}</select></div>
      {(scope === "RETAILER" || scope === "NEGOTIATED") && <div><label className="label">Retailer</label><select name="retailerOrgId" className="field h-10"><option value="">Select…</option>{retailers.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>}
      {(scope === "GEMSTONE" || scope === "NEGOTIATED") && <div><label className="label">Gemstone public id</label><input name="gemstoneId" className="field h-10" placeholder="gem_…" /></div>}
      {scope === "CATEGORY" && <div><label className="label">Gemstone type</label><input name="category" className="field h-10" placeholder="sapphire" /></div>}
      <div><label className="label">Markup % on supplier price</label><input name="markupPct" value={pct} onChange={(e) => setPct(e.target.value)} className="field h-10 tnum" /></div>
      {scope === "NEGOTIATED" && <div><label className="label">Fixed sell price USD (optional, overrides markup)</label><input name="fixedSellUsd" className="field h-10 tnum" placeholder="1275.00" /></div>}
      <div><label className="label">Reason (logged)</label><input name="reason" className="field h-10" placeholder="Why this rule exists" /></div>
      <div className="rounded bg-sunken p-3 text-[13px]"><div className="text-slate">Live preview</div><div className="mt-1 flex items-center gap-2">cost <input value={cost} onChange={(e) => setCost(e.target.value)} className="field h-8 w-24 tnum text-[13px]" /> × (1 + {pct}%) = <span className="tnum font-medium">${sell}</span></div>{scope === "GLOBAL" && <p className="mt-2 text-warn">Creating a global rule deactivates the current global default for all future quotes.</p>}</div>
      {state.error && <p className="error">{state.error}</p>}{state.ok && <p className="text-[13px] text-ok">Rule created.</p>}
      <Submit />
    </form>
  );
}
function Submit() { const { pending } = useFormStatus(); return <button className="btn-primary btn-sm" disabled={pending}>{pending ? "Saving…" : "Create rule"}</button>; }
export function DeactivateRule({ id }: { id: string }) {
  const [p, start] = useTransition(); const r = useRouter();
  return <button className="btn-quiet btn-sm text-danger" disabled={p} onClick={() => { if (confirm("Deactivate this rule?")) start(async () => { await deactivateRule(id); r.refresh(); }); }}>Deactivate</button>;
}
