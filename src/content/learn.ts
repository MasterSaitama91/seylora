export type Article = { slug: string; title: string; description: string; updated: string; body: { h?: string; p: string[] }[] };

export const articles: Article[] = [
  {
    slug: "sapphire-heat-treatment-basics",
    title: "Heat treatment in sapphire: what the value on a listing means",
    description: "How heating changes sapphire, why the trade accepts it, and why an unheated claim needs a laboratory document.",
    updated: "2026-09-22",
    body: [
      { p: ["Heating corundum at high temperature can improve color and clarity by dissolving silk and shifting the chromophores that make a sapphire blue or yellow. It is permanent and stable, and it has been standard practice for decades. Most sapphires on the market have been heated."] },
      { h: "The listing values", p: ["Every listing uses one of six treatment values: UNHEATED, HEATED, DIFFUSION_TREATED, FRACTURE_FILLED, OTHER or UNKNOWN. HEATED covers conventional heating without additives. DIFFUSION_TREATED covers beryllium or titanium diffusion, which introduces color from the surface inward and must be disclosed. FRACTURE_FILLED covers lead-glass or resin filling, which affects durability. OTHER is used with a free-text explanation, and UNKNOWN means the supplier did not state a treatment."] },
      { h: "Why unheated is different", p: ["Unheated is a negative claim: no indications of heating. It cannot be established by looking at the stone with a loupe, so the trade relies on laboratory testing of inclusions and spectra. On this platform, the value UNHEATED is displayed with a supplier-reported label unless a laboratory report is attached to the listing, in which case it is labelled lab documented and the report link is shown. Always read the report itself; wording varies between laboratories."] },
    ],
  },
  {
    slug: "reading-a-gemstone-certificate",
    title: "Reading a colored stone laboratory report",
    description: "What a corundum report does and does not tell you: identity, treatment, origin opinion, and the limits of each.",
    updated: "2026-09-22",
    body: [
      { p: ["A laboratory report for a sapphire or ruby usually states the species and variety (natural corundum, sapphire), weight and measurements, a treatment finding, and sometimes an origin opinion. Each of these has a different level of certainty."] },
      { h: "Identity and weight", p: ["Species and variety are determined by standard gemmological testing and are reliable. Weight and measurements should match the listing; small differences can come from re-cutting or rounding. If they differ materially, ask before reserving."] },
      { h: "Treatment", p: ["Findings such as 'no indications of heating' or 'indications of heating' are laboratory conclusions from inclusion features and spectroscopy. A report predates any later treatment, so date matters."] },
      { h: "Origin opinion", p: ["Geographic origin is an opinion based on inclusion suites and trace-element chemistry compared against reference collections. Reputable laboratories say so on the report. This platform records origin as supplier-declared unless a report is attached and names an origin; only then is a listing labelled lab documented."] },
    ],
  },
];
