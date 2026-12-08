"use client";
import { useFormState, useFormStatus } from "react-dom";
import { requestPasswordReset, type ResetState } from "@/app/actions/password";

export function ForgotForm() {
  const [state, action] = useFormState<ResetState, FormData>(requestPasswordReset, {});
  if (state.ok) {
    return (
      <div className="mt-6 grid gap-5" role="status">
        <p className="status-ok !h-auto !py-2 !whitespace-normal !rounded-xl">{state.message}</p>
        <a href="/login" className="btn-secondary btn-sm w-fit">Back to sign in</a>
      </div>
    );
  }
  return (
    <form action={action} className="mt-6 grid gap-5" noValidate>
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" autoComplete="email" required className="field" />
        {state.error && <p className="error">{state.error}</p>}
      </div>
      <div className="flex items-center gap-3 flex-wrap">
        <Submit />
        <a href="/login" className="btn-quiet btn-sm">Back to sign in</a>
      </div>
    </form>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return <button type="submit" className="btn-primary" disabled={pending}>{pending ? "Sending..." : "Email me a link"}</button>;
}
