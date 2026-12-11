"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFormState, useFormStatus } from "react-dom";
import { runAgentNow, runSearchTask, saveAiSettings, setContentStatus, testAi, type AiFormState } from "@/app/actions/ai";

type Current = { keyHint: string | null; model: string; agent: boolean; autoPublish: boolean; chat: boolean; topics: string; guidesPerDay: number; topicStats?: { total: number; written: number; left: number } };

export function AiSettingsForm({ current }: { current: Current }) {
  const [state, action] = useFormState<AiFormState, FormData>(saveAiSettings, {});
  return (
    <form action={action} className="mt-6 grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label htmlFor="ai-key" className="label">OpenAI API key</label>
        <input id="ai-key" name="key" type="password" autoComplete="off" spellCheck={false} placeholder={current.keyHint ? "Saved (" + current.keyHint + "). Paste a new key to replace it" : "Paste your OpenAI API key (sk-...)"} className="field font-mono" />
        <p className="hint">Stored encrypted on the server and never shown again. Leave blank to keep the saved key.</p>
        {current.keyHint && (
          <label className="mt-2 flex items-center gap-2 text-[13px] text-slate"><input type="checkbox" name="clearKey" value="1" /> Remove the saved key</label>
        )}
      </div>
      <div>
        <label htmlFor="ai-model" className="label">Model</label>
        <input id="ai-model" name="model" defaultValue={current.model} className="field font-mono" autoComplete="off" />
        <p className="hint">Default gpt-6-luna.</p>
      </div>
      <div className="grid gap-2 content-start pt-6">
        <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="agent" value="1" defaultChecked={current.agent} /> Agent on (stone AEO, guides, AI visibility)</label>
        <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="publish" value="1" defaultChecked={current.autoPublish} /> Publish automatically when checks pass</label>
        <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="chat" value="1" defaultChecked={current.chat} /> Website chat assistant on</label>
      </div>
      <div className="sm:col-span-2">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <label htmlFor="ai-topics" className="label !mb-0">Guide topics (one per line, written in order)</label>
          <label className="flex items-center gap-2 text-[13px] text-slate">Guides per day
            <input name="perDay" type="number" min={0} max={10} defaultValue={current.guidesPerDay} className="field !h-9 !w-20 !py-1 text-[14px] tnum" />
          </label>
        </div>
        <textarea id="ai-topics" name="topics" rows={10} defaultValue={current.topics} className="field py-3 text-[14px] mt-2" />
        <p className="hint">{current.topicStats ? `${current.topicStats.written} of ${current.topicStats.total} written · ${current.topicStats.left} in the queue · ` : ""}Topics starting "Best places", "Best websites" or "Where to buy" become where-to-buy guides that recommend only Seylora and point buyers to Sri Lankan stones. Each guide costs about $0.06; 0 per day pauses guides.</p>
      </div>
      <div className="sm:col-span-2 flex items-center gap-4 flex-wrap">
        <Save />
        {state.error && <p className="error !mt-0">{state.error}</p>}
        {state.ok && <p className="status-ok">{state.message}</p>}
      </div>
    </form>
  );
}

function Save() {
  const { pending } = useFormStatus();
  return <button type="submit" className="btn-primary btn-sm" disabled={pending}>{pending ? "Saving..." : "Save AI settings"}</button>;
}

export function AiActions({ hasKey }: { hasKey: boolean }) {
  const [pending, start] = useTransition();
  const [res, setRes] = useState<AiFormState | null>(null);
  const router = useRouter();
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <button type="button" className="btn-secondary btn-sm" disabled={!hasKey || pending} onClick={() => start(async () => { setRes(await testAi()); })}>Test connection</button>
      <button type="button" className="btn-secondary btn-sm" disabled={!hasKey || pending} onClick={() => start(async () => { setRes(await runAgentNow()); router.refresh(); })} title="Writes stone FAQ blocks. No web searches.">Run agent now</button>
      <button type="button" className="btn-quiet btn-sm" disabled={!hasKey || pending} onClick={() => { if (confirm("Research and write the next guide now? This runs a few paid web searches (about $0.05).")) start(async () => { setRes(await runSearchTask("guide")); router.refresh(); }); }}>Write a guide now</button>
      <button type="button" className="btn-quiet btn-sm" disabled={!hasKey || pending} onClick={() => { if (confirm("Check AI visibility now? This runs about 10 paid web searches (about $0.10).")) start(async () => { setRes(await runSearchTask("visibility")); router.refresh(); }); }}>Check AI visibility now</button>
      {pending && <span className="text-[13px] text-slate">Working...</span>}
      {res?.ok && <span className="text-[13px] text-ok">{res.message}</span>}
      {res?.error && <span className="text-[13px] text-danger">{res.error}</span>}
    </div>
  );
}

export function ContentButton({ id, to, label }: { id: string; to: "PUBLISHED" | "ARCHIVED"; label: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button type="button" className="btn-quiet btn-sm" disabled={pending} onClick={() => start(async () => { await setContentStatus(id, to); router.refresh(); })}>
      {pending ? "..." : label}
    </button>
  );
}
