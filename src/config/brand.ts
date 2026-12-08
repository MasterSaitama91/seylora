/**
 * Brand settings are configuration, not code. The working name "Seylora" is
 * provisional; change BRAND_* env vars (or these defaults) to rebrand without
 * touching components. Never hard-code the brand name elsewhere.
 */
export const brand = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME ?? "Seylora",
  tagline: process.env.NEXT_PUBLIC_BRAND_TAGLINE ?? "Sri Lanka's Gemstone Supply Network",
  values: process.env.NEXT_PUBLIC_BRAND_VALUES ?? "Source · Trust · Excellence",
  domain: process.env.NEXT_PUBLIC_SITE_URL ?? "https://seyloragems.com",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "hello@seyloragems.com",
  mark: "/brand/mark-192.webp",
  markLarge: "/brand/mark-192.webp",
  colors: {
    navy: "#0A2540",
    sapphire: "#1E5BFF",
    gold: "#D4AF37",
    pearl: "#F9F8F5",
  },
} as const;
