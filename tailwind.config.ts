import type { Config } from "tailwindcss";

// Colours are CSS variables (see globals.css) so the whole app shares one dark glass theme.
const c = (v: string) => "rgb(var(--c-" + v + ") / <alpha-value>)";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        pearl: c("pearl"),
        ink: c("ink"),
        navy: c("navy"),
        sapphire: c("sapphire"),
        gold: c("gold"),
        slate: c("slate"),
        rule: c("rule"),
        surface: c("surface"),
        sunken: c("sunken"),
        ok: c("ok"),
        warn: c("warn"),
        danger: c("danger"),
        night: "#060a13",
        goldl: "#f2d99f",
        royal: "#1e5bff",
      },
      fontFamily: {
        display: ["'Cormorant Garamond'", "'Times New Roman'", "serif"],
        sans: ["Inter", "system-ui", "-apple-system", "'Segoe UI'", "Roboto", "sans-serif"],
      },
      maxWidth: { marketing: "1320px", prose: "70ch" },
      borderRadius: { DEFAULT: "14px", sm: "8px", lg: "20px", xl: "26px" },
      boxShadow: {
        ticket: "0 40px 90px -40px rgba(0,0,0,.9), inset 0 1px 0 rgba(255,255,255,.08)",
        glow: "0 0 0 1px rgba(242,217,159,.28), 0 40px 80px -34px rgba(0,0,0,.95)",
      },
      keyframes: {
        kb: { "0%": { transform: "scale(1.08)" }, "100%": { transform: "scale(1)" } },
        rise: { "0%": { opacity: "0", transform: "translateY(16px)" }, "100%": { opacity: "1", transform: "none" } },
        shimmer: { "0%": { backgroundPosition: "0% 50%" }, "100%": { backgroundPosition: "200% 50%" } },
      },
      animation: {
        kb: "kb 18s ease-out forwards",
        rise: "rise .9s cubic-bezier(.2,.7,.2,1) both",
        shimmer: "shimmer 6s linear infinite",
      },
    },
  },
  plugins: [],
};
export default config;
