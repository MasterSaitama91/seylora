// Phase 5 patcher: shape and carat pages, carat filter, image swatches. Run from the app root.
"use strict";
const fs = require("fs");
const out = [];
function patch(file, pairs) {
  let s = fs.readFileSync(file, "utf8");
  for (const [a, b] of pairs) {
    const isRe = a instanceof RegExp;
    const n = isRe ? (s.match(new RegExp(a.source, a.flags.includes("g") ? a.flags : a.flags + "g")) || []).length : s.split(a).length - 1;
    if (n !== 1) throw new Error(`${file}: ${n} matches for ${String(a).slice(0, 120)}`);
    s = s.replace(a, b);
  }
  fs.writeFileSync(file, s);
  out.push(`${file}: ok`);
}

patch("src/components/marketing/LandingPage.tsx", [
  ['import { ColorStrip } from "./ColorPage";', 'import { ColorStrip } from "./ColorPage";\nimport { ShapeStrip, CaratStrip } from "./FacetPage";'],
  [/<Section className="pt-0 pb-6">\s*<ColorStrip \/>\s*<\/Section>/, '<Section className="pt-0 pb-6 space-y-3"><ColorStrip /><ShapeStrip /><CaratStrip /></Section>'],
]);

patch("src/components/marketing/SiteFooter.tsx", [
  [/\n(\s*)\{ title: "Trade", links:/, '\n$1{ title: "Shapes and sizes", links: [["/oval-sapphire", "Oval sapphires"], ["/cushion-cut-sapphire", "Cushion cut sapphires"], ["/round-sapphire", "Round sapphires"], ["/emerald-cut-sapphire", "Emerald cut sapphires"], ["/1-carat-sapphire", "1 carat sapphires"], ["/2-carat-sapphire", "2 carat sapphires"]] },\n$1{ title: "Trade", links:'],
  ["lg:grid-cols-[1.4fr_repeat(5,1fr)]", "lg:grid-cols-[1.3fr_repeat(6,1fr)] lg:gap-8"],
]);

patch("src/app/sitemap.ts", [
  ["(nav?.colors ?? []).map((c) =>", "[...(nav?.colors ?? []), ...(nav?.shapes ?? []), ...(nav?.carats ?? [])].map((c) =>"],
]);

patch("src/lib/search.ts", [
  ['import { COLOR_PAGES, colorPageByKey } from "@/content/colors";', 'import { COLOR_PAGES, colorPageByKey } from "@/content/colors";\nimport { FACET_PAGES } from "@/content/facets";'],
  [/(\.\.\.COLOR_PAGES\.map\(\(p\) => \(\{ href: `\/\$\{p\.slug\}`, title: p\.h1, kind: "Color", desc: p\.description \}\)\),)/, '$1\n    ...FACET_PAGES.map((p) => ({ href: `/${p.slug}`, title: p.h1, kind: p.kind === "shape" ? "Shape" : "Carat", desc: p.description })),'],
]);

console.log(out.join("\n"));
