"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateOrderStatus } from "@/app/actions/admin";
const next: Record<string, string[]> = { PLACED: ["CONFIRMED", "CANCELLED"], CONFIRMED: ["FULFILLING", "CANCELLED"], FULFILLING: ["SHIPPED"], SHIPPED: ["DELIVERED"] };
export function OrderActions({ orderId, status }: { orderId: string; status: string }) {
  const [p, start] = useTransition();
  const [carrier, setCarrier] = useState(""); const [num, setNum] = useState("");
  const r = useRouter();
  const opts = next[status] ?? [];
  if (!opts.length) return null;
  return (
    <div className="flex flex-wrap gap-2 items-center">
      {status === "FULFILLING" && <><input className="field h-9 w-24 text-[12px]" placeholder="Carrier" value={carrier} onChange={(e) => setCarrier(e.target.value)} /><input className="field h-9 w-32 text-[12px]" placeholder="Tracking #" value={num} onChange={(e) => setNum(e.target.value)} /></>}
      {opts.map((s) => <button key={s} className={s === "CANCELLED" ? "btn-secondary btn-sm" : "btn-primary btn-sm"} disabled={p} onClick={() => { if (s === "CANCELLED" && !confirm("Cancel this order?")) return; start(async () => { await updateOrderStatus(orderId, s as never, s === "SHIPPED" ? { carrier, number: num } : undefined); r.refresh(); }); }}>{s.toLowerCase()}</button>)}
    </div>
  );
}
