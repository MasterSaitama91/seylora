"use client";
import { useFormState, useFormStatus } from "react-dom";
import { useState } from "react";
import { previewFeed } from "@/app/actions/supplier";
import { ActivateFeed } from "./SupplierActions";

type Feed = { id: string; name: string; sourceType: string; sheetId: string | null; sourceUrl: string | null; tabName: string | null; status: string } | null;

export function FeedSetup({ feed, serviceAccount }: { feed: Feed; serviceAccount: string | null }) {
  const [state, action] = useFormState(previewFeed, { ok: false });
  const [type, setType] = useState(feed?.sourceType === "CSV_URL" ? "CSV_URL" : "GOOGLE_SHEET");
  const feedId = state.feedId ?? feed?.id;
  return (
    <div className="grid gap-6">
      <form action={action} className="panel p-5 grid gap-4">
        <h2 className="font-medium text-[15px]">{feed ? "Your inventory sheet" : "Connect your inventory sheet"}</h2>
        <div><label className="label" htmlFor="name">Name for this feed</label><input id="name" name="name" defaultValue={feed?.name ?? "Main inventory"} className="field" /></div>
        <div><label className="label">Source</label>
          <div className="flex gap-4 text-[14px]"><label className="flex items-center gap-2"><input type="radio" name="sourceType" value="GOOGLE_SHEET" checked={type === "GOOGLE_SHEET"} onChange={() => setType("GOOGLE_SHEET")} /> Google Sheet</label><label className="flex items-center gap-2"><input type="radio" name="sourceType" value="CSV_URL" checked={type === "CSV_URL"} onChange={() => setType("CSV_URL")} /> CSV file URL</label></div></div>
        <div><label className="label" htmlFor="sheetUrl">{type === "GOOGLE_SHEET" ? "Google Sheets link" : "https:// link to a CSV"}</label><input id="sheetUrl" name="sheetUrl" defaultValue={feed?.sheetId ? `https://docs.google.com/spreadsheets/d/${feed.sheetId}/edit` : feed?.sourceUrl ?? ""} placeholder={type === "GOOGLE_SHEET" ? "https://docs.google.com/spreadsheets/d/…" : "https://…/inventory.csv"} className="field" /><p className="hint">{type === "GOOGLE_SHEET" ? (serviceAccount ? `Shared as Viewer with ${serviceAccount}` : "Sheet must be viewable by anyone with the link") : "The CSV must use the template's header row"}</p></div>
        {type === "GOOGLE_SHEET" && <div><label className="label" htmlFor="tabName">Tab name</label><input id="tabName" name="tabName" defaultValue={feed?.tabName ?? "Inventory"} className="field w-56" /></div>}
        <div className="flex items-center gap-3"><Submit /><span className="text-[13px] text-slate">Reads the sheet and checks each row. Nothing is imported yet.</span></div>
        {state.error && <p className="error whitespace-pre-line">{state.error}</p>}
      </form>

      {state.ok && (
        <div className="panel">
          <div className="px-4 h-11 flex items-center justify-between border-b border-rule"><span className="font-medium text-[14px]">Validation preview (first {state.rows!.length} rows)</span><span className="text-[13px] tnum text-slate">{state.rows!.filter((r) => r.ok && r.issues.length === 0).length} ready · {state.rows!.filter((r) => r.ok && r.issues.length > 0).length} draft · {state.rows!.filter((r) => !r.ok).length} invalid</span></div>
          {state.missing!.length > 0 && <p className="p-4 text-[13px] text-danger">Missing columns: {state.missing!.join(", ")}. Rename headers exactly as in the template.</p>}
          <table className="table"><thead><tr><th>SKU</th><th>Result</th><th>Notes</th></tr></thead><tbody>
            {state.rows!.map((r, i) => <tr key={i}><td className="font-medium">{r.sku || <span className="text-danger">(empty)</span>}</td><td>{!r.ok ? <span className="status-danger">will not import</span> : r.issues.length ? <span className="status-warn">draft until fixed</span> : <span className="status-ok">ready for review</span>}</td><td className="text-[12px] text-slate">{r.issues.join("; ")}</td></tr>)}
          </tbody></table>
          {feedId && <div className="p-4 border-t border-rule"><ActivateFeed feedId={feedId} /></div>}
        </div>
      )}
      {!state.ok && feed && feed.status !== "PENDING" && <p className="text-[13px] text-slate">Feed is {feed.status.toLowerCase()}. Re-run the check above after changing the sheet link.</p>}
    </div>
  );
}
function Submit() { const { pending } = useFormStatus(); return <button className="btn-primary" disabled={pending}>{pending ? "Checking…" : "Check the sheet"}</button>; }
