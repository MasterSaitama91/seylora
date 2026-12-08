"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reserveAction } from "@/app/actions/reserve";

export function ReserveButton({ gemstoneId, disabled }: { gemstoneId: string; disabled?: boolean }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();
  return (
    <div>
      <button
        className="btn-primary w-full"
        disabled={disabled || pending}
        onClick={() =>
          start(async () => {
            const r = await reserveAction(gemstoneId);
            setMsg({ ok: r.ok, text: r.message });
            if (r.ok) router.refresh();
          })
        }
      >
        {pending ? "Reserving…" : "Reserve this stone"}
      </button>
      {msg && <p className={`mt-3 text-[14px] ${msg.ok ? "text-ok" : "text-danger"}`} role="status">{msg.text}</p>}
    </div>
  );
}
