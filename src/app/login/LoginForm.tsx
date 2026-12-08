"use client";
import { useFormState, useFormStatus } from "react-dom";
import { loginAction } from "@/app/actions/session";

export function LoginForm() {
  const [state, action] = useFormState(loginAction, {});
  return (
    <form action={action} className="mt-6 grid gap-4">
      <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" className="field" autoComplete="email" required /></div>
      <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" className="field" autoComplete="current-password" required /></div>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <Submit />
      <a href="/forgot-password" className="text-[14px] text-slate hover:text-goldl">Forgot password?</a>
    </form>
  );
}
function Submit() {
  const { pending } = useFormStatus();
  return <button className="btn-primary" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>;
}
