"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFormState, useFormStatus } from "react-dom";
import { saveMailSettings, sendTestEmail, type MailFormState, sendWeeklyReportNow } from "@/app/actions/settings";

type Current = { from: string; adminTo: string; replyTo: string; stream: string; tokenHint: string | null };

export function MailSettingsForm({ current }: { current: Current }) {
  const [state, action] = useFormState<MailFormState, FormData>(saveMailSettings, {});
  return (
    <form action={action} className="mt-7 grid gap-5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label htmlFor="token" className="label">Postmark server API token</label>
        <input id="token" name="token" type="password" autoComplete="off" spellCheck={false} placeholder={current.tokenHint ? "Saved (" + current.tokenHint + "). Paste a new one to replace it" : "Paste the Server API token"} className="field font-mono" />
        <p className="hint">Leave blank to keep the saved token.</p>
        {current.tokenHint && (
          <label className="mt-2 flex items-center gap-2 text-[13px] text-slate">
            <input type="checkbox" name="clearToken" value="1" /> Remove the saved token
          </label>
        )}
      </div>
      <Field id="from" label="From address" defaultValue={current.from} hint="On a domain verified in Postmark, e.g. Seylora <notifications@seyloragems.com>" />
      <Field id="replyTo" label="Reply-to address" defaultValue={current.replyTo} hint="Where replies from suppliers and retailers land." />
      <Field id="adminTo" label="Admin alert recipients" defaultValue={current.adminTo} hint="Comma separated: new applications, reservations, orders." />
      <Field id="stream" label="Message stream" defaultValue={current.stream} hint="Postmark transactional stream, usually outbound." />
      <div className="sm:col-span-2 flex items-center gap-4 flex-wrap">
        <Save />
        {state.error && <p className="error !mt-0">{state.error}</p>}
        {state.ok && <p className="status-ok">{state.message}</p>}
      </div>
    </form>
  );
}

function Field({ id, label, defaultValue, hint }: { id: string; label: string; defaultValue: string; hint: string }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} name={id} defaultValue={defaultValue} className="field" autoComplete="off" />
      <p className="hint">{hint}</p>
    </div>
  );
}

function Save() {
  const { pending } = useFormStatus();
  return <button type="submit" className="btn-primary btn-sm" disabled={pending}>{pending ? "Saving..." : "Save email settings"}</button>;
}

export function WeeklyReportButton({ disabled }: { disabled?: boolean }) {
  const [pending, start] = useTransition();
  const [res, setRes] = useState<MailFormState | null>(null);
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <button type="button" className="btn-secondary btn-sm" disabled={disabled || pending} onClick={() => start(async () => { setRes(await sendWeeklyReportNow()); })}>
        {pending ? "Sending..." : "Send this week's update now"}
      </button>
      {res?.ok && <span className="text-[13px] text-ok">{res.message}</span>}
      {res?.error && <span className="text-[13px] text-danger">{res.error}</span>}
    </div>
  );
}

export function TestEmailButton({ disabled }: { disabled?: boolean }) {
  const [pending, start] = useTransition();
  const [res, setRes] = useState<MailFormState | null>(null);
  const router = useRouter();
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <button type="button" className="btn-secondary btn-sm" disabled={disabled || pending} onClick={() => start(async () => { setRes(await sendTestEmail()); router.refresh(); })}>
        {pending ? "Sending..." : "Send test email"}
      </button>
      {res?.ok && <span className="text-[13px] text-ok">{res.message}</span>}
      {res?.error && <span className="text-[13px] text-danger">{res.error}</span>}
    </div>
  );
}
