/** Colors with a studio image of a round stone in /public/gems/colors (480px and 96px WebP). */
const IMAGES = new Set(["blue", "yellow", "teal", "purple", "pink", "green", "padparadscha", "peach", "bi-color"]);
export const colorImage = (key?: string, large = false) => (key && IMAGES.has(key) ? `/gems/colors/${key}${large ? "" : "-96"}.webp` : undefined);

/**
 * Round sapphire swatch for a color. Uses the color's stone image when there is one, otherwise a faceted swatch drawn
 * with CSS gradients. tones = [dark, mid, light].
 */
export function Swatch({ tones, colorKey, size = 40, className = "" }: { tones: readonly [string, string, string] | readonly string[]; colorKey?: string; size?: number; className?: string }) {
  const [d, m, l] = tones;
  const src = colorImage(colorKey, size > 96);
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        aria-hidden
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        className={"inline-block shrink-0 rounded-full object-cover bg-black " + className}
        style={{ width: size, height: size, boxShadow: `0 0 0 1px rgba(255,255,255,.16), 0 8px 22px -10px ${m}` }}
      />
    );
  }
  const facets = `conic-gradient(from 200deg, ${m}, ${l} 9%, ${d} 19%, ${m} 30%, ${l} 41%, ${d} 52%, ${m} 63%, ${l} 74%, ${d} 86%, ${m})`;
  return (
    <span
      aria-hidden
      className={"relative inline-block shrink-0 rounded-full " + className}
      style={{ width: size, height: size, background: facets, boxShadow: `inset 0 0 0 1px rgba(255,255,255,.22), 0 8px 22px -10px ${m}` }}
    >
      <span className="absolute rounded-full" style={{ inset: "24%", background: `radial-gradient(circle at 38% 32%, rgba(255,255,255,.8), ${l} 30%, ${m} 64%, ${d})`, boxShadow: "0 0 0 1px rgba(255,255,255,.18)" }} />
      <span className="absolute rounded-full" style={{ width: "18%", height: "18%", left: "26%", top: "20%", background: "rgba(255,255,255,.75)", filter: "blur(1px)" }} />
    </span>
  );
}
