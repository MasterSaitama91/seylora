import type { CatalogFilters } from "@/lib/catalog";
import { pillarGuides } from "./pillars";

export type Landing = {
  slug: string;
  title: string;
  metaTitle: string;
  description: string;
  lede: string;
  filters: CatalogFilters;
  lockType?: string;
  sections: { h: string; p: string[]; list?: string[]; table?: { head: string[]; rows: string[][] } }[];
  faqs?: { q: string; a: string }[];
  related: [string, string][];
};

const sapphireBasics = {
  h: "How sapphire listings are described here",
  p: [
    "Every stone is described from the supplier's data row: weight in carats to two or three decimals, length, width and depth in millimeters, shape, color, clarity, transparency, cut quality and a standardized treatment value. Where a laboratory report is attached we show the lab and report number and mark the treatment as documented. Where it is not, the treatment is labelled supplier-reported, and that includes any claim of unheated.",
    "Origin works the same way. Sri Lanka, Madagascar, Myanmar and other countries are recorded as declared by the supplier unless a report specifically supports a geographic origin conclusion. We do not describe stones as verified origin without that document.",
  ],
};

const baseLandings: Landing[] = [
  {
    slug: "sapphires",
    title: "Sapphires for the trade",
    metaTitle: "Sapphires for jewelry retailers",
    description: "Loose natural sapphires from reviewed Sri Lankan suppliers, with carat weight, dimensions, treatment and origin evidence on every listing. Trade prices for approved jewelry retailers.",
    lede: "Loose natural sapphires from reviewed Sri Lankan suppliers, listed for jewelry retailers. Every stone shows its carat weight, dimensions, color, treatment and origin evidence, with photos and a video where the supplier provides one. Filter by color, treatment, shape, carat weight or stones with video.",
    filters: {},
    lockType: "sapphire",
    sections: [
      sapphireBasics,
      { h: "Blue, padparadscha, yellow, pink and fancy colors", p: ["Sapphire is the trade name for corundum in any color other than red. Sri Lankan production is known for blue in light to medium tones, padparadscha in pink-orange, yellow, and a range of pinks and purples. The color field on each listing carries the supplier's own description; the photos and video are there so you can judge saturation and windowing yourself."] },
      { h: "Buying through the platform", p: ["Approved retail accounts see a price per stone at their own account rate and can reserve directly from the listing or through the API. A reservation holds the stone in our database immediately and is confirmed by the supplier before it becomes an order. Nothing is guaranteed in stock until that confirmation."] },
    ],
    related: [["/ceylon-sapphires", "Ceylon sapphires"], ["/unheated-sapphires", "Unheated sapphires"], ["/wholesale-sapphires", "Wholesale sapphires"], ["/rubies", "Rubies"]],
  },
  {
    slug: "rubies",
    title: "Rubies for the trade",
    metaTitle: "Rubies for jewelry retailers",
    description: "Reviewed ruby listings with weight, dimensions, treatment and certificate status from Sri Lankan and regional suppliers. Trade pricing on approval.",
    lede: "Loose rubies from reviewed suppliers. Treatment is shown as heated, unheated, fracture filled or not stated, with the evidence labelled.",
    filters: {},
    lockType: "ruby",
    sections: [
      { h: "What counts as a ruby", p: ["Ruby is red corundum. The boundary between deep pink sapphire and ruby is a matter of grading practice and varies between laboratories, so a listing's variety is the supplier's declaration unless a report is attached that names the stone as ruby. Color terms such as pigeon blood are supplier descriptions and are not implied to be laboratory grades unless the report says so."] },
      { h: "Treatment matters more than usual", p: ["Heating is common and accepted; lead-glass fracture filling changes durability and value significantly. Both are standardized values on every listing. Any listing with fracture filling is labelled as such in the catalog, the detail page, and the API."] },
    ],
    related: [["/wholesale-rubies", "Wholesale rubies"], ["/sapphires", "Sapphires"], ["/sri-lankan-gemstones", "Sri Lankan gemstones"]],
  },
  {
    slug: "ceylon-sapphires",
    title: "Ceylon sapphires",
    metaTitle: "Ceylon sapphires from Sri Lankan suppliers",
    description: "Sapphires declared as Sri Lankan origin by suppliers in Ratnapura, Elahera and other producing areas, with treatment and certificate status on every listing.",
    lede: "Ceylon is the historical trade name for Sri Lanka. Listings here are declared as Sri Lankan origin by the supplier, and marked as documented only when a laboratory report supports it.",
    filters: { origin: "Sri Lanka" },
    lockType: "sapphire",
    sections: [
      { h: "Where Sri Lankan sapphires come from", p: ["Most production is alluvial, worked from gem gravels in and around Ratnapura, Elahera, Balangoda and other districts in the wet zone. Stones are typically cut locally, which is why many listings carry native or good cut quality values rather than precision cuts."] },
      { h: "Origin on the listing", p: ["The origin field records what the supplier declared, plus a region where they gave one. Because origin determination is a laboratory opinion based on inclusions and trace elements, we only display the lab-documented label when a report is attached and names an origin. Without it, the listing says supplier-declared, and so does the API."] },
    ],
    related: [["/sapphires", "All sapphires"], ["/unheated-sapphires", "Unheated sapphires"], ["/sri-lankan-gemstones", "Sri Lankan gemstones"]],
  },
  {
    slug: "unheated-sapphires",
    title: "Unheated sapphires",
    metaTitle: "Unheated sapphires with evidence labelled",
    description: "Sapphires listed as unheated. Each listing shows whether the claim is supplier-reported or supported by an attached laboratory report.",
    lede: "Unheated is a claim that needs a document. Listings below carry the value UNHEATED from the supplier; those with a report attached are labelled documented, the rest supplier-reported.",
    filters: { treatment: "UNHEATED" },
    lockType: "sapphire",
    sections: [
      { h: "Why the label matters", p: ["Heat treatment is permanent, stable and widely accepted, but an unheated stone of comparable color usually commands a premium. Because heating can be subtle, the trade relies on laboratory testing to state 'no indications of heating'. We never convert a supplier's unheated value into a documented claim on their behalf."] },
      { h: "Reading the certificate field", p: ["When a listing shows a lab and report number, the report link is available on the detail page and in the API response. Check the report's own wording; some labs use different phrasing for heat, and a report can predate later treatment."] },
    ],
    related: [["/sapphires", "All sapphires"], ["/ceylon-sapphires", "Ceylon sapphires"], ["/learn", "Treatment basics"]],
  },
  {
    slug: "wholesale-sapphires",
    title: "Wholesale sapphires",
    metaTitle: "Wholesale sapphires for retailers and e-commerce",
    description: "Buy loose sapphires at trade prices through a reviewed catalog and API. One account price per stone, reservations that cannot double-book, supplier confirmation before order.",
    lede: "Trade pricing on reviewed sapphire inventory, with a portal and API built for jewelers who list stones on their own sites.",
    filters: {},
    lockType: "sapphire",
    sections: [
      { h: "How wholesale pricing works here", p: ["Your account sees a single trade price per stone, in US dollars, per stone rather than per carat. The price shown at the moment you reserve is locked for that reservation; later changes do not alter a reservation or order."] },
      { h: "Reservations and stock", p: ["Availability is kept current with each supplier, and every reservation and order is recorded the moment it happens. A stone marked available is available to reserve; it is not a guarantee of physical possession until the supplier confirms your reservation, which is why the order step comes after confirmation."] },
    ],
    related: [["/for-retailers", "For retailers"], ["/gemstone-api", "Gemstone API"], ["/wholesale-rubies", "Wholesale rubies"]],
  },
  {
    slug: "wholesale-rubies",
    title: "Wholesale rubies",
    metaTitle: "Wholesale rubies for retailers and e-commerce",
    description: "Loose rubies at trade prices through a reviewed catalog and API, with treatment and certificate status labelled on every listing.",
    lede: "Trade pricing on reviewed ruby inventory, with treatment evidence labelled so you can price and describe stones correctly to your own customers.",
    filters: {},
    lockType: "ruby",
    sections: [
      { h: "Pricing and reservations", p: ["Your account sees one sell price per stone. Reservations lock the stone on the platform at once, and the supplier confirms before it becomes an order. Fracture-filled stones are always labelled as such; check the treatment value before quoting to a customer."] },
    ],
    related: [["/rubies", "All rubies"], ["/for-retailers", "For retailers"], ["/gemstone-api", "Gemstone API"]],
  },
  {
    slug: "sri-lankan-gemstones",
    title: "Sri Lankan gemstones",
    metaTitle: "Sri Lankan gemstones from reviewed suppliers",
    description: "Sapphires, rubies and, as suppliers join, spinel and other Sri Lankan gemstones, listed in a standard format with treatment and origin evidence labelled.",
    lede: "The network begins with sapphire and ruby suppliers in Sri Lanka and will extend to spinel and other varieties as suppliers are reviewed. Everything below is declared Sri Lankan origin by its supplier.",
    filters: { origin: "Sri Lanka" },
    sections: [
      { h: "A single format for every supplier", p: ["Suppliers in Sri Lanka typically manage stock in notebooks, WhatsApp albums or personal spreadsheets. The platform lists every stone in one consistent format, so a retailer can compare a stone from Ratnapura with one from Elahera on the same fields."] },
    ],
    related: [["/sapphires", "Sapphires"], ["/rubies", "Rubies"], ["/for-suppliers", "For suppliers"]],
  },
  {
    slug: "sapphire-supplier-sri-lanka",
    title: "Sapphire supplier in Sri Lanka",
    metaTitle: "Sapphire supplier in Sri Lanka for jewelry retailers",
    description: "Buy Sri Lankan sapphires wholesale from reviewed Ceylon sapphire suppliers. Every listing states weight, dimensions, treatment, origin and certificate status, with trade pricing on approval.",
    lede: "Loose Ceylon sapphires from suppliers in Ratnapura, Elahera and other Sri Lankan gem areas, listed in one format and sold to approved retailers at trade prices.",
    filters: { origin: "Sri Lanka" },
    lockType: "sapphire",
    sections: [
      { h: "Why retailers source sapphires from Sri Lanka", p: ["Sri Lanka has supplied sapphires for centuries, and Ceylon blue is still one of the most requested colors in bridal and fine jewelry. The island also produces pink, yellow, padparadscha and white sapphire.", "Working with a Sri Lankan sapphire supplier directly usually means better access to that range. It also means stock kept in notebooks, chat groups and private spreadsheets, which is the problem this network is built to solve."] },
      { h: "How a supplier listing works here", p: ["Every sapphire on the platform is described the same way: carat weight, dimensions in millimeters, color, treatment, origin, certificate status, photos and, where the supplier provides one, a video.", "Listings with missing or contradictory details go back to the supplier to fix before they are published, so nothing reaches the catalog half described."] },
      { h: "Heated, unheated and certified", p: ["Treatment is shown as heated, unheated or not stated, and supplier reported claims are labelled separately from laboratory documented ones. An unheated claim without a report stays marked as supplier reported until a certificate is attached."] },
      { h: "Buying at trade prices", p: ["Approved retail accounts see one price per stone in US dollars. A reservation locks the stone at once, the supplier confirms possession, and only then does it become an order."] },
    ],
    related: [["/ruby-supplier-sri-lanka", "Ruby supplier in Sri Lanka"], ["/sapphire-supply-chain-sri-lanka", "Sapphire supply chain in Sri Lanka"], ["/wholesale-sapphires", "Wholesale sapphires"]],
  },
  {
    slug: "ruby-supplier-sri-lanka",
    title: "Ruby supplier in Sri Lanka",
    metaTitle: "Ruby supplier in Sri Lanka for jewelry retailers",
    description: "Source Sri Lankan rubies wholesale from reviewed suppliers. Every listing states its treatment, including fracture filling, with photos and certificate status.",
    lede: "Loose rubies from Sri Lankan suppliers, listed in one standard format, with treatment disclosed on every stone and trade pricing for approved retailers.",
    filters: { origin: "Sri Lanka" },
    lockType: "ruby",
    sections: [
      { h: "Sri Lankan ruby and pink sapphire", p: ["Sri Lankan corundum runs from pale pink to deep red, and laboratories draw the line between pink sapphire and ruby in different places. The variety shown on a listing is the supplier's declaration unless a report says otherwise.", "Color names such as pigeon blood are treated as supplier descriptions, not laboratory grades, unless the attached report uses them."] },
      { h: "Treatment you can see before you quote", p: ["Heating is common and accepted in ruby. Lead glass fracture filling is a different product with different durability and value.", "Every ruby listing states its treatment in a standard field, and any fracture filled stone is labelled as such in the catalog, on the detail page and in the API."] },
      { h: "One format for every ruby supplier", p: ["Suppliers list rubies in the same template used for sapphires, so you can compare stones from different Sri Lankan dealers on the same fields: weight, dimensions, color, treatment, origin and certificate."] },
      { h: "Reserve, confirm, order", p: ["Approved retailers see one trade price per stone. Reserving locks the ruby immediately, the supplier confirms it is in hand, and the order follows."] },
    ],
    related: [["/sapphire-supplier-sri-lanka", "Sapphire supplier in Sri Lanka"], ["/wholesale-rubies", "Wholesale rubies"], ["/gemstone-supplier", "Gemstone supplier"]],
  },
  {
    slug: "gemstone-supplier",
    title: "Gemstone supplier for jewelry retailers",
    metaTitle: "Gemstone supplier from Sri Lanka and Asia for jewelers",
    description: "A B2B gemstone supplier network for jewelry retailers, sourcing natural sapphires and rubies from Sri Lanka, one of the main colored gemstone origins in Asia.",
    lede: "A gemstone supplier network for jewelry retailers and ecommerce brands, starting with Sri Lankan sapphire and ruby and built for buyers who need reliable data on every stone.",
    filters: {},
    sections: [
      { h: "An Asian gemstone supplier with one point of contact", p: ["A large share of the world's colored gemstones is mined and traded in Asia, with Sri Lanka, Myanmar and Thailand among the best known sources and trading centres.", "Buying across the region usually means many dealers, many formats and a lot of messaging. This network starts in Sri Lanka and gives retailers one catalog, one account and one set of listing rules for every supplier."] },
      { h: "What a gemstone supplier should give you", p: ["Weight, dimensions, color, treatment, origin, certificate status and clear photos for every stone, a video where the supplier provides one, plus a clear line between what the supplier reports and what a laboratory documents.", "A listing goes live only after it has been reviewed and has at least one clear photo. Stones without photos stay offline until the supplier sends them."] },
      { h: "For stores, ecommerce brands and designers", p: ["Browse the trade portal, show stones on your own site through the gemstone API, or reserve a stone for a client and wait for supplier confirmation before you commit. Prices are shown to approved trade accounts."] },
      { h: "For gem dealers", p: ["Dealers in Sri Lanka keep selling through their own channels and list their stones here as well. Reservation requests arrive for confirmation before anything is committed."] },
    ],
    related: [["/sapphire-supplier-sri-lanka", "Sapphire supplier in Sri Lanka"], ["/ruby-supplier-sri-lanka", "Ruby supplier in Sri Lanka"], ["/gemstone-wholesale-supplier", "Gemstone wholesale supplier"]],
  },
  {
    slug: "gemstone-wholesale-supplier",
    title: "Gemstone wholesale supplier",
    metaTitle: "Gemstone wholesale supplier for retailers and ecommerce",
    description: "Wholesale sapphires and rubies from Sri Lankan suppliers, sold per stone at trade prices, with a reviewed catalog, a retailer API and reservations that cannot double book.",
    lede: "Wholesale colored gemstones for jewelry stores and online retailers, priced per stone for approved trade accounts.",
    filters: {},
    sections: [
      { h: "Wholesale pricing, per stone", p: ["Your account sees a single trade price per stone in US dollars.", "The price shown when you reserve is fixed for that reservation, even if the listing price changes later."] },
      { h: "Stock that stays accurate", p: ["Availability is kept current with each supplier, and every reservation and order is recorded the moment it happens. A stone marked available can be reserved, and the supplier confirms it is in hand before the order step, which prevents the double selling common in shared dealer lists."] },
      { h: "Built for ecommerce", p: ["The gemstone API lets you show wholesale stock on your own store with scoped, revocable keys. Webhooks tell you when a supplier confirms, so you promise a customer a stone only after it is secured."] },
      { h: "Opening a trade account", p: ["Apply as a retailer. Once approved you can see prices, reserve stones and create API keys."] },
    ],
    related: [["/wholesale-sapphires", "Wholesale sapphires"], ["/wholesale-rubies", "Wholesale rubies"], ["/gemstone-api", "Gemstone API"]],
  },
  {
    slug: "sapphire-supply-chain-sri-lanka",
    title: "Sapphire supply chain in Sri Lanka",
    metaTitle: "Sapphire supply chain in Sri Lanka, from mine to retailer",
    description: "How Sri Lankan sapphires move from gem pits to jewelry retailers, and how origin, treatment and each reservation are recorded along the supply chain.",
    lede: "From gem gravel in Ratnapura to a retailer's display case, a Sri Lankan sapphire passes through many hands. Here is how the chain works and what we record.",
    filters: { origin: "Sri Lanka" },
    lockType: "sapphire",
    sections: [
      { h: "From mine to rough dealer", p: ["Most Sri Lankan sapphire comes from alluvial gravels, mined in small pits and washed by hand in regions such as Ratnapura, Elahera and Okkampitiya.", "Rough is sold to local dealers and trading centres, often through several hands before it is cut."] },
      { h: "Cutting, heating and reports", p: ["Rough is cut in Sri Lanka or abroad. Many sapphires are heated to improve color and clarity, which the trade accepts when it is disclosed.", "Laboratories issue reports on origin and treatment, and those reports are what separate a claim from evidence."] },
      { h: "Where the chain usually breaks", p: ["By the time a stone reaches a retailer, origin and treatment details are often passed on by word of mouth.", "Here each supplier declares origin, treatment and certificate status in fixed fields, supplier reported and laboratory documented claims are kept apart, and every reservation and confirmation is recorded on the platform."] },
      { h: "What this means for a retailer", p: ["You buy from a named, reviewed Sri Lankan supplier, you see what is claimed and what is documented, and you keep a dated record of when the stone was reserved and confirmed."] },
    ],
    related: [["/sapphire-supplier-sri-lanka", "Sapphire supplier in Sri Lanka"], ["/ceylon-sapphires", "Ceylon sapphires"], ["/unheated-sapphires", "Unheated sapphires"]],
  },
];

/** Pillar pages carry long-form SEO/AEO content from pillars.ts, merged over the base landing. */
export const landings: Landing[] = baseLandings.map((l) => ({ ...l, ...(pillarGuides[l.slug] ?? {}) }));

export const landingBySlug = (slug: string) => landings.find((l) => l.slug === slug);
