"use client";
import { useEffect } from "react";

/** Records one listing view per browser session (bots that do not run JavaScript are never counted). */
export function ViewBeacon({ id }: { id: string }) {
  useEffect(() => {
    try {
      const k = "sv:" + id;
      if (sessionStorage.getItem(k)) return;
      sessionStorage.setItem(k, "1");
    } catch {
      /* storage blocked: still count once for this page load */
    }
    fetch("/api/track/view", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }), keepalive: true }).catch(() => undefined);
  }, [id]);
  return null;
}
