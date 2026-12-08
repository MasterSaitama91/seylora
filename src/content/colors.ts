/**
 * Sapphire color category pages (/blue-sapphire, /parti-sapphire ...). Each page is written separately: answer-first
 * lede, an at-a-glance table, editorial sections and FAQs. {count}, {min} and {max} in an FAQ answer are filled with
 * live catalog numbers; FAQs that use them are dropped while the color has no listed stock.
 * Content rules: US spelling, no em or en dashes, no claims the platform data cannot back.
 */
export type ColorPageDef = {
  key: string; // matches COLORS key in lib/catalog
  slug: string;
  name: string; // "Blue sapphire"
  plural: string; // "blue sapphires"
  h1: string;
  metaTitle: string;
  description: string;
  lede: string;
  tones: [string, string, string]; // dark, mid, light for the swatch
  facts: [string, string][];
  sections: { h: string; p: string[] }[];
  faqs: { q: string; a: string }[];
  related: [string, string][];
};

const HEAT = "/learn/sapphire-heat-treatment-basics";
const REPORT = "/learn/reading-a-gemstone-certificate";

export const COLOR_PAGES: ColorPageDef[] = [
  {
    key: "blue",
    slug: "blue-sapphire",
    name: "Blue sapphire",
    plural: "blue sapphires",
    h1: "Blue sapphires",
    metaTitle: "Blue Sapphire: Loose Ceylon Blues for Retailers",
    description: "Loose blue sapphires from reviewed Sri Lankan suppliers, with carat weight, dimensions, treatment and origin evidence per stone. Trade prices for approved retailers.",
    lede: "A blue sapphire is natural corundum colored by traces of iron and titanium. This page lists loose stones from reviewed suppliers in Sri Lanka, each with its weight, measurements, treatment and origin evidence, priced for jewelry retailers who hold an approved trade account.",
    tones: ["#0b2e8a", "#2457d6", "#7aa6ff"],
    facts: [
      ["Mineral", "Corundum (aluminum oxide), 9 on the Mohs scale"],
      ["Cause of color", "Iron and titanium pairs absorbing red and yellow light"],
      ["Ceylon character", "Light to medium tones, high brightness, often fine silk"],
      ["Usual treatment", "Heating; an unheated claim needs a laboratory report"],
      ["Main sources", "Sri Lanka, Madagascar, Myanmar, Australia, Thailand"],
      ["Check before buying", "Tone, saturation, zoning, windowing, report wording"],
    ],
    sections: [
      {
        h: "What makes corundum blue",
        p: [
          "Pure corundum has no color at all. Blue appears when small amounts of iron and titanium sit side by side in the crystal and trade an electron as light passes through, which absorbs the red and yellow end of the spectrum. The balance between those two elements, plus any chromium or extra iron, decides whether a stone reads as violetish, pure or slightly greenish.",
          "Buyers describe what they see with three words. Hue is the position on the color wheel, tone is how light or dark the stone looks, and saturation is the strength of the color. Most of the money in this category sits in medium to medium dark tones with strong saturation and no gray or green masking the hue.",
        ],
      },
      {
        h: "Why Ceylon blues look different",
        p: [
          "Material from the island, traded for centuries under the name Ceylon, tends to be lighter and livelier than the inky stones associated with basalt deposits elsewhere. Gem gravels around Ratnapura, Elahera and Okkampitiya yield cornflower to royal hues that return plenty of light even in small sizes. Fine rutile silk is common, and when it is not dense it softens the look in a way many buyers like.",
          "The island is also home to geuda, a milky or pale corundum that turns blue under controlled heating. Large scale geuda heating began in the late 1970s and explains why so many commercial blues now come from here. The result is stable and accepted, but it must be disclosed, which is why every listing carries a treatment value.",
        ],
      },
      {
        h: "Heated, unheated and how listings label them",
        p: [
          "Conventional heating without added chemicals is the most common treatment in this color. It can dissolve silk, even out zoning and deepen a pale crystal. Unheated stones are scarcer and sell at a premium, yet nobody can confirm the claim with a loupe; it takes a laboratory study of inclusions and spectra.",
          "Each listing states its treatment. With a laboratory report attached, the stone is marked lab documented and the report link is shown. Without one, the value stays supplier-reported. Diffusion treatment, where color is driven in from the surface, has its own value and is never mixed with heated stock.",
        ],
      },
      {
        h: "Choosing stones for a jewelry line",
        p: [
          "For a store, consistency usually matters more than one exceptional piece. Matching tone across a pair or a run of calibrated stones is easier with medium Sri Lankan material than with very dark goods, which can look almost black under showroom spotlights. Check the photos and any video under daylight and warm light, since some stones drift toward violet indoors.",
          "Native cuts from local workshops are often deep, with a bulging pavilion that keeps weight. That can mean a smaller face-up size for the carats, or a window in the center where light leaks out. Compare length and width against weight: a 1.50 ct oval measuring under 7 by 5 mm is probably cut deep.",
        ],
      },
      {
        h: "Shapes, sizes and what drives price",
        p: [
          "Ovals and cushions dominate Sri Lankan production because they follow the shape of the rough and keep the most weight. Rounds, pears and emerald cuts appear too, usually at a higher price per carat for the same quality, since more material is lost in cutting. Calibrated sizes such as 6 by 4 mm or 7 by 5 mm are the easiest to set in stock mountings.",
          "Price per carat climbs with size in steps rather than smoothly. A fine blue sapphire of 2 ct costs more per carat than a 1 ct of the same color, and the jumps past 3 ct and 5 ct are larger again. Color carries the most weight in that price, then clarity and cut, then treatment status. A report adds confidence and, for unheated goods, value.",
        ],
      },
      {
        h: "Questions worth asking before you reserve",
        p: [
          "Before committing to a blue sapphire for a client, check four things on the listing: the treatment value and whether a report backs it, the measurements against the carat weight, the photos and video under more than one light, and the stated origin. If the stone is going into an existing mounting, confirm that length, width and depth fit it. For anything priced as unheated or as a named origin, read the report itself rather than a summary of it.",
        ],
      },
    ],
    faqs: [
      { q: "What is the most valuable color of blue sapphire?", a: "The trade pays most for a pure to slightly violetish blue in a medium to medium dark tone with strong saturation. Stones that are too dark, grayish or greenish sell for less. Size, clarity, cut quality and a laboratory report confirming no heat also move the price a great deal." },
      { q: "Are Ceylon sapphires usually heated?", a: "Most corundum on the market, from Sri Lanka and elsewhere, has been heated, and that is accepted when disclosed. Unheated Ceylon stones exist and cost more, but rely on a laboratory report rather than a verbal claim." },
      { q: "How can I tell if a sapphire is natural?", a: "Natural and synthetic corundum share the same chemistry, so telling them apart relies on inclusions, growth features and spectroscopy, which is laboratory work. Every stone here is declared natural by its supplier, and stones with an attached report show the lab name and report number." },
      { q: "What sizes are listed right now?", a: "The catalog currently lists {count} blue sapphires, from {min} to {max} ct. Stock changes as suppliers sell and add stones, so use the filters above for current weights and shapes." },
      { q: "Can retailers buy at trade prices here?", a: "Yes, once your business has an approved trade account. Prices appear per stone at your account rate after sign-in, and you can reserve online or through the API. Visitors without an account do not see prices." },
    ],
    related: [["/ceylon-sapphires", "Ceylon sapphires"], ["/unheated-sapphires", "Unheated sapphires"], ["/teal-sapphire", "Teal sapphires"], [HEAT, "Heat treatment basics"]],
  },
  {
    key: "yellow",
    slug: "yellow-sapphire",
    name: "Yellow sapphire",
    plural: "yellow sapphires",
    h1: "Yellow sapphires",
    metaTitle: "Yellow Sapphire: Loose Ceylon Stones for Retailers",
    description: "Loose yellow sapphires from reviewed Sri Lankan suppliers, lemon to golden, with weight, size, treatment and origin evidence per stone. Trade prices for approved retailers.",
    lede: "A yellow sapphire is natural corundum colored mainly by iron, ranging from pale lemon to deep golden. Sri Lanka is one of its main sources. Below you can compare loose golden and lemon stones from reviewed Sri Lankan suppliers, each listed with its carat weight, size, treatment value and declared origin.",
    tones: ["#9a6b00", "#e0b01a", "#ffe17a"],
    facts: [
      ["Species", "Corundum, hardness 9"],
      ["Cause of color", "Iron, and in some stones color centers"],
      ["Shade range", "Pale lemon and canary to golden and orangy yellow"],
      ["Usual treatment", "Heating to deepen and even out the color"],
      ["Main sources", "Sri Lanka, Madagascar, Thailand, Tanzania, Australia"],
      ["Check before buying", "Saturation, brown or green modifiers, color stability"],
    ],
    sections: [
      {
        h: "Where the yellow comes from",
        p: [
          "Most yellow in corundum comes from iron in its ferric state, which gives a soft to medium color that heating can intensify. Some crystals owe part of their color to color centers, tiny defects that absorb blue light. Natural color centers can be stable, but yellow created or boosted by irradiation may fade under light or heat, so laboratories sometimes run a fading test before issuing a report.",
          "This matters to a retailer only if the color changes in the showcase. A stone sold as vivid canary that turns pale after a few weeks in a window comes back. When a stone is priced at the top of its range, ask whether a report covers stability.",
        ],
      },
      {
        h: "The Sri Lankan yellow tradition",
        p: [
          "Ceylon gravels produce yellow corundum in quantity, and much of the finest golden material on the market was cut on the island. Local and Indian demand has long been shaped by Vedic astrology, where this stone is called pukhraj and worn for the planet Jupiter. That market prefers clean, untreated goods in larger sizes and pays well for them, which keeps prices for the best material firm.",
          "In Western jewelry, golden corundum is often chosen as an affordable alternative to fancy yellow diamonds. It is harder than every colored gem except diamond and keeps its polish in rings worn daily.",
        ],
      },
      {
        h: "Grading what you see",
        p: [
          "Look for a clean yellow without brown or green. Pale lemon goods are the most affordable, while saturated canary and golden tones cost more per carat as size rises. Yellows are often eye clean in sizes where blues show silk, so buyers can be stricter on clarity. Zoning, seen as bands of stronger and weaker color, is common and may show from the side even when the face-up view looks even.",
          "Cut matters as much as color. A shallow stone loses brilliance and shows a gray window; a deep one turns dark and heavy. Compare the measurements on the listing to the carat weight before reserving, especially for calibrated sizes meant for an existing mounting.",
        ],
      },
      {
        h: "Matching yellows for sets and halos",
        p: [
          "Yellow is forgiving to match because the hue range is narrow, but saturation differences show clearly side by side. When building a halo or an eternity band, sort stones by saturation first: a lemon stone next to a golden one makes the whole piece look uneven. Stones cut from one rough parcel often share a tone, which is why matched suites are usually assembled from a single source.",
          "Golden corundum pairs well with white diamonds and with blue in two-tone designs. In yellow gold settings, pale stones can look washed out because the metal adds its own color; white gold or platinum prongs keep a light lemon stone looking crisp.",
        ],
      },
      {
        h: "Heated, unheated and what the label means",
        p: [
          "Heating is standard here and removes brownish tints while deepening the hue. It is accepted when disclosed. Beryllium diffusion, which can turn pale material bright yellow or orange, is a different process and is listed separately as diffusion treated. Untreated goods carry a premium, but the claim only becomes documented when a laboratory report is attached; otherwise the platform shows it as supplier-reported.",
        ],
      },
      {
        h: "Buying for stores and astrology clients",
        p: [
          "Retailers serving astrology clients often need weight in both carats and ratti, an unheated report and specific sizes, while bridal and fashion buyers care more about face-up size and color match. Use the carat filter for weight bands and the treatment filter for untreated goods, then check whether a report is attached. Approved trade accounts see prices per stone, can reserve from the listing, and can pull the same inventory into their own website through the API.",
        ],
      },
    ],
    faqs: [
      { q: "Is yellow sapphire the same as pukhraj?", a: "Yes. Pukhraj is the Hindi name for yellow sapphire, worn in Vedic astrology as the stone of Jupiter. Astrology buyers usually ask for unheated stones with a laboratory report, so check the treatment value and whether a report is attached." },
      { q: "Do yellow sapphires fade?", a: "Heated stones and those colored by iron are stable. Yellow produced or deepened by irradiation can fade in light, and a laboratory fading test detects it. If a vivid stone is priced far below the market, ask about a report." },
      { q: "Are Ceylon yellows better than other origins?", a: "The island produces many bright, clean yellows and the name carries weight, but quality varies within every source. Judge each stone on color, clarity and cut rather than origin alone, and treat origin as supplier-declared unless a report says otherwise." },
      { q: "What is the difference between yellow sapphire and citrine?", a: "Citrine is quartz, about 7 on the Mohs scale and far less expensive. Corundum is harder, denser and more brilliant. The two can look alike in photos, so identification relies on gem testing, and every stone here is declared as corundum by its supplier." },
      { q: "What carat weights are listed?", a: "There are {count} yellow stones in the catalog right now, from {min} to {max} ct. New stones are added as suppliers list them." },
      { q: "How do jewelry retailers buy these stones?", a: "Apply for a trade account. Once approved, you see prices at your account rate, can reserve online or through the API, and the supplier confirms the stone before it becomes an order." },
    ],
    related: [["/ceylon-sapphires", "Ceylon sapphires"], ["/unheated-sapphires", "Unheated sapphires"], ["/padparadscha-sapphire", "Padparadscha sapphires"], [REPORT, "Reading a lab report"]],
  },
  {
    key: "teal",
    slug: "teal-sapphire",
    name: "Teal sapphire",
    plural: "teal sapphires",
    h1: "Teal sapphires",
    metaTitle: "Teal Sapphire: Loose Blue-Green Stones for Retailers",
    description: "Loose teal sapphires in blue-green and green-blue tones from reviewed suppliers, with weight, size, treatment and origin evidence. Trade prices for approved jewelry retailers.",
    lede: "A teal sapphire is natural corundum that shows both blue and green, either blended into one color or as visible zones. Teal is a trade name, not a laboratory grade. The stones below come from reviewed suppliers and show photos, measurements and the declared treatment, so you can judge the balance of colors before reserving.",
    tones: ["#0a5157", "#178a8a", "#62cbc3"],
    facts: [
      ["Gem species", "Corundum, Mohs hardness 9"],
      ["Cause of color", "Iron and titanium (blue) layered with iron-related yellow"],
      ["Laboratory naming", "Greenish blue or bluish green sapphire"],
      ["Usual treatment", "Varies by source; check the value on each listing"],
      ["Main sources", "Australia, Montana (USA), Nigeria, Madagascar, Sri Lanka"],
      ["Check before buying", "Blue to green balance, zoning, look under warm light"],
    ],
    sections: [
      {
        h: "What jewelers mean by teal",
        p: [
          "Teal became a popular retail word over the last decade for corundum sitting between blue and green. A laboratory will describe the same stone as greenish blue or bluish green, because labs do not grade a color called teal. That gives sellers latitude, so judge the stone in front of you: some are almost blue with a green flash, others mostly green with a blue edge.",
          "Two causes stack together. Iron and titanium produce blue, iron on its own adds yellow, and the eye mixes them into green. When the causes grow in separate layers you see zoning, parallel bands that a cutter can blend face-up or deliberately show.",
        ],
      },
      {
        h: "Sources, and how Sri Lankan material compares",
        p: [
          "Much blue-green corundum comes from basalt-related deposits in Australia, Nigeria and Thailand, and from Montana, where crystals are often small and bright. Gravels in Sri Lanka and Madagascar add lighter, more sparkling material. Teal from the island is less common than its blues, so a matched pair is worth reserving when one appears.",
        ],
      },
      {
        h: "Reading color under different lights",
        p: [
          "These stones change more with lighting than pure blues. In daylight or cool LED the blue side usually leads; under warm tungsten or candlelight the green and yellow side comes forward. Watch the video where one is provided and read the photos with the light source in mind. For a bridal client, show the stone under the lighting it will actually live in.",
          "Tone matters as well. Dark material can turn olive or nearly black, which hurts its appeal, while medium tones with good saturation stay lively both outdoors and in a restaurant.",
        ],
      },
      {
        h: "How teal is graded and priced",
        p: [
          "With no laboratory grade for teal, the trade prices it on the same factors as other corundum: how attractive the color is, how clean the stone looks, how well it is cut and how large it is. An even, saturated blend that reads as one color usually sells for more than a stone with obvious banding, unless the banding is crisp enough to be the feature.",
          "Sizes above two carats with good clarity are uncommon in Montana and Sri Lankan material and are priced accordingly. Australian and Nigerian goods are found in larger sizes more often but tend to be darker. Use the carat filter together with the photos to find the balance of size and brightness a client wants.",
        ],
      },
      {
        h: "Describing teal to clients",
        p: [
          "Because teal shifts with light, product photos rarely tell the whole story. If you show a stone on your own website, picture it in daylight and in warm light, and describe it in plain words, for example more blue than green, or an even blend. Clients who expect a green stone and receive a mostly blue one can be disappointed. A short video turning the stone under one light source does more than several still images, which is why the video filter is useful here.",
        ],
      },
      {
        h: "Treatment and disclosure",
        p: [
          "Heating is used on blue-green goods from some sources and not from others, so there is no safe assumption. The treatment value tells you what the supplier declared. With a laboratory report attached, the listing is labelled lab documented and links the report; without one, unheated remains a supplier-reported claim. Diffusion treated material carries its own label.",
        ],
      },
      {
        h: "Using teal in a collection",
        p: [
          "Teal works in engagement rings, alternative bridal and men's jewelry, where buyers want something other than classic blue. Because each stone's balance of blue and green is personal, these sell better individually than in large matched parcels. Approved retailers can reserve a stone online once a client has decided, or show the live inventory on their own site through the API.",
        ],
      },
    ],
    faqs: [
      { q: "Is teal sapphire a real sapphire?", a: "Yes. It is natural corundum, the same mineral as blue sapphire and ruby. Teal only describes the blue-green color, which laboratories record as greenish blue or bluish green." },
      { q: "Are teal sapphires good for engagement rings?", a: "Corundum is 9 on the Mohs scale and has no cleavage, so these stones handle daily wear well. Pick a medium tone with good saturation and check it under warm light, where the green side shows more." },
      { q: "Why do teal stones cost less than fine blue?", a: "The market has historically paid most for pure blue, and blue-green goods were long sold at a discount. Demand has grown, but prices per carat usually stay below fine blues of similar size and quality." },
      { q: "Is teal sapphire heated?", a: "It depends on the source and the individual stone. Some blue-green goods are heated to lighten or brighten them, and others are sold untreated. Each listing states the supplier's treatment value, and a stone is labelled lab documented only when a report is attached." },
      { q: "How many teal sapphires are in stock?", a: "{count} teal stones are listed right now, from {min} to {max} ct. The list changes as stones sell and new ones arrive." },
      { q: "What is the difference between teal and parti?", a: "Teal is a blend or near blend of blue and green. Parti stones show two or more clearly separate colors, often blue, green and yellow, in distinct zones. See the parti page for those." },
    ],
    related: [["/parti-sapphire", "Parti sapphires"], ["/green-sapphire", "Green sapphires"], ["/blue-sapphire", "Blue sapphires"], ["/unheated-sapphires", "Unheated sapphires"]],
  },
  {
    key: "purple",
    slug: "purple-sapphire",
    name: "Purple sapphire",
    plural: "purple sapphires",
    h1: "Purple sapphires",
    metaTitle: "Purple Sapphire: Loose Violet Stones for Retailers",
    description: "Loose purple and violet sapphires from reviewed Sri Lankan suppliers, with weight, size, treatment and origin evidence per stone. Trade prices for approved jewelry retailers.",
    lede: "A purple sapphire is natural corundum colored by chromium, which adds red, together with iron and titanium, which add blue. Shades run from lavender to deep violet and plum. Loose violet, lavender and plum stones from reviewed Sri Lankan suppliers are listed below, with trade prices visible to approved retailers.",
    tones: ["#3f1a6b", "#7a3db3", "#c49cf0"],
    facts: [
      ["Mineral", "Corundum (Al2O3), hardness 9"],
      ["Cause of color", "Chromium (red) combined with the iron-titanium pair (blue)"],
      ["Shade range", "Lavender, violet, grape and plum"],
      ["Related stones", "Color-change corundum, blue in daylight and purple indoors"],
      ["Main sources", "Sri Lanka, Madagascar, Tanzania, Myanmar"],
      ["Check before buying", "Red to blue balance, gray masking, shift between lights"],
    ],
    sections: [
      {
        h: "How purple happens in corundum",
        p: [
          "Purple is a mixture. Chromium, the element behind ruby red, sits alongside the iron and titanium pairs that create blue, and the eye reads the sum as violet or purple. More chromium pushes a stone toward plum; more of the blue-making pair moves it toward violet. Gray or brown modifiers dull the color and lower the value.",
        ],
      },
      {
        h: "Purple, pink and ruby: where the lines fall",
        p: [
          "No single industry rule says where purple ends and pink or ruby begins. Laboratories describe the hue they see, and traders add names such as plum, grape, lavender or raspberry. Very saturated reddish purple goods are sometimes sold as purplish ruby in certain markets, which is why each listing keeps the supplier's own color term and lets the photos show the rest.",
          "Sri Lanka produces a wide spread of these shades, often in light, bright tones that suit fashion jewelry, along with some deep, velvety violets that rival a fine blue for presence.",
        ],
      },
      {
        h: "Color change and light sensitivity",
        p: [
          "Some Sri Lankan corundum is color change: blue or violet blue in daylight, turning purple under warm incandescent light. This is a separate category priced on the strength of the change. Ordinary violets and plums shift a little too, looking bluer outdoors and redder indoors, so read the photos and any video with the lighting in mind and show clients the stone in more than one light.",
        ],
      },
      {
        h: "Lavender, violet and plum compared",
        p: [
          "Lavender stones are light in tone with soft saturation and suit pastel jewelry and larger fashion pieces, where their lower price per carat lets a designer use bigger sizes. Violet goods sit between blue and purple, with medium tones that hold their color indoors. Plum shades lean red and dark and look rich in yellow gold.",
          "Each of these sells to a different client, so decide which shade a collection needs before shortlisting. Filtering by color and then comparing photos side by side is quicker than reading names, because suppliers use these words loosely.",
        ],
      },
      {
        h: "Clarity and cut in violet corundum",
        p: [
          "Silk and fingerprints are common in Sri Lankan material and are easier to see in lighter stones. A little silk softens the color pleasantly; dense silk makes the stone look milky. Native cuts are often deep to hold weight, so compare the length and width with the carat weight before reserving a stone for a specific setting.",
        ],
      },
      {
        h: "Treatment",
        p: [
          "Heating is applied to some purple goods to remove blue or brown and clean up the hue, while others reach the market unheated. There is no safe assumption, so read the value on each listing. A treatment value appears on every stone; an attached laboratory report makes it documented, otherwise it is supplier-reported. Diffusion treated material is labelled separately and never mixed into heated stock.",
        ],
      },
      {
        h: "A September birthstone in another color",
        p: [
          "Sapphire is the traditional birthstone for September, and it counts in any color, not only blue. Purple and violet give gift buyers a choice that still fits the tradition, and they suit anniversary pieces too, since sapphire marks the 45th wedding anniversary. For gift jewelry, calibrated stones of half a carat to one carat keep prices accessible while still showing clear color; plum and violet stones over two carats are scarcer and suit statement rings.",
        ],
      },
      {
        h: "Selling purple in a jewelry store",
        p: [
          "Purple pairs well with rose gold and halo designs, and gives a retailer an option between classic blue and pink. Lighter lavender stones usually cost less per carat and suit larger fashion pieces; saturated violet costs more. Approved trade accounts see prices on each listing, can reserve stones online, and can show live inventory on their own website through the API.",
        ],
      },
    ],
    faqs: [
      { q: "What are purple sapphires called in the trade?", a: "Traders use violet, plum and lavender for different shades. A laboratory report will describe the stone as purple, violet or reddish purple sapphire. All of them are natural corundum." },
      { q: "Is purple sapphire rare?", a: "Purple is less common than blue and yellow in most deposits, but it is not among the rarest colors; padparadscha and fine unheated blues are much harder to find. Saturated violet in larger sizes is the scarcest part of the range." },
      { q: "What is a color-change sapphire?", a: "It is corundum that looks blue or violet in daylight and purple or reddish under warm light, because its absorption sits balanced between the two. Sri Lanka is a known source, and strong, clean changes command the highest prices." },
      { q: "What sizes of purple stones are available now?", a: "The catalog lists {count} purple stones right now, from {min} to {max} ct. The range shifts as stones sell." },
      { q: "Can I find a matched pair?", a: "Pairs depend on what suppliers hold at the time. Use the shape and carat filters to shortlist similar stones and compare their photos, and contact the team if you need help comparing them." },
    ],
    related: [["/pink-sapphire", "Pink sapphires"], ["/blue-sapphire", "Blue sapphires"], ["/rubies", "Rubies"], [REPORT, "Reading a lab report"]],
  },
  {
    key: "pink",
    slug: "pink-sapphire",
    name: "Pink sapphire",
    plural: "pink sapphires",
    h1: "Pink sapphires",
    metaTitle: "Pink Sapphire: Loose Ceylon Pink Stones for Retailers",
    description: "Loose pink sapphires from reviewed Sri Lankan suppliers, pastel to hot pink, with weight, size, treatment and origin evidence per stone. Trade prices for approved retailers.",
    lede: "A pink sapphire is natural corundum colored by chromium, the same element that makes ruby red, at a lighter or less saturated level. Shades run from pastel to hot pink. Browse loose pinks from vetted suppliers on the island, each with photos, dimensions, a treatment value and declared origin.",
    tones: ["#a8205a", "#e0609a", "#ffb6d3"],
    facts: [
      ["Species", "Corundum, second only to diamond in hardness"],
      ["Cause of color", "Chromium, sometimes with iron adding purple or orange"],
      ["Shade range", "Pastel, baby pink, bubblegum, hot pink, purplish pink"],
      ["Boundary", "Deep, saturated goods may be graded ruby in some markets"],
      ["Main sources", "Sri Lanka, Madagascar, Myanmar, Tanzania"],
      ["Check before buying", "Purple or orange modifiers, saturation, report wording"],
    ],
    sections: [
      {
        h: "Pink or ruby?",
        p: [
          "Pink and red corundum are one mineral colored by one element. The trade draws a line somewhere along that scale and calls everything above it ruby, but the line is not fixed. Some laboratories and markets accept lighter, pinkish red goods as ruby; others grade them pink. When a deep pink is described as ruby, read the report wording, because the name changes the price a great deal.",
          "For most buyers the practical point is simpler: a stone priced as pink sapphire is good value next to the same color sold as a light ruby.",
        ],
      },
      {
        h: "The shades that sell",
        p: [
          "Pastel and light pinks suit everyday and fashion pieces and are the most affordable. Hot pink and vivid magenta carry strong saturation and are priced higher per carat. Many stones show a secondary hue: purplish pinks look cooler and richer, orangy pinks lean toward the padparadscha family. Chromium also gives these stones red fluorescence under ultraviolet light, which can make good material look brighter in daylight.",
        ],
      },
      {
        h: "Pink for bridal and everyday pieces",
        p: [
          "Pink corundum has become a regular request for engagement rings, often from clients who want color without the price of a fine ruby. For a center stone, medium tones read best: very light pastels can look washed out in a large setting, while the darkest shades lose sparkle in dim rooms. In accent stones and eternity bands, lighter pinks give a soft blush that pairs well with diamonds.",
          "Rose gold warms the color and suits orangy and pure pinks. White metals keep purplish pinks looking cool and crisp. When a client is torn between two shades, show both stones in the metal they prefer, because the setting changes the color more than most buyers expect.",
        ],
      },
      {
        h: "Clarity and size expectations",
        p: [
          "Light pinks show inclusions more readily than deep colors, so clarity matters more in pastel goods. Sri Lankan material is often clean in small and medium sizes; larger stones with vivid color and good clarity are much scarcer, and the price per carat rises steeply past two carats.",
        ],
      },
      {
        h: "Sri Lanka and pink corundum",
        p: [
          "Ceylon gravels have supplied pinks for centuries, usually bright, light to medium in tone and well suited to calibrated sizes. Madagascar added a large volume of vivid material from the late 1990s. Each listing records origin as declared by the supplier, and a stone is labelled lab documented for origin only when an attached report states a country.",
        ],
      },
      {
        h: "The orangy edge and padparadscha",
        p: [
          "Orangy pinks sit next to padparadscha and are sometimes offered under that name. If the orange is faint and the stone reads clearly pink, it belongs here and should be priced as a pink. When a seller asks a padparadscha price for an orangy pink, a laboratory report with padparadscha wording is the only thing that justifies it. For stones on the line, compare the photos with the padparadscha listings and read any report carefully.",
        ],
      },
      {
        h: "Heating and other treatments",
        p: [
          "Pink goods are commonly heated to remove a bluish or purplish tint and to clear silk, which is accepted when disclosed. Beryllium diffusion can push pink material toward orange and padparadscha colors; it is listed as diffusion treated, never as heated. Lead-glass filling, more common in low grade ruby, is listed as fracture filled. The treatment value sits on every listing and is supplier-reported unless a report is attached.",
        ],
      },
      {
        h: "Building a pink range",
        p: [
          "Pink is popular in engagement rings, birthday and anniversary pieces and in rainbow designs. For layouts with many stones, match tone first and hue second, because a purplish pink next to an orangy one is easy to spot. Approved retailers see prices on each listing, can reserve stones online, and can pull the same live inventory into their own store through the API.",
        ],
      },
    ],
    faqs: [
      { q: "Is pink sapphire valuable?", a: "Value depends on saturation, size and clarity. Vivid stones over two carats with good clarity cost much more per carat than pastels, and an unheated report adds a premium. Light pinks are among the more affordable colors of corundum." },
      { q: "What is the difference between pink sapphire and pink spinel?", a: "They are different minerals. Sapphire is corundum, 9 on the Mohs scale; spinel is about 8 and singly refractive. They can look alike, so identification relies on gem testing." },
      { q: "Do pink sapphires fade?", a: "Pink corundum colored by chromium is stable. A small number of pink to orange stones carry an unstable color component that fades with light exposure, which laboratories can test for. Ask about a report for stones priced at the top of the range." },
      { q: "How many pink stones are listed?", a: "{count} pink stones are in the catalog now, from {min} to {max} ct, and the selection changes as stones sell." },
      { q: "Can retailers buy these stones at trade prices here?", a: "Yes, once your business is approved for trade access. You then see each stone's price, can reserve it from the listing, and the supplier confirms before it becomes an order." },
    ],
    related: [["/padparadscha-sapphire", "Padparadscha sapphires"], ["/purple-sapphire", "Purple sapphires"], ["/rubies", "Rubies"], [HEAT, "Heat treatment basics"]],
  },
  {
    key: "green",
    slug: "green-sapphire",
    name: "Green sapphire",
    plural: "green sapphires",
    h1: "Green sapphires",
    metaTitle: "Green Sapphire: Loose Natural Stones for Retailers",
    description: "Loose green sapphires from reviewed suppliers, mint to forest green, with weight, size, treatment and origin evidence per stone. Trade prices for approved jewelry retailers.",
    lede: "A green sapphire is natural corundum colored by iron, usually with blue and yellow components that the eye blends together. Shades range from mint and seafoam to olive and forest green. Every stone listed here shows its weight, size, treatment value and declared origin, and approved retailers see a trade price per stone.",
    tones: ["#1b5228", "#3a8a46", "#93d27e"],
    facts: [
      ["Mineral", "Corundum, 9 on the Mohs scale, no cleavage"],
      ["Cause of color", "Iron, often as fine blue and yellow zones that blend"],
      ["Shade range", "Mint, seafoam, olive, forest green"],
      ["Usual treatment", "Some stones heated, others not; see each listing"],
      ["Main sources", "Australia, Thailand, Nigeria, Madagascar, Sri Lanka"],
      ["Check before buying", "Olive or gray modifiers, darkness, zoning, brightness"],
    ],
    sections: [
      {
        h: "Why corundum turns green",
        p: [
          "There is no single green chromophore in sapphire. Most green corundum contains iron in forms that read as yellowish, combined with iron and titanium pairs that add blue. When both sit in fine, alternating zones, the blend looks green. Extra yellow makes the stone olive; extra blue slides it toward teal.",
          "Because the color is a mixture, many of these stones show zoning from the side, and the face-up color can differ depending on how the cutter oriented the crystal.",
        ],
      },
      {
        h: "Next to emerald and tsavorite",
        p: [
          "Green corundum is often shown to clients who want a green gem that wears better than emerald. It is harder, far less prone to chipping, and rarely needs oil or resin in fractures. It does not match the glowing saturation of the best emerald or tsavorite garnet, so price it as a gem in its own right rather than a substitute.",
        ],
      },
      {
        h: "Compared with tourmaline and peridot",
        p: [
          "Clients choosing a green gem often weigh corundum against tourmaline and peridot. Tourmaline offers a wide range of greens at lower prices but is softer, around 7 to 7.5 on the Mohs scale, and peridot, at about 6.5 to 7, scratches more easily in rings. Corundum costs more but survives daily wear far better, which makes it the practical choice for an engagement ring or a signet.",
        ],
      },
      {
        h: "Tone, lighting and presentation",
        p: [
          "Green corundum is sensitive to tone. A stone that looks pleasantly deep in daylight can turn almost black in a dim room, while a light mint stone may look washed out in sunlight. Medium tones hold up best across conditions. Warm light tends to bring out yellow and push a stone toward olive; cool light shows more blue.",
          "When comparing listings, check the photos and video under different light where provided. A green that stays green indoors is worth more to a retailer than one that only looks right in a photo booth.",
        ],
      },
      {
        h: "Sources and the Sri Lankan share",
        p: [
          "The largest volumes come from basalt-related deposits in Australia, Thailand and Nigeria, where green and teal material is common and often dark. Sri Lanka produces fewer green stones, usually lighter and brighter, which can look livelier in small sizes. Australian and Nigerian rough is often large enough for stones of several carats, which is why bigger green goods are easier to find than bright blues of the same size. Origin on each listing is declared by the supplier unless an attached report states it.",
        ],
      },
      {
        h: "Treatment",
        p: [
          "Heating is used on some green goods, for example to lighten very dark material, while others go to market untouched. There is no safe assumption either way. Each listing carries a treatment value; an attached laboratory report makes the value documented, otherwise it is supplier-reported. Diffusion treated stones are listed separately.",
        ],
      },
      {
        h: "Calibrated greens for bands and accents",
        p: [
          "Calibrated sizes such as 5 by 3 mm or 6 by 4 mm are used in channel set bands and accent work. Because green tones vary from stone to stone, shortlist a few more than you need and compare their photos side by side before reserving. Australian rough is a common source of calibrated green and teal, often precision cut abroad, while Sri Lankan greens are more often native cut and sold as single stones.",
        ],
      },
      {
        h: "What sells in green",
        p: [
          "Medium tones with clear, bright color and little olive or gray are the easiest to sell. Mint and seafoam suit pastel and fashion pieces, while deeper forest shades work in men's rings and vintage-style settings. Approved retailers can filter by carat weight and shape, reserve directly from a listing, and show the same live inventory on their own website through the API.",
        ],
      },
    ],
    faqs: [
      { q: "Is green sapphire a real sapphire?", a: "Yes. Green stones are corundum just like blue sapphire and ruby; the trade uses the word sapphire for every color of corundum except red." },
      { q: "Is green sapphire expensive?", a: "It usually costs less per carat than blue, pink or padparadscha of similar size and quality. Bright, clean stones in medium tones and larger sizes cost the most." },
      { q: "Is green sapphire good for an engagement ring?", a: "Corundum is 9 on the Mohs scale, tougher than emerald and suited to daily wear. Choose a medium tone so the color stays visible indoors." },
      { q: "Which green stones are available now?", a: "There are {count} green stones listed right now, from {min} to {max} ct. The filters above narrow by shape, treatment and stones with video." },
      { q: "Why do some green sapphires look olive?", a: "Olive comes from extra yellow and a darker tone. It is a natural result of how iron colors corundum and is usually priced below a clear green." },
    ],
    related: [["/teal-sapphire", "Teal sapphires"], ["/parti-sapphire", "Parti sapphires"], ["/yellow-sapphire", "Yellow sapphires"], ["/wholesale-sapphires", "Wholesale sapphires"]],
  },
  {
    key: "padparadscha",
    slug: "padparadscha-sapphire",
    name: "Padparadscha sapphire",
    plural: "padparadscha sapphires",
    h1: "Padparadscha sapphires",
    metaTitle: "Padparadscha Sapphire: Loose Ceylon Stones for the Trade",
    description: "Loose padparadscha sapphires in pinkish orange and orangy pink from reviewed Sri Lankan suppliers, with treatment and origin evidence per stone. Trade prices for approved retailers.",
    lede: "A padparadscha sapphire is natural corundum in a delicate blend of pink and orange, named after the Sinhalese word for the color of the lotus blossom. Sri Lanka is its classic source. Stones below come from reviewed suppliers on the island, with report details shown whenever a laboratory document is attached.",
    tones: ["#c9524c", "#f0947a", "#ffcdb5"],
    facts: [
      ["Species", "Corundum, hardness 9, density about 4.0"],
      ["Color", "Pinkish orange to orangy pink, light to medium tone"],
      ["Name", "From Sinhalese padmaraga, the color of the lotus"],
      ["Classic source", "Sri Lanka; also Madagascar and Tanzania"],
      ["Main treatment risk", "Beryllium diffusion, which only a lab can rule out"],
      ["Check before buying", "Pink and orange balance, report wording, color stability"],
    ],
    sections: [
      {
        h: "What counts as padparadscha",
        p: [
          "The name covers a narrow window: a soft mix of pink and orange in a light to medium tone, with neither hue swamping the other. Stones that are mostly orange, mostly pink, too dark or too brown fall outside it. Laboratories publish their own descriptions of the range and do not all draw the edges in the same place, so one lab's padparadscha may be another's pinkish orange sapphire.",
          "For a retailer, the report wording is the product. The same stone can be worth very different amounts with and without the name, so for anything priced on it, check whether a laboratory report is attached and exactly what it says.",
        ],
      },
      {
        h: "Why the island owns the name",
        p: [
          "The color has been prized in Sri Lanka for centuries, and the classic stone in the trade's mind is a Ceylon gem with a soft sunset glow. Ratnapura and the surrounding gem gravels remain the best known source on the island. Madagascar and Tanzania have produced material in the same range since the 1990s, often with more pink. Origin matters to collectors, but listings record it as declared by the supplier unless an attached report states a country.",
        ],
      },
      {
        h: "The beryllium diffusion story",
        p: [
          "Around 2001, large quantities of bright orange and pinkish orange corundum reached the market. They turned out to have been heated with beryllium, which diffused into the stones and created the color. The process was not disclosed at first, and it changed how laboratories test this hue. Today any report for a stone sold under this name should say whether beryllium was detected.",
          "On the platform, diffusion treated stones carry their own value and are never mixed with heated goods. Conventional heating without beryllium is common in this color and accepted when disclosed.",
        ],
      },
      {
        h: "Color stability",
        p: [
          "Some pinkish orange corundum contains a color component that fades with light exposure and slowly returns in the dark. Laboratories can run a fading test, and many state the result. A stone that loses its orange after a few days in a showcase will disappoint the client, so for top-priced pieces ask whether the report covers stability.",
        ],
      },
      {
        h: "Reading a padparadscha report",
        p: [
          "A useful report for this color names the species and variety, states the treatment finding, and says in plain words whether the color falls within the laboratory's padparadscha range. Many also comment on color stability or on beryllium. If the report only gives a plain hue description, the stone is being sold on its color rather than the name and should be priced that way.",
          "Check that the weight and measurements on the report match the listing. Small differences come from rounding; larger ones may mean the stone has been recut since testing, which can shift the color slightly. Report dates matter for the same reason.",
        ],
      },
      {
        h: "Setting and showing the color",
        p: [
          "The soft glow that defines a padparadscha sapphire is easy to drown. Yellow gold adds warmth and can push a pinkish stone toward orange, while white metals keep the pink side visible. Rose gold sits between the two and is a common choice. In a halo, white diamonds lift the color; colored accents usually compete with it.",
        ],
      },
      {
        h: "Buying for a retail line",
        p: [
          "Fine padparadscha sapphires over two carats are rare and expensive. Smaller stones and lighter, peachier colors are more accessible and often fit an engagement ring budget better. Approved retailers see a trade price on each listing, can reserve online, and can show the same live stones on their own website through the API.",
        ],
      },
    ],
    faqs: [
      { q: "Why is padparadscha sapphire so expensive?", a: "Its color sits in a narrow range few stones reach, the classic source is limited, and many candidates turn out to be diffusion treated or outside the color window when tested. Demand from collectors and bridal clients does the rest." },
      { q: "How do I know a padparadscha sapphire is not diffusion treated?", a: "Only a laboratory test can tell. Look for a report stating no indications of beryllium diffusion. Here, a stone shows lab documented treatment only when a report is attached to its listing." },
      { q: "What is the difference between padparadscha and peach sapphire?", a: "Peach is a trade name for lighter, softer pink-orange stones that may not meet a laboratory's padparadscha definition. They can look similar and usually cost much less. See the peach page for those stones." },
      { q: "How many padparadscha stones are listed?", a: "{count} stones are listed under this color right now, from {min} to {max} ct. Each shows the supplier's treatment and origin claims and any attached report." },
      { q: "Is padparadscha suitable for an engagement ring?", a: "Yes. It is corundum, 9 on the Mohs scale, and wears well. Many couples choose it instead of a diamond; pick a stone whose report covers treatment and color stability." },
    ],
    related: [["/peach-sapphire", "Peach sapphires"], ["/pink-sapphire", "Pink sapphires"], ["/ceylon-sapphires", "Ceylon sapphires"], [REPORT, "Reading a lab report"]],
  },
  {
    key: "peach",
    slug: "peach-sapphire",
    name: "Peach sapphire",
    plural: "peach sapphires",
    h1: "Peach sapphires",
    metaTitle: "Peach Sapphire: Loose Natural Stones for Retailers",
    description: "Loose peach sapphires in soft pink-orange tones from reviewed Sri Lankan suppliers, with weight, size, treatment and origin evidence. Trade prices for approved jewelry retailers.",
    lede: "A peach sapphire is natural corundum in a soft, light blend of pink and orange, usually paler or less saturated than padparadscha. Peach is a trade name rather than a laboratory grade. Here you can compare soft pink-orange stones from reviewed Sri Lankan suppliers, with photos, measurements and the supplier's treatment value on every listing.",
    tones: ["#cf7f62", "#f2b293", "#ffe2cf"],
    facts: [
      ["Gem species", "Corundum, hardness 9"],
      ["Color", "Light pinkish orange, peach and apricot tones"],
      ["Laboratory naming", "Usually orangy pink or pinkish orange sapphire"],
      ["Usual treatment", "Heating is common; diffusion must be ruled out"],
      ["Main sources", "Sri Lanka, Madagascar, Tanzania"],
      ["Check before buying", "Brown modifiers, transparency, diffusion and fading notes"],
    ],
    sections: [
      {
        h: "Peach, padparadscha and the space between",
        p: [
          "Peach grew popular in bridal jewelry in the late 2010s as a softer, more affordable cousin of padparadscha. The two share a hue family; the difference is usually tone and saturation. Peach stones are lighter or more muted, and many would not meet a laboratory's padparadscha definition. That is not a flaw: for many clients the gentle color is the whole point.",
          "Because peach is a marketing name, treat it as a description of the look and read the color on a report if one is attached.",
        ],
      },
      {
        h: "Where the color comes from",
        p: [
          "Like its rarer cousin, the color mixes chromium, which adds pink, with yellow and orange from iron or color centers. The balance shifts from stone to stone, so one may lean apricot while another looks closer to salmon. Brown modifiers make the gem look dull and are the main thing to avoid.",
        ],
      },
      {
        h: "Treatment and stability",
        p: [
          "Heating is common in this color range and accepted when disclosed. Beryllium diffusion, which can create orange and pink-orange colors, is a separate treatment and is listed as such. Some pink-orange corundum can fade slightly in strong light, and laboratories can test for it. Each listing shows a treatment value, supplier-reported unless a laboratory report is attached.",
        ],
      },
      {
        h: "Cut, clarity and size",
        p: [
          "Light colors reveal clarity more than dark ones, so inclusions and silk are easier to see here. Look for good transparency and an even face-up color. A well cut light stone sparkles; a shallow one shows a window. Compare the carat weight with the length and width on the listing to judge the face-up size you are paying for.",
        ],
      },
      {
        h: "Pricing peach against padparadscha",
        p: [
          "Because the name does not depend on a laboratory window, peach goods are priced on how attractive the color is, how clean the stone looks and its size. A bright, clean stone of two carats can cost a fraction of a certified padparadscha of similar size. That gap is the main reason retailers stock peach: it offers the look for clients who cannot stretch to the rarer gem.",
          "Some stones sold as peach would pass a laboratory's padparadscha test. If a listing has a report attached, read the color description; if it names padparadscha, expect the price to reflect it.",
        ],
      },
      {
        h: "Metal and design choices",
        p: [
          "Rose gold is the most common partner because it echoes the pink side of the color. Yellow gold brings out the orange and suits vintage designs. White gold and platinum keep a pale stone crisp but can make it look cooler. In three-stone rings, peach pairs naturally with white sapphire or diamond side stones.",
        ],
      },
      {
        h: "Why peach became a bridal favorite",
        p: [
          "Peach caught on with couples looking for a warm, romantic color that is less expected than blue and less loud than vivid pink. It photographs well in natural light, which helped it spread on social media, and it suits the vintage and nature-inspired designs many independent jewelers sell. For a retailer, that usually means a younger bridal client, often ordering a custom ring, so good photos and a clear treatment statement matter to the sale.",
        ],
      },
      {
        h: "Sizes and shapes",
        p: [
          "Ovals, cushions and pears are the most common shapes in Sri Lankan material in this color, usually between half a carat and three carats. Larger stones exist, but color tends to deepen as size increases, which can push a stone toward the padparadscha range and its price. Light, clean stones over three carats are therefore uncommon. Compare face-up size with the measurements rather than weight alone.",
        ],
      },
      {
        h: "Selling peach in a store",
        p: [
          "It gives retailers a price point below padparadscha for clients who love the color. Approved trade accounts see prices on each listing, can reserve stones online, and can display the same inventory on their own website through the API.",
        ],
      },
    ],
    faqs: [
      { q: "Is peach sapphire a real sapphire?", a: "Yes. The mineral is corundum; peach only names its light pink-orange color, which laboratories usually record as orangy pink or pinkish orange." },
      { q: "Is a peach sapphire a padparadscha?", a: "Occasionally the same stone could be called either, but usually not. Padparadscha is a narrower, more saturated window that a laboratory must confirm, while stones sold as peach are typically lighter and cost much less." },
      { q: "Are peach sapphires good for engagement rings?", a: "Yes. A hardness of 9 means it copes with daily wear. Choose a clean stone with good transparency, since light colors show inclusions more easily." },
      { q: "How many peach stones are listed?", a: "{count} peach stones are listed now, from {min} to {max} ct, with new stones added as suppliers list them." },
      { q: "Do peach sapphires change color?", a: "Most are stable. A small number of pink-orange stones fade slightly under strong light and recover in the dark; a laboratory fading test detects this." },
    ],
    related: [["/padparadscha-sapphire", "Padparadscha sapphires"], ["/pink-sapphire", "Pink sapphires"], ["/yellow-sapphire", "Yellow sapphires"], [HEAT, "Heat treatment basics"]],
  },
  {
    key: "bi-color",
    slug: "parti-sapphire",
    name: "Parti sapphire",
    plural: "parti and bi-color sapphires",
    h1: "Parti and bi-color sapphires",
    metaTitle: "Parti Sapphire: Loose Bi-Color Stones for Retailers",
    description: "Loose parti and bi-color sapphires with natural blue, green and yellow zones from reviewed suppliers, with weight, size, treatment and origin evidence. Trade prices for retailers.",
    lede: "A parti sapphire is natural corundum that shows two or more distinct colors in one stone, usually blue, green and yellow in separate zones. Bi-color means the same thing with two colors. Each listing below shows its zoning in photos, with weight, size and the declared treatment, so you can see how the colors sit before you reserve.",
    tones: ["#1d4fc4", "#2f9a7a", "#e3b416"],
    facts: [
      ["Species", "Corundum with zoned growth, hardness 9"],
      ["Cause of color", "Growth zones with different iron and titanium content"],
      ["Common pairs", "Blue and yellow, blue and green, green and yellow"],
      ["Name", "Parti, short for particolored"],
      ["Main sources", "Australia, Montana (USA), Sri Lanka, Nigeria, Madagascar"],
      ["Check before buying", "Zone sharpness, face-up balance, how the cut shows zones"],
    ],
    sections: [
      {
        h: "How one crystal ends up with two colors",
        p: [
          "Corundum grows in layers. When the chemistry of the fluid around a growing crystal changes, so does the color of the next layer. Zones rich in iron and titanium turn blue, zones with iron alone turn yellow, and where the two overlap the eye sees green. Most sapphires are cut to hide this zoning; parti stones are cut to show it.",
          "Each one is a record of its own growth, which is why no two look alike and why matching pairs is hard.",
        ],
      },
      {
        h: "Parti, bi-color and teal",
        p: [
          "Parti is short for particolored, a word for anything with patches of different colors. Bi-color is used when there are two clear colors, often a blue end and a yellow end in an elongated stone. Teal describes a blend, where blue and green mix into one color rather than sitting side by side. Listings keep the supplier's own term, so you may see bicolor, bi-color and parti used for the same kind of stone.",
        ],
      },
      {
        h: "Sources, and Sri Lankan bi-colors",
        p: [
          "Queensland in Australia is the best known source of parti material, often with strong green and yellow. Montana and Nigeria add smaller, bright crystals. Sri Lankan bi-colors tend to show a blue zone against colorless or yellow areas and are often lighter in tone. Origin is supplier-declared unless an attached report states it.",
        ],
      },
      {
        h: "How the cut changes what you see",
        p: [
          "The cutter decides what the client sees. Cut with the zones running across the length of an oval or emerald cut, the colors appear as bands from end to end. Cut face-up through the zones, a stone may show one color in the center and another around the edge. Look at the photos and video for both the face-up view and the side, and remember that a deep native cut can concentrate one color.",
        ],
      },
      {
        h: "Zoned stones under different light",
        p: [
          "Zoned stones change with light in an uneven way. Under warm light the yellow zones glow and the blue darkens; under cool light the blue brightens and the yellow can look pale. A stone that looks balanced in one light may look one-sided in another, so view the photos and video with that in mind and describe the stone to clients honestly as more blue or more yellow.",
        ],
      },
      {
        h: "Designing with parti sapphires",
        p: [
          "These stones reward simple settings. A bezel or a plain four or six prong mounting lets the zoning do the work, and an elongated shape such as an oval, pear or emerald cut shows the bands best. East-west settings, where the stone lies across the finger, are popular for showing a blue end and a yellow end side by side.",
          "Because every stone is different, designers often build the piece around the stone rather than fitting a stone to a stock mounting. That makes parti sapphires a good match for custom work and for retailers who sell one-of-a-kind pieces.",
        ],
      },
      {
        h: "What makes one stone better than another",
        p: [
          "The best examples show crisp, well separated zones that are visible face-up, bright colors without gray, and enough clarity that inclusions do not distract from the pattern. Muddy transitions, where the colors mix into a dull green, are less desirable. Size matters as well, since larger stones give the zones more room to show.",
        ],
      },
      {
        h: "Treatment, and selling one-of-a-kind stones",
        p: [
          "Heating may be used to brighten the blue or yellow zones, and other stones are sold untreated, so check the value on every listing. Unheated is supplier-reported unless a report is attached, and diffusion treated material is listed separately. These stones suit one-of-a-kind engagement rings and statement pieces, where uniqueness is the selling point. Approved retailers can reserve online and show the live stones on their own website through the API.",
        ],
      },
    ],
    faqs: [
      { q: "What is a parti sapphire?", a: "A natural sapphire with two or more distinct colors, typically blue, green and yellow, visible as separate zones in one stone. The name comes from particolored." },
      { q: "Is bi-color sapphire natural?", a: "The color zoning is a natural growth feature of corundum. Treatments such as heating may be applied afterward, so check the treatment value on each listing and any attached report." },
      { q: "Are parti sapphires valuable?", a: "They usually cost less per carat than fine single-color blues or padparadscha, but strong, well defined zoning in clean, larger stones is in demand and priced accordingly. Value rests on how attractive the split looks face-up." },
      { q: "How many parti and bi-color stones are available?", a: "{count} stones are listed now, from {min} to {max} ct. Each has its own photos, so you can see the zones before reserving." },
      { q: "Can I find a matching pair?", a: "True matches are rare because every stone's zoning is different. Use the shape and carat filters to shortlist similar stones and compare their photos." },
    ],
    related: [["/teal-sapphire", "Teal sapphires"], ["/green-sapphire", "Green sapphires"], ["/blue-sapphire", "Blue sapphires"], ["/sapphires", "All sapphires"]],
  },
];

export const colorPageBySlug = (slug: string) => COLOR_PAGES.find((p) => p.slug === slug);
export const colorPageByKey = (key: string) => COLOR_PAGES.find((p) => p.key === key);
