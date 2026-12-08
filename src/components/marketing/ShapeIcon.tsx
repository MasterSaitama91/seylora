/** Line drawings of gem outlines with a hint of the facet pattern, used in filters, the mega menu and shape pages. */
const P: Record<string, React.ReactNode> = {
  round: (
    <>
      <circle cx="20" cy="20" r="15" />
      <path d="M20 11l6.4 2.6L29 20l-2.6 6.4L20 29l-6.4-2.6L11 20l2.6-6.4z" />
      <path d="M20 5v6M35 20h-6M20 35v-6M5 20h6" opacity=".55" />
    </>
  ),
  oval: (
    <>
      <ellipse cx="20" cy="20" rx="11" ry="16" />
      <ellipse cx="20" cy="20" rx="5.5" ry="9" />
      <path d="M20 4v7M20 36v-7M9 20h5.5M31 20h-5.5" opacity=".55" />
    </>
  ),
  cushion: (
    <>
      <rect x="6" y="6" width="28" height="28" rx="9" />
      <rect x="13" y="13" width="14" height="14" rx="3.5" />
      <path d="M8.6 8.6l5.4 5.4M31.4 8.6L26 14M8.6 31.4L14 26M31.4 31.4L26 26" opacity=".55" />
    </>
  ),
  pear: (
    <>
      <path d="M20 4c5.5 7.5 12 14 12 21a12 12 0 0 1-24 0c0-7 6.5-13.5 12-21z" />
      <path d="M20 14c2.8 3.6 6 6.8 6 10.4a6 6 0 0 1-12 0c0-3.6 3.2-6.8 6-10.4z" />
      <path d="M20 4v10M20 37v-6.6" opacity=".55" />
    </>
  ),
  emerald: (
    <>
      <path d="M13 5h14l5 5v20l-5 5H13l-5-5V10z" />
      <path d="M15.5 10h9l2.5 2.5v15l-2.5 2.5h-9L13 27.5v-15z" />
      <path d="M13 5l2.5 5M27 5l-2.5 5M32 30l-5-2.5M8 30l5-2.5" opacity=".55" />
    </>
  ),
  octagon: (
    <>
      <path d="M13 5h14l5 5v20l-5 5H13l-5-5V10z" />
      <path d="M15.5 10h9l2.5 2.5v15l-2.5 2.5h-9L13 27.5v-15z" />
      <path d="M13 5l2.5 5M27 5l-2.5 5M32 30l-5-2.5M8 30l5-2.5" opacity=".55" />
    </>
  ),
  marquise: (
    <>
      <path d="M20 3c9 7.5 9 26.5 0 34-9-7.5-9-26.5 0-34z" />
      <path d="M20 11c4 4.5 4 13.5 0 18-4-4.5-4-13.5 0-18z" />
      <path d="M20 3v8M20 37v-8" opacity=".55" />
    </>
  ),
  radiant: (
    <>
      <path d="M12 5h16l5 5v20l-5 5H12l-5-5V10z" />
      <path d="M12 5l8 15 8-15M7 10l13 10 13-10M7 30l13-10 13 10M12 35l8-15 8 15" opacity=".55" />
    </>
  ),
  princess: (
    <>
      <rect x="7" y="7" width="26" height="26" />
      <path d="M7 7l26 26M33 7L7 33" opacity=".55" />
      <rect x="14" y="14" width="12" height="12" transform="rotate(45 20 20)" />
    </>
  ),
  heart: (
    <>
      <path d="M20 34C9 26 5 19.5 5 13.5A7.5 7.5 0 0 1 20 11a7.5 7.5 0 0 1 15 2.5C35 19.5 31 26 20 34z" />
      <path d="M20 27c-5-3.8-7-7-7-10a3.6 3.6 0 0 1 7-1.2 3.6 3.6 0 0 1 7 1.2c0 3-2 6.2-7 10z" />
    </>
  ),
  trillion: (
    <>
      <path d="M20 5c6 7 10 15 14 26-9 3-19 3-28 0C10 20 14 12 20 5z" />
      <path d="M20 14l7 13H13z" opacity=".55" />
    </>
  ),
  cabochon: (
    <>
      <ellipse cx="20" cy="20" rx="13" ry="15" />
      <ellipse cx="16" cy="14" rx="4" ry="3" opacity=".55" />
    </>
  ),
};

export function ShapeIcon({ shape, size = 28, className = "" }: { shape: string; size?: number; className?: string }) {
  const body = P[shape.toLowerCase()] ?? <path d="M20 5l15 15-15 15L5 20z" />;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" aria-hidden className={"shrink-0 " + className}>
      {body}
    </svg>
  );
}
