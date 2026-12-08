"use client";
import { useState, useTransition } from "react";
import { syncFeedNow } from "@/app/actions/admin";
import { useRouter } from "next/navigation";
export function SyncButton({ feedId }: { feedId: string }) {
  const [p, start] = useTransition();
  const [m, setM] = useState<string | null>(null);
  const r = useRouter();
  return <span className="inline-flex items-center gap-2"><button className="btn-secondary btn-sm" disabled={p} onClick={() => start(async () => { const res = await syncFeedNow(feedId); setM(res.message); r.refresh(); })}>{p ? "Syncing…" : "Sync now"}</button>{m && <span className="text-[12px] text-slate max-w-[220px] truncate" title={m}>{m}</span>}</span>;
}
