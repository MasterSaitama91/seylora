"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createRetailerFeed, revokeRetailerFeed, setRetailerFeedMedia } from "@/app/actions/feeds";

export type FeedInfo = { url: string | null; fullMediaOnly: boolean; fetches: number; lastFetchAt: string | null; lastRows: number | null } | null;

function ago(iso: string | null) {
  if (!iso) return "never fetched";
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (m < 1) return "fetched just now";
  if (m < 60) return `fetched ${m} min ago`;
  if (m < 48 * 60) return `fetched ${Math.round(m / 60)} h ago`;
  return `fetched ${Math.round(m / 1440)} days ago`;
}

export function RetailerFeed({ orgId, approved, canEdit, feed, counts }: { orgId: string; approved: boolean; canEdit: boolean; feed: FeedInfo; counts: { allListed: number; fullMedia: number } }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  const run = (fn: () => Promise<{ ok: boolean; message: string }>) =>
    start(async () => {
      try {
        const r = await fn();
        setMsg({ ok: r.ok, text: r.message });
        router.refresh();
      } catch (e) {
        setMsg({ ok: false, text: e instanceof Error ? e.message : "Action failed" });
      }
    });
  const copy = async (u: string) => {
    let done = false;
    try {
      await navigator.clipboard.writeText(u);
      done = true;
    } catch {
      // Fallback for browsers or frames where the async clipboard API is blocked.
      const ta = document.createElement("textarea");
      ta.value = u;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { done = document.execCommand("copy"); } catch { done = false; }
      ta.remove();
    }
    if (done) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      setMsg({ ok: false, text: "Copy was blocked by the browser. Click the link box, then press Ctrl+C (Cmd+C on Mac)." });
    }
  };

  if (!feed) {
    if (!approved) return <span className="text-[12px] text-slate">After approval</span>;
    if (!canEdit) return <span className="text-[12px] text-slate">No feed</span>;
    return (
      <div className="grid gap-1.5 min-w-[220px]">
        <button className="btn-secondary btn-sm justify-self-start" disabled={pending} onClick={() => run(() => createRetailerFeed(orgId))}>Create CSV feed link</button>
        <p className="text-[11px] text-slate">Starts with full-media stones only ({counts.fullMedia} of {counts.allListed} available now).</p>
        {msg && <p className={"text-[12px] " + (msg.ok ? "text-ok" : "text-danger")}>{msg.text}</p>}
      </div>
    );
  }

  return (
    <div className="grid gap-1.5 w-[300px]">
      {feed.url ? (
        <div className="grid gap-1.5">
          <input
            readOnly
            value={feed.url}
            title={feed.url}
            onFocus={(e) => e.currentTarget.select()}
            onClick={(e) => e.currentTarget.select()}
            className="w-full min-w-0 rounded-md bg-white/5 border border-white/10 px-2 py-1.5 text-[11px] font-mono text-white/85 outline-none focus:border-goldl/50"
          />
          <div className="flex items-center gap-2">
            <button type="button" className="btn-secondary btn-sm" onClick={() => copy(feed.url!)}>{copied ? "Copied ✓" : "Copy link"}</button>
            <a className="btn-quiet btn-sm" href={feed.url} target="_blank" rel="noopener">Open CSV</a>
          </div>
        </div>
      ) : (
        <span className="text-[12px] text-danger">Link unreadable (secret changed). Regenerate it.</span>
      )}
      <div className="text-[11px] text-slate tnum">
        <span className={feed.lastFetchAt && Date.now() - new Date(feed.lastFetchAt).getTime() < 26 * 3_600_000 ? "text-ok" : ""}>{ago(feed.lastFetchAt)}</span>
        {" · "}{feed.fetches} fetches{feed.lastRows !== null ? ` · ${feed.lastRows} rows last time` : ""}
      </div>
      {canEdit && (
        <>
          <label className="flex items-center gap-1.5 text-[12px]">
            <input type="checkbox" checked={feed.fullMediaOnly} disabled={pending} onChange={(e) => run(() => setRetailerFeedMedia(orgId, e.target.checked))} />
            Full media only (5 photos + video)
          </label>
          <p className="text-[11px] text-slate tnum">{feed.fullMediaOnly ? `${counts.fullMedia} available stones qualify` : `All ${counts.allListed} available stones on the site`}</p>
          <div className="flex gap-2">
            <button className="btn-quiet btn-sm" disabled={pending} onClick={() => { if (confirm("Create a new link? The current link stops working immediately, so the retailer must update their importer.")) run(() => createRetailerFeed(orgId, true)); }}>New link</button>
            <button className="btn-quiet btn-sm text-danger" disabled={pending} onClick={() => { if (confirm("Revoke this feed? The retailer's importer will stop receiving stock and prices.")) run(() => revokeRetailerFeed(orgId)); }}>Revoke</button>
          </div>
        </>
      )}
      {pending && <p className="text-[12px] text-slate">Working...</p>}
      {msg && <p className={"text-[12px] " + (msg.ok ? "text-ok" : "text-danger")}>{msg.text}</p>}
    </div>
  );
}
