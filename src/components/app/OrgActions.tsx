"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setOrgStatus, resendOrgEmail } from "@/app/actions/admin";

export function OrgActions({ orgId, status }: { orgId: string; status: string }) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();
  const run = (fn: () => Promise<{ ok: boolean; message: string }>, clearNote = false) =>
    start(async () => {
      try {
        const res = await fn();
        setMsg({ ok: res.ok, text: res.message });
        if (res.ok && clearNote) setNote("");
        router.refresh();
      } catch (e) {
        setMsg({ ok: false, text: e instanceof Error ? e.message : "Action failed" });
      }
    });
  const act = (s: "APPROVED" | "REJECTED" | "SUSPENDED") => run(() => setOrgStatus(orgId, s, note.trim() || undefined), true);
  return (
    <div className="grid gap-2 min-w-[250px]">
      <div className="flex flex-wrap items-center gap-2">
        {status !== "APPROVED" && <button className="btn-primary btn-sm" disabled={pending} onClick={() => act("APPROVED")}>{status === "APPLICANT" ? "Approve" : "Reinstate"}</button>}
        {status === "APPLICANT" && <button className="btn-danger btn-sm" disabled={pending} onClick={() => { if (confirm("Reject this application? The applicant is emailed" + (note.trim() ? " with your note." : "."))) act("REJECTED"); }}>Reject</button>}
        {status === "APPROVED" && <button className="btn-secondary btn-sm" disabled={pending} onClick={() => { if (confirm("Suspend this organization? Their access stops immediately and they are emailed.")) act("SUSPENDED"); }}>Suspend</button>}
        {status !== "APPLICANT" && <button className="btn-quiet btn-sm" disabled={pending} title="Send the approval, rejection or suspension email again" onClick={() => run(() => resendOrgEmail(orgId))}>Resend email</button>}
      </div>
      <input className="field !h-9 !text-[13px] !rounded-lg" placeholder="Note to the applicant (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      {pending && <p className="text-[12px] text-slate">Working...</p>}
      {msg && <p className={"text-[12px] " + (msg.ok ? "text-ok" : "text-danger")}>{msg.text}</p>}
    </div>
  );
}
