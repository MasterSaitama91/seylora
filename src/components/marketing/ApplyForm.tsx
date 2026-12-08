"use client";
import { useFormState, useFormStatus } from "react-dom";
import type { ApplyState } from "@/app/actions/apply";

type Field = { name: string; label: string; type?: string; hint?: string; required?: boolean; options?: string[]; textarea?: boolean; autoComplete?: string };

export function ApplyForm({ action, fields, submitLabel }: { action: (s: ApplyState, fd: FormData) => Promise<ApplyState>; fields: Field[]; submitLabel: string }) {
  const [state, formAction] = useFormState(action, { ok: false });
  if (state.ok) return <div className="panel p-8" role="status"><h2 className="text-[20px] font-semibold">Application received</h2><p className="mt-3 text-[15px] leading-relaxed text-slate">{state.message}</p><a href="/login" className="btn-primary btn-sm mt-6">Sign in</a></div>;
  return (
    <form action={formAction} className="panel p-6 lg:p-8 grid gap-5 sm:grid-cols-2" noValidate>
      {fields.map((f) => {
        const err = state.errors?.[f.name];
        const id = `f-${f.name}`;
        return (
          <div key={f.name} className={f.textarea ? "sm:col-span-2" : ""}>
            <label htmlFor={id} className="label">{f.label}{f.required && <span aria-hidden className="text-danger"> *</span>}</label>
            {f.options ? (
              <select id={id} name={f.name} className="field" required={f.required} aria-invalid={!!err} aria-describedby={err ? `${id}-err` : undefined}>
                <option value="">Select…</option>{f.options.map((o) => <option key={o}>{o}</option>)}
              </select>
            ) : f.textarea ? (
              <textarea id={id} name={f.name} className="field-textarea" aria-invalid={!!err} />
            ) : (
              <input id={id} name={f.name} type={f.type ?? "text"} className="field" required={f.required} autoComplete={f.autoComplete} aria-invalid={!!err} aria-describedby={err ? `${id}-err` : f.hint ? `${id}-hint` : undefined} />
            )}
            {err ? <p id={`${id}-err`} className="error">{err}</p> : f.hint ? <p id={`${id}-hint`} className="hint">{f.hint}</p> : null}
          </div>
        );
      })}
      <div className="sm:col-span-2 flex items-center gap-4 flex-wrap"><Submit label={submitLabel} /><span className="text-[13px] text-slate">By applying you agree to the draft terms; nothing is committed until approval.</span></div>
    </form>
  );
}
function Submit({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" className="btn-primary" disabled={pending}>{pending ? "Sending…" : label}</button>;
}
