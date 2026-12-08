"use client";
import { useTransition } from "react";
import { adminHold } from "@/app/actions/admin";
import { useRouter } from "next/navigation";
export function HoldActions({ holdId, supplierMode = false }: { holdId: string; supplierMode?: boolean }) {
  const [p, start] = useTransition();
  const r = useRouter();
  const act = (a: "CONFIRM" | "REJECT" | "CANCEL") => start(async () => { await adminHold(holdId, a); r.refresh(); });
  return <span className="inline-flex gap-2"><button className="btn-primary btn-sm" disabled={p} onClick={() => act("CONFIRM")}>{supplierMode ? "I have the stone" : "Confirm"}</button><button className="btn-secondary btn-sm" disabled={p} onClick={() => { if (confirm("Reject this reservation and return the stone to review?")) act("REJECT"); }}>Reject</button></span>;
}
