"use client";
import { useState } from "react";

export function Gallery({ photos, video }: { photos: { src: string; alt: string }[]; video: string | null }) {
  const items = [...photos.map((p) => ({ kind: "photo" as const, ...p })), ...(video ? [{ kind: "video" as const, src: video, alt: "Video" }] : [])];
  const [i, setI] = useState(0);
  const cur = items[i];
  if (!items.length) return <div className="aspect-square panel flex items-center justify-center text-slate">Media pending review</div>;
  return (
    <div>
      <div className="aspect-square panel overflow-hidden bg-sunken">
        {cur.kind === "photo" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cur.src} alt={cur.alt} className="w-full h-full object-contain" />
        ) : (
          <video src={cur.src} controls playsInline className="w-full h-full object-contain bg-black" />
        )}
      </div>
      <div className="mt-3 grid grid-cols-6 gap-2" role="tablist" aria-label="Gallery">
        {items.map((it, idx) => (
          <button key={idx} role="tab" aria-selected={idx === i} aria-label={it.alt} onClick={() => setI(idx)} className={`aspect-square rounded-sm overflow-hidden border ${idx === i ? "border-gold" : "border-rule"} bg-sunken`}>
            {it.kind === "photo" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={it.src} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="w-full h-full flex items-center justify-center text-[11px] text-slate">Video</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
