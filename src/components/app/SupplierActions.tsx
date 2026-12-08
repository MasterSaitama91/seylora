"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { supplierSyncNow, supplierHold, activateFeed } from "@/app/actions/supplier";
export function SupplierSync({ feedId }: { feedId: string }) {
  const [p, start] = useTransition(); const [m, setM] = useState<string | null>(null); const r = useRouter();
  return <span className="inline-flex items-center gap-2"><button className="btn-secondary btn-sm" disabled={p} onClick={() => start(async () => { const res = await supplierSyncNow(feedId); setM(res.message); r.refresh(); })}>{p ? "Importing…" : "Import now"}</button>{m && <span className="text-[12px] text-slate">{m}</span>}</span>;
}
export function SupplierHoldActions({ holdId }: { holdId: string }) {
  const [p, start] = useTransition(); const r = useRouter();
  return <span className="inline-flex gap-2"><button className="btn-primary btn-sm" disabled={p} onClick={() => start(async () => { await supplierHold(holdId, "CONFIRM"); r.refresh(); })}>I have the stone</button><button className="btn-secondary btn-sm" disabled={p} onClick={() => { if (confirm("Reject: you no longer have this stone. The listing will be paused until your sheet is updated.")) start(async () => { await supplierHold(holdId, "REJECT"); r.refresh(); }); }}>Sold elsewhere</button></span>;
}
export function ActivateFeed({ feedId }: { feedId: string }) {
  const [p, start] = useTransition(); const [m, setM] = useState<string | null>(null); const r = useRouter();
  return <div className="flex items-center gap-3"><button className="btn-primary" disabled={p} onClick={() => start(async () => { const res = await activateFeed(feedId); setM(res.message); r.refresh(); })}>{p ? "Importing…" : "Activate feed and import"}</button>{m && <span className="text-[13px] text-slate">{m}</span>}</div>;
}
