"use client";
import { useFormState, useFormStatus } from "react-dom";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createApiKey, revokeApiKey, createWebhook, deleteWebhook } from "@/app/actions/retailer";

const SCOPES = ["catalog:read", "reservations:write", "orders:write", "webhooks:write"];

function Sub({ label }: { label: string }) { const { pending } = useFormStatus(); return <button className="btn-primary btn-sm" disabled={pending}>{pending ? "…" : label}</button>; }

export function ApiKeyForm() {
  const [s, action] = useFormState(createApiKey, {});
  if (s.key) return <div className="rounded bg-sunken p-4 text-[13px]"><p className="font-medium">Copy your key now. It will not be shown again.</p><code className="block mt-2 break-all select-all bg-surface border border-rule rounded-sm p-2">{s.key}</code><a href="/retailer/developers" className="btn-quiet btn-sm mt-3">Done</a></div>;
  return (
    <form action={action} className="grid gap-3 text-[13px]">
      <div className="flex flex-wrap gap-2 items-end"><div><label className="label">Key name</label><input name="name" className="field h-9 w-48" placeholder="Shopify integration" /></div><label className="flex items-center gap-2 h-9"><input type="checkbox" name="sandbox" value="1" defaultChecked /> Sandbox key</label></div>
      <div className="flex flex-wrap gap-3">{SCOPES.map((sc) => <label key={sc} className="flex items-center gap-1.5"><input type="checkbox" name="scopes" value={sc} defaultChecked={sc === "catalog:read"} /> <code>{sc}</code></label>)}</div>
      {s.error && <p className="error">{s.error}</p>}
      <div><Sub label="Create key" /></div>
    </form>
  );
}
export function RevokeKey({ id }: { id: string }) {
  const [p, start] = useTransition(); const r = useRouter();
  return <button className="btn-quiet btn-sm text-danger" disabled={p} onClick={() => { if (confirm("Revoke this key? Integrations using it stop immediately.")) start(async () => { await revokeApiKey(id); r.refresh(); }); }}>Revoke</button>;
}
export function WebhookForm({ events }: { events: string[] }) {
  const [s, action] = useFormState(createWebhook, {});
  if (s.secret) return <div className="rounded bg-sunken p-4 text-[13px]"><p className="font-medium">Signing secret (shown once). Verify <code>x-gsn-signature</code> with it.</p><code className="block mt-2 break-all select-all bg-surface border border-rule rounded-sm p-2">{s.secret}</code><a href="/retailer/developers" className="btn-quiet btn-sm mt-3">Done</a></div>;
  return (
    <form action={action} className="grid gap-3 text-[13px]">
      <div><label className="label">Endpoint URL (https)</label><input name="url" className="field h-9" placeholder="https://yourshop.com/webhooks/gsn" /></div>
      <div className="flex flex-wrap gap-3">{events.map((e) => <label key={e} className="flex items-center gap-1.5"><input type="checkbox" name="events" value={e} defaultChecked /> <code>{e}</code></label>)}</div>
      {s.error && <p className="error">{s.error}</p>}
      <div><Sub label="Add endpoint" /></div>
    </form>
  );
}
export function DeleteWebhook({ id }: { id: string }) {
  const [p, start] = useTransition(); const r = useRouter();
  return <button className="btn-quiet btn-sm text-danger" disabled={p} onClick={() => { if (confirm("Remove this endpoint?")) start(async () => { await deleteWebhook(id); r.refresh(); }); }}>Remove</button>;
}
export function TestConsole({ hasKeys }: { hasKeys: boolean }) {
  const [key, setKey] = useState(""); const [path, setPath] = useState("/api/v1/gemstones?limit=3"); const [method, setMethod] = useState("GET"); const [body, setBody] = useState('{ "gemstone_id": "gem_…" }'); const [out, setOut] = useState<string>(""); const [busy, setBusy] = useState(false);
  const run = async () => { setBusy(true); try { const res = await fetch(path, { method, headers: { Authorization: `Bearer ${key}`, ...(method === "POST" ? { "Content-Type": "application/json" } : {}) }, body: method === "POST" ? body : undefined }); const text = await res.text(); let pretty = text; try { pretty = JSON.stringify(JSON.parse(text), null, 2); } catch {} setOut(`HTTP ${res.status}\nx-request-id: ${res.headers.get("x-request-id")}\n\n${pretty}`); } catch (e) { setOut(String(e)); } finally { setBusy(false); } };
  return (
    <div className="panel">
      <div className="px-4 h-11 flex items-center border-b border-rule font-medium text-[14px]">Test console</div>
      <div className="p-4 grid gap-3 text-[13px]">
        {!hasKeys && <p className="text-slate">Create a sandbox key above, then paste it here. The key is used only in your browser for this request.</p>}
        <div className="flex flex-wrap gap-2"><input className="field h-9 flex-1 min-w-[260px]" placeholder="gsn_test_…" value={key} onChange={(e) => setKey(e.target.value)} type="password" autoComplete="off" /><select className="field h-9 w-24" value={method} onChange={(e) => setMethod(e.target.value)}><option>GET</option><option>POST</option></select><input className="field h-9 flex-1 min-w-[260px]" value={path} onChange={(e) => setPath(e.target.value)} /><button className="btn-primary btn-sm" onClick={run} disabled={busy || !key}>{busy ? "…" : "Send"}</button></div>
        <div className="flex flex-wrap gap-2">{["/api/v1/gemstones?limit=3", "/api/v1/gemstones/changes", "/api/v1/gemstones/gem_ID/availability", "/api/v1/reservations"].map((p) => <button key={p} className="status-neutral hover:bg-rule" onClick={() => { setPath(p); setMethod(p.endsWith("/reservations") ? "POST" : "GET"); }}>{p}</button>)}</div>
        {method === "POST" && <textarea className="field-textarea font-mono text-[12px] min-h-[70px]" value={body} onChange={(e) => setBody(e.target.value)} />}
        {out && <pre className="bg-sunken rounded p-3 text-[12px] overflow-x-auto max-h-[420px]">{out}</pre>}
      </div>
    </div>
  );
}
