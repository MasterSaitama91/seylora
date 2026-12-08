"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useFormState, useFormStatus } from "react-dom";
import { resetPassword, type ResetState } from "@/app/actions/password";

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useFormState<ResetState, FormData>(resetPassword, {});
  const router = useRouter();
  useEffect(() => { if (state.ok) router.push("/login?reset=1"); }, [state.ok, router]);
  return (
    <form action={action} className="mt-6 grid gap-5" noValidate>
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="password" className="label">New password</label>
        <input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required className="field" />
        <p className="hint">At least 10 characters.</p>
      </div>
      <div>
        <label htmlFor="confirm" className="label">Repeat new password</label>
        <input id="confirm" name="confirm" type="password" autoComplete="new-password" required className="field" />
      </div>
      {state.error && <p className="error">{state.error}</p>}
      {state.ok && <p className="status-ok">Password updated. Redirecting...</p>}
      <Submit />
    </form>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return <button type="submit" className="btn-primary w-fit" disabled={pending}>{pending ? "Saving..." : "Save new password"}</button>;
}
