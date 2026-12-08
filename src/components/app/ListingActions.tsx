"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setListingState, setMediaException, setOriginEvidence } from "@/app/actions/admin";

export function ListingActions(p: { gemstoneId: string; listingState: string; mediaException: boolean; mediaExceptionNote: string | null; originEvidence: string; hasCert: boolean; isSuper: boolean }) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const r = useRouter();
  const run = (fn: () => Promise<unknown>) => start(async () => { setErr(null); try { await fn(); r.refresh(); } catch (e) { setErr(e instanceof Error ? e.message : "Failed"); } });
  return (
    <div className="panel p-4 grid gap-3 min-w-[300px]">
      <div className="flex flex-wrap gap-2">
        {p.listingState !== "APPROVED" && <button className="btn-primary btn-sm" disabled={pending} onClick={() => run(() => setListingState(p.gemstoneId, "APPROVED", note || undefined))}>Approve listing</button>}
        {p.listingState !== "REJECTED" && <button className="btn-secondary btn-sm" disabled={pending} onClick={() => { if (confirm("Reject this listing?")) run(() => setListingState(p.gemstoneId, "REJECTED", note || undefined)); }}>Reject</button>}
        {p.listingState === "APPROVED" && <button className="btn-secondary btn-sm" disabled={pending} onClick={() => { if (confirm("Withdraw from the catalog?")) run(() => setListingState(p.gemstoneId, "WITHDRAWN", note || undefined)); }}>Withdraw</button>}
        {p.listingState === "DRAFT" && <button className="btn-quiet btn-sm" disabled={pending} onClick={() => run(() => setListingState(p.gemstoneId, "PENDING_REVIEW"))}>Mark for review</button>}
      </div>
      <textarea className="field-textarea min-h-[64px]" placeholder="Review note (optional; required for exceptions)" value={note} onChange={(e) => setNote(e.target.value)} />
      {p.isSuper && (
        <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={p.mediaException} disabled={pending} onChange={(e) => run(() => setMediaException(p.gemstoneId, e.target.checked, note))} /> Media exception (publish without 5 photos + video){p.mediaExceptionNote && <span className="text-slate">: {p.mediaExceptionNote}</span>}</label>
      )}
      <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={p.originEvidence === "LAB_DOCUMENTED"} disabled={pending || !p.hasCert} onChange={(e) => run(() => setOriginEvidence(p.gemstoneId, e.target.checked ? "LAB_DOCUMENTED" : "SUPPLIER_DECLARED", note))} /> Origin is lab documented {!p.hasCert && <span className="text-slate">(needs certificate URL)</span>}</label>
      {err && <p className="error">{err}</p>}
    </div>
  );
}
