"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useFormState, useFormStatus } from "react-dom";
import { createAccount, resendInvite, type CreateAccountState } from "@/app/actions/accounts";

type Kind = "SUPPLIER" | "RETAILER" | "OPS";
const KINDS: { v: Kind; label: string; hint: string }[] = [
  { v: "SUPPLIER", label: "Supplier", hint: "Lists stones. Never sees retail prices." },
  { v: "RETAILER", label: "Retailer", hint: "Approved trade buyer: sees prices and can use the API." },
  { v: "OPS", label: "Operations staff", hint: "Admin area access, without SuperAdmin-only controls." },
];

function F({ name, label, err, ...rest }: { name: string; label: string; err?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={"ca-" + name} className="label">{label}</label>
      <input id={"ca-" + name} name={name} className="field h-10 !text-[14px]" {...rest} />
      {err && <p className="error mt-1">{err}</p>}
    </div>
  );
}

export function CreateAccountForm({ initialKind }: { initialKind?: Kind }) {
  const [state, action] = useFormState<CreateAccountState, FormData>(createAccount, {});
  const [kind, setKind] = useState<Kind>(initialKind ?? "SUPPLIER");
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const e = state.errors ?? {};
  useEffect(() => { if (state.ok) { formRef.current?.reset(); router.refresh(); } }, [state, router]);
  return (
    <form ref={formRef} action={action} className="panel p-5 grid gap-4 h-fit" noValidate>
      <div>
        <h2 className="font-medium text-[15px]">Create account</h2>
        <p className="text-[12px] text-slate mt-1">Approved straight away. The person gets an email to set their own password.</p>
      </div>
      <div>
        <label className="label">Account type</label>
        <div className="grid grid-cols-3 gap-2">
          {KINDS.map((k) => (
            <button type="button" key={k.v} onClick={() => setKind(k.v)} className={"rounded-xl border px-3 py-2 text-left text-[13px] transition " + (kind === k.v ? "border-[rgba(242,217,159,0.7)] bg-white/[0.07] text-white" : "border-white/10 text-white/70 hover:border-white/25")}>
              {k.label}
            </button>
          ))}
        </div>
        <p className="hint mt-1">{KINDS.find((k) => k.v === kind)?.hint}</p>
        <input type="hidden" name="kind" value={kind} />
      </div>

      {kind !== "OPS" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><F name="company" label="Business name" err={e.company} /></div>
          <F name="country" label="Country" defaultValue={kind === "SUPPLIER" ? "Sri Lanka" : ""} err={e.country} />
          <F name="city" label="City (optional)" err={e.city} />
          <div className="sm:col-span-2"><F name="website" label="Website (optional)" placeholder="example.com" err={e.website} /></div>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <F name="name" label={kind === "OPS" ? "Full name" : "Contact name"} err={e.name} />
        <F name="phone" label="Phone (optional)" err={e.phone} />
        <div className="sm:col-span-2"><F name="email" type="email" label="Sign-in email" autoComplete="off" err={e.email} /></div>
      </div>

      {kind === "SUPPLIER" && (
        <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
          <F name="specialties" label="Specialties" placeholder="sapphire, ruby" err={e.specialties} />
          <F name="years" label="Years in business" inputMode="numeric" err={e.years} />
        </div>
      )}
      {kind === "RETAILER" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <F name="businessType" label="Business type" placeholder="Online jeweler" err={e.businessType} />
          <F name="platform" label="Platform (optional)" placeholder="Shopify" err={e.platform} />
        </div>
      )}
      {kind !== "OPS" && <F name="notes" label="Internal note (optional, not emailed)" err={e.notes} />}

      {state.ok === false && !Object.keys(e).length && state.message && <p className="error">{state.message}</p>}
      {state.ok && <p className={"text-[13px] " + (state.message?.includes("No email") || state.message?.includes("failed") ? "text-warn" : "text-ok")}>{state.message}</p>}
      <Submit />
    </form>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return <button className="btn-primary btn-sm w-fit" disabled={pending}>{pending ? "Creating…" : "Create account and send invite"}</button>;
}

export function ResendInvite({ userId }: { userId: string }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();
  return (
    <div className="grid gap-1">
      <button className="btn-quiet btn-sm w-fit" disabled={pending} onClick={() => start(async () => { const r = await resendInvite(userId); setMsg({ ok: r.ok, text: r.message }); router.refresh(); })}>{pending ? "Sending…" : "Resend invite"}</button>
      {msg && <p className={"text-[11px] max-w-[220px] " + (msg.ok ? "text-ok" : "text-danger")}>{msg.text}</p>}
    </div>
  );
}
