"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type Msg = { role: "user" | "assistant"; text: string };

const GREETING: Msg = {
  role: "assistant",
  text: "Hi, I am the Seylora assistant. I can help you sell your gemstones as a supplier, or open a trade account as a jeweler.\nආයුබෝවන්! සිංහලෙන් හෝ ඉංග්‍රීසියෙන් ප්‍රශ්න අහන්න.",
};
const CHIPS = ["I want to sell my gemstones", "I am a jeweler looking for sapphires", "මැණික් විකුණන්නේ කොහොමද?", "Talk to the team"];
const KEY = "sy_chat_session";

/** Turns /paths and seyloragems.com links in a reply into links; keeps line breaks. */
function Rich({ text }: { text: string }) {
  const parts = text.split(/((?:https?:\/\/(?:www\.)?seyloragems\.com)?\/(?:apply\/(?:supplier|retailer)|contact(?:\?topic=[a-z]+)?|for-suppliers|for-retailers|gemstone-api|learn(?:\/[a-z0-9-]+)?|sapphires|rubies|search|[a-z]+(?:-[a-z]+)*-sapphires?))/gi);
  return (
    <>
      {parts.map((p, i) => {
        if (i % 2 === 1) {
          const href = p.replace(/^https?:\/\/(?:www\.)?seyloragems\.com/i, "") || "/";
          return <Link key={i} href={href} className="text-goldl underline underline-offset-2 break-all">{href}</Link>;
        }
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}

export function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([GREETING]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(KEY);
      if (raw) {
        const v = JSON.parse(raw) as { id: string; msgs: Msg[] };
        setSessionId(v.id);
        if (Array.isArray(v.msgs) && v.msgs.length) setMsgs(v.msgs);
      }
    } catch {
      /* storage blocked */
    }
  }, []);
  useEffect(() => {
    try {
      if (sessionId) sessionStorage.setItem(KEY, JSON.stringify({ id: sessionId, msgs: msgs.slice(-30) }));
    } catch {
      /* storage blocked */
    }
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [msgs, sessionId]);
  useEffect(() => {
    if (open) setTimeout(() => input.current?.focus(), 50);
  }, [open]);

  async function send(raw: string) {
    const m = raw.trim();
    if (!m || busy) return;
    setText("");
    setMsgs((x) => [...x, { role: "user", text: m }]);
    setBusy(true);
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: m, sessionId, page: pathname }) });
      const j = (await r.json()) as { reply?: string; sessionId?: string; handoff?: boolean };
      if (j.sessionId) setSessionId(j.sessionId);
      setMsgs((x) => [...x, { role: "assistant", text: j.reply || "Please write to us through /contact." }]);
      if (j.handoff) setMsgs((x) => [...x, { role: "assistant", text: "Thank you. Your details and this chat are with the team, and they will reply by email." }]);
    } catch {
      setMsgs((x) => [...x, { role: "assistant", text: "I could not connect. Please try again, or write to us through /contact." }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {!open && (
        <button type="button" onClick={() => setOpen(true)} aria-label="Open the Seylora assistant" className="fixed z-[70] bottom-5 right-5 flex items-center gap-2.5 rounded-full border border-goldl/40 bg-[rgba(9,14,26,0.92)] backdrop-blur-xl pl-3 pr-4 h-12 shadow-[0_18px_50px_-15px_rgba(0,0,0,0.9)] text-white hover:border-goldl/70">
          <span className="h-8 w-8 rounded-full grid place-items-center bg-[radial-gradient(circle_at_35%_30%,#7aa6ff,#1e5bff_55%,#0b2e8a)]" aria-hidden>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M4 5h16v10H8l-4 4V5z" stroke="white" strokeWidth="1.8" strokeLinejoin="round" /></svg>
          </span>
          <span className="text-[13.5px] font-medium">Ask Seylora</span>
          <span className="hidden sm:inline text-[12px] text-white/50">English · සිංහල</span>
        </button>
      )}
      {open && (
        <div role="dialog" aria-label="Seylora assistant" className="fixed z-[70] bottom-0 right-0 sm:bottom-5 sm:right-5 w-full sm:w-[380px] h-[min(620px,100dvh)] sm:h-[560px] flex flex-col sm:rounded-[20px] border border-white/12 bg-[rgba(8,12,22,0.98)] shadow-[0_40px_120px_-30px_rgba(0,0,0,0.95)] overflow-hidden">
          <div className="flex items-center gap-3 px-4 h-14 border-b border-white/[0.08]">
            <span className="h-8 w-8 rounded-full bg-[radial-gradient(circle_at_35%_30%,#7aa6ff,#1e5bff_55%,#0b2e8a)]" aria-hidden />
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-medium text-white leading-tight">Seylora assistant</p>
              <p className="text-[11.5px] text-white/50">Suppliers and retailers · English · සිංහල</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="h-8 w-8 grid place-items-center rounded-full hover:bg-white/10 text-white/70">
              <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden><path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
          </div>
          <div ref={list} className="flex-1 overflow-y-auto px-4 py-4 space-y-3" aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex"}>
                <p className={"max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed " + (m.role === "user" ? "bg-royal/80 text-white rounded-br-md" : "bg-white/[0.06] text-white/90 rounded-bl-md")}>
                  <Rich text={m.text} />
                </p>
              </div>
            ))}
            {busy && (
              <div className="flex"><span className="rounded-2xl rounded-bl-md bg-white/[0.06] px-3.5 py-3 text-white/60 text-[13px]">Typing...</span></div>
            )}
            {msgs.length <= 1 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {CHIPS.map((c) => (
                  <button key={c} type="button" onClick={() => send(c)} className="rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[12.5px] text-white/80 hover:border-goldl/50">{c}</button>
                ))}
              </div>
            )}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="border-t border-white/[0.08] p-3 flex items-end gap-2">
            <textarea
              ref={input}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }}
              rows={1}
              maxLength={1500}
              placeholder="Type in English or සිංහල"
              aria-label="Message"
              className="flex-1 resize-none max-h-28 rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2.5 text-[14px] text-white placeholder:text-white/40 outline-none focus:border-goldl/50"
            />
            <button type="submit" disabled={busy || !text.trim()} className="btn-primary btn-sm h-10">Send</button>
          </form>
          <p className="px-4 pb-3 text-[10.5px] text-white/35">AI assistant. Do not share bank, card or ID details. Prices are shown only to approved retailers.</p>
        </div>
      )}
    </>
  );
}
