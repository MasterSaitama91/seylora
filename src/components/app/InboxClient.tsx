"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormState, useFormStatus } from "react-dom";
import { composeAction, replyAction, saveSignatureAction, type InboxFormState } from "@/app/actions/inbox";

export function FolderSelect({ value, options }: { value: string; options: { value: string; label: string }[] }) {
  const router = useRouter();
  return (
    <select aria-label="Folder" className="field qs-select flex-1 min-w-0" value={value} onChange={(e) => router.push("/admin/inbox?folder=" + e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** Sandboxed viewer for inbound HTML (no scripts); grows to fit the message. */
export function MessageFrame({ id }: { id: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [images, setImages] = useState(false);
  const [height, setHeight] = useState(180);
  const fit = () => {
    try {
      const d = ref.current?.contentDocument;
      if (d) setHeight(Math.min(5000, Math.max(80, d.documentElement.scrollHeight + 6)));
    } catch {
      /* cross-origin: keep default height */
    }
  };
  return (
    <div>
      <iframe
        ref={ref}
        title="Email message"
        src={"/admin/inbox/msg/" + id + (images ? "?images=1" : "")}
        sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
        onLoad={fit}
        style={{ height }}
        className="w-full rounded-xl border-0 bg-white"
      />
      {!images && (
        <button type="button" onClick={() => setImages(true)} className="mt-2 text-[12px] text-slate underline underline-offset-2 hover:text-white">
          Load remote images
        </button>
      )}
    </div>
  );
}

function SendButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-primary btn-sm" disabled={pending}>
      {pending ? "Sending..." : label}
    </button>
  );
}

/** After a successful send, open the thread (client side; a server redirect broke useFormState). */
function useSentRedirect(state: InboxFormState | undefined, form: React.RefObject<HTMLFormElement>) {
  const router = useRouter();
  useEffect(() => {
    if (state?.ok && state.threadId) {
      form.current?.reset();
      router.push("/admin/inbox/" + state.threadId + "?sent=1");
      router.refresh();
    }
  }, [state?.sentAt]); // eslint-disable-line react-hooks/exhaustive-deps
}

const fileInput =
  "block w-full max-w-[420px] text-[13px] text-slate file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-[12px] file:font-medium file:text-white hover:file:bg-white/15";

export function ReplyForm({ threadId, to, from }: { threadId: string; to: string; from: string }) {
  const [state, action] = useFormState<InboxFormState, FormData>(replyAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  useSentRedirect(state, formRef);
  return (
    <form ref={formRef} action={action} className="grid gap-4">
      <input type="hidden" name="threadId" value={threadId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="reply-to" className="label">To</label>
          <input id="reply-to" name="to" defaultValue={to} className="field" autoComplete="off" />
        </div>
        <div>
          <label htmlFor="reply-cc" className="label">Cc</label>
          <input id="reply-cc" name="cc" className="field" placeholder="Optional" autoComplete="off" />
        </div>
      </div>
      <div>
        <label htmlFor="reply-text" className="label">Reply</label>
        <textarea id="reply-text" name="text" rows={7} required className="field field-textarea" placeholder="Write your reply" />
      </div>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <input type="file" name="files" multiple className={fileInput} aria-label="Attachments" />
        <SendButton label="Send reply" />
      </div>
      <p className="hint !mt-0">Sends from {from}. Your signature and the quoted message are added automatically. Attachments up to 9 MB in total.</p>
      {state?.error && <p className="error !mt-0">{state.error}</p>}
    </form>
  );
}

export function ComposeForm({ from, to, subject }: { from: string; to: string; subject: string }) {
  const [state, action] = useFormState<InboxFormState, FormData>(composeAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  useSentRedirect(state, formRef);
  return (
    <form ref={formRef} action={action} className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="c-to" className="label">To</label>
          <input id="c-to" name="to" defaultValue={to} required className="field" placeholder="name@company.com" autoComplete="off" />
        </div>
        <div>
          <label htmlFor="c-cc" className="label">Cc</label>
          <input id="c-cc" name="cc" className="field" placeholder="Optional" autoComplete="off" />
        </div>
      </div>
      <div>
        <label htmlFor="c-subject" className="label">Subject</label>
        <input id="c-subject" name="subject" defaultValue={subject} required className="field" autoComplete="off" />
      </div>
      <div>
        <label htmlFor="c-text" className="label">Message</label>
        <textarea id="c-text" name="text" rows={12} required className="field field-textarea" />
      </div>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <input type="file" name="files" multiple className={fileInput} aria-label="Attachments" />
        <SendButton label="Send email" />
      </div>
      <p className="hint !mt-0">Sends from {from} through Postmark. Your signature is added automatically.</p>
      {state?.error && <p className="error !mt-0">{state.error}</p>}
    </form>
  );
}

export function SignatureForm({ current }: { current: string }) {
  const [state, action] = useFormState<InboxFormState, FormData>(saveSignatureAction, {});
  return (
    <form action={action} className="grid gap-3">
      <textarea name="signature" rows={4} defaultValue={current} className="field field-textarea font-mono text-[13px]" aria-label="Email signature" />
      <div className="flex items-center gap-3 flex-wrap">
        <SaveButton />
        {state?.ok && <span className="text-[13px] text-ok">{state.message}</span>}
        {state?.error && <span className="text-[13px] text-danger">{state.error}</span>}
      </div>
    </form>
  );
}

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="btn-secondary btn-sm" disabled={pending}>
      {pending ? "Saving..." : "Save signature"}
    </button>
  );
}
