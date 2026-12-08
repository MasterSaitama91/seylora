"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelReservation, placeOrder } from "@/app/actions/retailer";
export function RetailerHoldActions({ holdId, confirmed }: { holdId: string; confirmed: boolean }) {
  const [p, start] = useTransition(); const [m, setM] = useState<string | null>(null); const r = useRouter();
  return <span className="inline-flex items-center gap-2 flex-wrap">{confirmed && <button className="btn-primary btn-sm" disabled={p} onClick={() => start(async () => { const res = await placeOrder(holdId); setM(res.message); r.refresh(); })}>Place order</button>}<button className="btn-quiet btn-sm" disabled={p} onClick={() => { if (confirm("Cancel this reservation?")) start(async () => { await cancelReservation(holdId); r.refresh(); }); }}>Cancel</button>{m && <span className="text-[12px] text-slate">{m}</span>}</span>;
}
