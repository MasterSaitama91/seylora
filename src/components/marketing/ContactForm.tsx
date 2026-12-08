"use client";
import { useState } from "react";
import { useFormState, useFormStatus } from "react-dom";
import { submitContact, type ContactState } from "@/app/actions/contact";

const TOPICS = [
  { key: "general", label: "General", hint: "Questions about Seylora, partnerships or anything else." },
  { key: "supplier", label: "Supplier", hint: "Tell us what you sell (stone types, typical sizes) and where you are based. You can write in Sinhala or English." },
  { key: "retailer", label: "Retailer", hint: "Tell us about your store or website and the stones you are looking for." },
  { key: "investor", label: "Investor", hint: "Tell us a little about yourself and what you would like to discuss." },
] as const;

function Send() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="btn-primary">{pending ? "Sending..." : "Send message"}</button>;
}

export function ContactForm({ question, token, defaultTopic, stone, inbox }: { question: string; token: string; defaultTopic: string; stone?: string; inbox: string }) {
  const [state, action] = useFormState<ContactState, FormData>(submitContact, { ok: false, question, token });
  const [topic, setTopic] = useState(TOPICS.some((t) => t.key === defaultTopic) ? defaultTopic : "general");
  const hint = TOPICS.find((t) => t.key === topic)?.hint;

  if (state.ok) {
    return (
      <div className="panel p-8 lg:p-10" role="status">
        <p className="eyebrow">Message received</p>
        <h2 className="mt-4 font-display text-[32px] leading-tight text-white">Thank you. Your message is with the team.</h2>
        <p className="mt-3 text-[15px] text-slate leading-relaxed max-w-[52ch]">We reply by email from {inbox}. If it is urgent, you can also write to that address directly.</p>
      </div>
    );
  }

  const err = (f: string) => (state.field === f ? " !border-danger/70" : "");
  return (
    <form action={action} className="panel p-6 lg:p-8 grid gap-5" noValidate>
      <fieldset>
        <legend className="label">What is this about?</legend>
        <div className="mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup">
          {TOPICS.map((t) => (
            <label key={t.key} className={"cursor-pointer rounded-xl border px-3 py-2.5 text-center text-[14px] transition-colors " + (topic === t.key ? "border-goldl/60 bg-goldl/10 text-white" : "border-white/12 bg-white/[0.03] text-white/70 hover:border-white/25")}>
              <input type="radio" name="topic" value={t.key} checked={topic === t.key} onChange={() => setTopic(t.key)} className="sr-only" />
              {t.label}
            </label>
          ))}
        </div>
        {hint && <p className="mt-2 text-[13px] text-slate">{hint}</p>}
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div><label className="label" htmlFor="c-name">Your name *</label><input id="c-name" name="name" required autoComplete="name" className={"field h-11" + err("name")} /></div>
        <div><label className="label" htmlFor="c-email">Email *</label><input id="c-email" name="email" type="email" required autoComplete="email" className={"field h-11" + err("email")} /></div>
        <div><label className="label" htmlFor="c-company">{topic === "supplier" ? "Business name" : topic === "retailer" ? "Store or website" : "Company"}</label><input id="c-company" name="company" autoComplete="organization" className="field h-11" /></div>
        <div><label className="label" htmlFor="c-country">Country</label><input id="c-country" name="country" autoComplete="country-name" className="field h-11" defaultValue={topic === "supplier" ? "Sri Lanka" : ""} key={topic === "supplier" ? "lk" : "x"} /></div>
        <div><label className="label" htmlFor="c-phone">Phone or WhatsApp</label><input id="c-phone" name="phone" type="tel" autoComplete="tel" className="field h-11" /></div>
        <div><label className="label" htmlFor="c-subject">Subject</label><input id="c-subject" name="subject" className="field h-11" defaultValue={stone ? `Question about listing ${stone}` : ""} /></div>
      </div>
      <div><label className="label" htmlFor="c-message">Message *</label><textarea id="c-message" name="message" required rows={6} className={"field py-3 min-h-[150px]" + err("message")} /></div>

      <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
        <label htmlFor="c-website">Website</label>
        <input id="c-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <input type="hidden" name="token" value={state.token ?? token} />
      {stone && <input type="hidden" name="stone" value={stone} />}

      <div className="grid gap-5 sm:grid-cols-[1fr_auto] items-end">
        <div>
          <label className="label" htmlFor="c-answer">Quick check: {state.question ?? question} *</label>
          <input id="c-answer" name="answer" required inputMode="numeric" autoComplete="off" placeholder="Answer in numbers or words" className={"field h-11 max-w-[260px]" + err("answer")} key={state.token ?? token} />
        </div>
        <Send />
      </div>
      {state.error && <p className="text-[14px] text-danger" role="alert">{state.error}</p>}
      <p className="text-[12.5px] text-slate">We use your details only to reply to this message. See the <a href="/policies/privacy" className="underline underline-offset-2">privacy policy</a>.</p>
    </form>
  );
}
