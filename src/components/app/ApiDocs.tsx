import { CODE, ENDPOINTS, ERRORS, SAMPLE_GEM_RESPONSE, SANDBOX_NOTE } from "@/content/api-docs";

export function ApiDocs({ compact = false }: { compact?: boolean }) {
  return (
    <div className="grid gap-10">
      <div className="panel overflow-hidden">
        <table className="table">
          <thead><tr><th>Method</th><th>Path</th><th>Scope</th><th>Description</th></tr></thead>
          <tbody>{ENDPOINTS.map((e) => <tr key={e.method + e.path}><td><code className="text-[12px] font-semibold">{e.method}</code></td><td><code className="text-[13px]">{e.path}</code></td><td><code className="text-[12px] text-slate">{e.scope}</code></td><td className="text-slate">{e.desc}</td></tr>)}</tbody>
        </table>
      </div>
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="text-[18px] font-semibold">Authentication and limits</h2>
          <ul className="mt-3 text-[15px] leading-relaxed text-slate list-disc pl-5 space-y-1.5">
            <li>Send <code>Authorization: Bearer &lt;key&gt;</code>. Keys start with <code>gsn_live_</code> or <code>gsn_test_</code> (sandbox), are scoped, and are shown once at creation. Never put a key in a URL or a browser bundle.</li>
            <li>{SANDBOX_NOTE}</li>
            <li>120 requests per minute per key. Responses carry <code>x-request-id</code>; quote it when you contact support.</li>
            <li>All timestamps are UTC ISO 8601. Money is <code>{`{ amount, currency, basis }`}</code> with two decimals, per stone.</li>
            <li>Pagination is cursor based. <code>next_cursor</code> is null on the last page.</li>
            <li>Idempotency: pass <code>idempotency_key</code> on reservations and orders; replays return the original resource.</li>
            <li>Versioning: breaking changes ship under <code>/api/v2</code>; v1 is supported for at least 12 months after a successor is announced.</li>
          </ul>
          <h2 className="text-[18px] font-semibold mt-8">Errors</h2>
          <div className="panel overflow-hidden mt-3"><table className="table"><thead><tr><th>Status</th><th>Code</th><th>Meaning</th></tr></thead><tbody>{ERRORS.map((e) => <tr key={e[0]}><td className="tnum">{e[0]}</td><td><code className="text-[12px]">{e[1]}</code></td><td className="text-slate">{e[2]}</td></tr>)}</tbody></table></div>
          <pre className="mt-3 panel p-4 text-[12.5px] overflow-x-auto"><code>{`{ "error": { "code": "not_available", "message": "This gemstone is no longer available to reserve", "details": null, "request_id": "a1b2c3d4e5f6a7b8" } }`}</code></pre>
        </div>
        <div>
          <h2 className="text-[18px] font-semibold">Sample gemstone</h2>
          <pre className="mt-3 panel p-4 text-[12.5px] leading-relaxed overflow-x-auto"><code>{SAMPLE_GEM_RESPONSE}</code></pre>
        </div>
      </div>
      {!compact && (
        <div>
          <h2 className="text-[18px] font-semibold">Examples</h2>
          <div className="mt-3 grid gap-4 lg:grid-cols-2">
            {(["curl", "js", "php", "python", "webhook"] as const).map((k) => (
              <div key={k} className="panel overflow-hidden"><div className="px-4 h-9 flex items-center text-[12px] text-slate border-b border-rule bg-sunken/60">{{ curl: "curl", js: "JavaScript", php: "PHP", python: "Python", webhook: "Webhook verification" }[k]}</div><pre className="p-4 text-[12.5px] leading-relaxed overflow-x-auto"><code>{CODE[k]}</code></pre></div>
            ))}
          </div>
          <h2 className="text-[18px] font-semibold mt-8">Integration checklist</h2>
          <ol className="mt-3 text-[15px] leading-relaxed text-slate list-decimal pl-5 space-y-1.5">
            <li>Create a sandbox key in Developers and pull <code>/gemstones</code>.</li>
            <li>Store <code>id</code> and <code>change_seq</code>; poll <code>/gemstones/changes</code> every few minutes.</li>
            <li>Show <code>availability.available</code> as reservable, not as in-stock. Hide stones whose <code>feed_status</code> is stale.</li>
            <li>On checkout, POST a reservation with an idempotency key; handle 409 by refreshing the listing.</li>
            <li>Register a webhook and verify signatures; act on <code>reservation.confirmed</code> before charging your customer.</li>
            <li>Rotate to a live key after approval; revoke the sandbox key.</li>
          </ol>
        </div>
      )}
    </div>
  );
}
