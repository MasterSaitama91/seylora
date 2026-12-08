/**
 * Sapphire shape pages (/oval-sapphire ...) and carat pages (/1-carat-sapphire ...). Same structure as the color pages:
 * answer-first lede, at-a-glance table, editorial sections and FAQs. {count}, {min} and {max} in an FAQ answer are
 * filled from live stock and dropped while the page has none. Sizes in mm are typical figures for well proportioned
 * stones (sapphire density about 4.0) and are always described as approximate.
 * Content rules: US spelling, no em or en dashes, no claims the platform data cannot back.
 */
export type FacetPageDef = {
  kind: "shape" | "carat";
  key: string; // shape key ("oval") or carat band key ("1")
  slug: string;
  name: string; // "Oval sapphire"
  plural: string; // "oval sapphires"
  navName: string; // "Oval", "1 ct"
  shapes?: string[]; // stored shape values this page covers
  carat?: string; // CARAT_BANDS key
  h1: string;
  metaTitle: string;
  description: string;
  lede: string;
  facts: [string, string][];
  sections: { h: string; p: string[] }[];
  faqs: { q: string; a: string }[];
  related: [string, string][];
};

const HEAT = "/learn/sapphire-heat-treatment-basics";
const REPORT = "/learn/reading-a-gemstone-certificate";

export const SHAPE_PAGES: FacetPageDef[] = [
  {
    kind: "shape",
    key: "oval",
    slug: "oval-sapphire",
    name: "Oval sapphire",
    plural: "oval sapphires",
    navName: "Oval",
    shapes: ["oval"],
    h1: "Oval sapphires",
    metaTitle: "Oval Sapphire: Loose Oval Cut Stones for Retailers",
    description: "Loose oval sapphires from reviewed Sri Lankan suppliers, with weight, measurements, color and treatment on every stone. Trade prices for approved retailers.",
    lede: "An oval sapphire is corundum cut as an elongated brilliant, the shape suppliers choose most often because it keeps the most weight from a sapphire crystal. Every stone here comes from a reviewed supplier in Sri Lanka and shows its weight, measurements, color and stated treatment; approved retailers also see a trade price.",
    facts: [
      ["Outline", "Elongated ellipse with a brilliant style crown and pavilion"],
      ["Typical ratio", "Length to width of about 1.25 to 1.50"],
      ["Why it is common", "Follows the long habit of corundum crystals, so less weight is lost"],
      ["Watch for", "Bow tie shadow, windowing in shallow stones, deep native pavilions"],
      ["Approximate size", "About 7 x 5 mm at 1 ct and 8.5 x 6.5 mm at 2 ct, varying with depth"],
      ["Common settings", "Solitaire and three stone rings, halos, pendants, drop earrings"],
    ],
    sections: [
      {
        h: "Why so many sapphires are cut as ovals",
        p: [
          "Sapphire rough usually grows as a barrel or a tapered, six sided crystal that is longer than it is wide. When a cutter lays an elongated outline over that shape, far more of the crystal survives than it would with a circle, and in a material priced by the carat that difference decides the cut. This is why ovals make up the largest group of loose stones in almost any dealer's parcel, including this catalog.",
          "The shape also forgives. A gentle curve on every side has no corners to chip and no points to protect, and the brilliant facet pattern spreads color evenly across the face. Cutters in Ratnapura and Beruwala can place a stronger band of color low in the pavilion, where it lifts the whole gem, without the outline drawing attention to it.",
        ],
      },
      {
        h: "Length to width ratio and face-up size",
        p: [
          "Divide the length by the width to get the ratio. Around 1.30 to 1.40 reads as a classic oval; under 1.20 starts to look nearly round, and over 1.50 begins to feel slender. There is no single correct number, but a matched pair or a run of stones for one design should sit within a few hundredths of each other.",
          "Corundum is denser than diamond, so a one carat stone faces up smaller. A well proportioned 1 ct oval is roughly 7 by 5 mm, and a 2 ct stone is roughly 8.5 by 6.5 mm. If a listing shows much smaller measurements for its weight, the extra carats are sitting in a deep belly that adds weight but not visible size.",
        ],
      },
      {
        h: "Bow ties, windows and native cuts",
        p: [
          "Most elongated brilliants show a bow tie: a darker band across the middle where facets reflect the viewer instead of light. In sapphire it can be faint or heavy depending on depth and pavilion angles. Look at the listing photos and any video in motion; a shadow that comes and goes as the stone tilts is normal, one that stays black from every angle is not.",
          "Shallow ovals can window, letting you see straight through the center like looking into a pool. Many Sri Lankan stones are native cut, meaning the lapidary kept weight with a deep, sometimes uneven pavilion. These can be lively and good value, but they may need a taller setting, and some retailers send the best of them for a precision recut.",
        ],
      },
      {
        h: "Color and treatment across the oval range",
        p: [
          "Ovals come in every color the island produces, from cornflower and royal blues to yellow, pink, teal and the pinkish orange padparadscha. Use the color links on this page or the color filter to narrow the list. Each stone carries a treatment value: heated, unheated, or another stated process.",
          "A value marked lab documented has a laboratory report attached to the listing. Without one, it is the supplier's statement. For an unheated stone or a larger blue, a report from a recognized laboratory is worth having before the gem goes into a finished piece.",
        ],
      },
      {
        h: "Buying ovals for a jewelry line",
        p: [
          "Ovals suit solitaires, halo rings, three stone designs, pendants and drop earrings, and they are the easiest shape to source in calibrated sizes such as 7 x 5, 8 x 6 and 9 x 7 mm. When you plan a collection, fix the size first, then the color range you will accept, then the treatment, and reserve stones that fit all three.",
          "On Seylora a reservation goes to the supplier, who confirms the stone is still in hand before the order goes ahead. Hold several candidates if you are matching a pair; you can release the ones you do not need.",
        ],
      },
    ],
    faqs: [
      { q: "How many oval sapphires are listed right now?", a: "There are {count} loose ovals in the catalog at the moment, from {min} to {max} ct. The count updates as suppliers list and sell stones." },
      { q: "What size is a 1 carat oval sapphire?", a: "Roughly 7 by 5 mm face up, though cut depth changes it. Sapphire is heavier than diamond for its size, so a 1 ct oval looks smaller than a 1 ct oval diamond, which is closer to 7.7 by 5.7 mm." },
      { q: "Is an oval cut sapphire cheaper than a round?", a: "Per carat it often is, because a round wastes more of the crystal and calibrated rounds are scarcer in larger sizes. Color, clarity, treatment and origin still matter far more than shape, so compare stones of similar quality." },
      { q: "Why does my oval have a dark band in the middle?", a: "That is a bow tie, a shadow common to elongated brilliant cuts. A light, shifting bow tie is normal. A wide band that stays dark from every angle points to pavilion angles that leak light, and it lowers the stone's value." },
      { q: "Do these ovals come with a laboratory report?", a: "Some do. When a report is attached, the listing shows it and marks the treatment as lab documented. You can also filter for stones with a certificate attached." },
    ],
    related: [["/round-sapphire", "Round sapphires"], ["/cushion-cut-sapphire", "Cushion cut sapphires"], ["/blue-sapphire", "Blue sapphires"], ["/1-carat-sapphire", "1 carat sapphires"], [HEAT, "Heat treatment in sapphire"]],
  },
  {
    kind: "shape",
    key: "round",
    slug: "round-sapphire",
    name: "Round sapphire",
    plural: "round sapphires",
    navName: "Round",
    shapes: ["round"],
    h1: "Round sapphires",
    metaTitle: "Round Sapphire: Loose Round Cut Stones for the Trade",
    description: "Loose round sapphires from reviewed Sri Lankan suppliers. Diameter, weight, color and treatment on every listing, with trade prices for approved retailers.",
    lede: "A round sapphire is cut as a circular brilliant, the most symmetrical outline the gem can take and the hardest to cut without losing weight. The stones on this page come from reviewed suppliers in Sri Lanka, each listed with its diameter, weight, color and stated treatment.",
    facts: [
      ["Outline", "Circular, usually with a brilliant facet pattern"],
      ["Approximate size", "About 6 mm across at 1 ct, 7.5 mm at 2 ct, 8.5 mm at 3 ct"],
      ["Yield from rough", "Lower than an oval or cushion cut from the same crystal"],
      ["Strengths", "Even brilliance, no bow tie, the easiest shape to pair"],
      ["Watch for", "Windowing in shallow stones, extra depth below the girdle"],
      ["Common settings", "Studs, solitaires, halos, accent and side stones"],
    ],
    sections: [
      {
        h: "What makes rounds scarcer",
        p: [
          "A sapphire crystal is rarely as wide as it is long, so turning it into a circle means grinding away the ends. Yield for any faceted corundum is modest, and a round usually costs noticeably more weight than an oval cut from the same piece of rough. With the material sold by the carat, most cutters choose the outline that saves weight unless the crystal is already short and stubby.",
          "That is why a fine round usually carries a higher price per carat than an oval of the same color and clarity, and why calibrated rounds above a couple of carats are hard to collect in matching sets. Small rounds, by contrast, are cut in large numbers for accent and pavé work.",
        ],
      },
      {
        h: "Brilliance, symmetry and no bow tie",
        p: [
          "Because every side is the same distance from the center, a well cut round returns light evenly and shows no bow tie. That makes it the most forgiving outline for strongly colored material, which can look dark in elongated cuts. Rounds also sparkle well in small sizes, which is why studs and halos use them.",
          "The trade off is that symmetry exposes poor cutting. An off center culet, a wavy girdle or a lopsided table is easy to spot. Check the top view photo for an evenly spaced star pattern and a table centered in the outline.",
        ],
      },
      {
        h: "Diameter, depth and how big a round looks",
        p: [
          "Sapphire weighs about 13 percent more than diamond for the same volume, so rounds face up smaller per carat. A typical 1 ct stone measures close to 6 mm across, a 2 ct stone about 7.5 mm and a 3 ct stone about 8.5 mm. Deep native cuts can weigh the same with a diameter half a millimeter or more smaller.",
          "Compare the listed diameter with the weight. If a 1.20 ct round is only 5.6 mm wide, much of the weight sits under the girdle and the gem will need a taller setting. Shallow stones have the opposite problem and may show a window through the center.",
        ],
      },
      {
        h: "Rounds for matched pairs and studs",
        p: [
          "Earrings and three stone designs need stones that match in diameter, color and tone. Circles are the easiest outline to pair because there is no ratio to match, only size and color. When pairing, look for stones from the same supplier and compare them side by side on video under the same light.",
          "For studs, a diameter difference of a tenth of a millimeter is invisible once set, but a difference in tone is not. Reserve a few candidates at once and release the ones that do not match.",
        ],
      },
      {
        h: "Color, treatment and documentation",
        p: [
          "The rounds on this page cover the colors suppliers have listed, from blue to yellow, pink and teal. Each listing states the treatment and marks it lab documented only when a laboratory report is attached.",
          "If you plan to sell a round as unheated, buy one with a report. Heat treatment cannot be confirmed or ruled out without laboratory testing, and customers buying a center stone increasingly ask to see the paperwork.",
        ],
      },
      {
        h: "Native rounds and precision cut rounds",
        p: [
          "Sri Lankan workshops cut rounds two ways. Native rounds are shaped by eye on a hand driven wheel to save weight, so the outline may be slightly out of round and the pavilion deeper than ideal. Precision rounds are cut on machines to set angles, with an even outline and a calibrated diameter that drops straight into a ready made mounting.",
          "Both have a place. Native stones often cost less per carat and can show lovely color, while precision stones save setting time and suit production lines. The listing photos and measurements usually make the difference clear: a precision round lists two diameters within a few hundredths of each other.",
        ],
      },
    ],
    faqs: [
      { q: "How many round sapphires are available?", a: "{count} loose rounds are listed now, ranging from {min} to {max} ct. Use the filters for color, treatment and carat level." },
      { q: "What size is a 1 carat round sapphire?", a: "Close to 6 mm in diameter for a well proportioned stone. A 1 ct round diamond is about 6.5 mm, so the sapphire looks a little smaller for the same weight." },
      { q: "Why do round sapphires cost more per carat?", a: "Cutting a circle from an elongated crystal loses more weight than cutting an oval or cushion, so each remaining carat costs more. Larger matched rounds are also less common." },
      { q: "Are rounds good for engagement rings?", a: "Sapphire is 9 on the Mohs scale, hard enough for daily wear, and a round center shows even color without a bow tie. Choose a setting that protects the girdle, such as four or six prongs or a bezel." },
      { q: "What diameter is a 2 carat round sapphire?", a: "About 7.5 mm for a stone of normal depth. Native cuts of the same weight can measure closer to 7 mm because more of the weight sits below the girdle." },
    ],
    related: [["/oval-sapphire", "Oval sapphires"], ["/cushion-cut-sapphire", "Cushion cut sapphires"], ["/blue-sapphire", "Blue sapphires"], ["/2-carat-sapphire", "2 carat sapphires"], [REPORT, "Reading a gemstone certificate"]],
  },
  {
    kind: "shape",
    key: "cushion",
    slug: "cushion-cut-sapphire",
    name: "Cushion cut sapphire",
    plural: "cushion cut sapphires",
    navName: "Cushion",
    shapes: ["cushion"],
    h1: "Cushion cut sapphires",
    metaTitle: "Cushion Cut Sapphire: Loose Stones for Jewelers",
    description: "Loose cushion cut sapphires from reviewed Sri Lankan suppliers, with measurements, color and treatment for every stone. Trade prices for approved retailers.",
    lede: "A cushion cut sapphire has a square or slightly rectangular outline with rounded corners and broad facets, a shape that keeps weight and shows saturated color. These stones come from reviewed suppliers in Sri Lanka and list their weight, measurements, color and stated treatment.",
    facts: [
      ["Outline", "Square to rectangular with rounded corners"],
      ["Typical ratio", "1.00 to 1.15 for square, up to about 1.30 for elongated"],
      ["Facet style", "Brilliant or mixed, often with large pavilion facets"],
      ["Why cutters like it", "Keeps weight from blocky rough and carries color well"],
      ["Watch for", "Extra depth, an off center culet, small face-up size for the weight"],
      ["Common settings", "Halo and solitaire rings, vintage style designs, pendants"],
    ],
    sections: [
      {
        h: "A shape with a long history in Ceylon stones",
        p: [
          "Before modern round brilliants, most fine gems were cut as cushions, and antique cushions remain common among older Ceylon sapphires. The outline follows square or blocky rough closely, so a lapidary can save weight while keeping a balanced face. Workshops in Sri Lanka still use it widely, particularly for larger crystals.",
          "Today a cushion reads as both classic and current. It sits well in halo rings and vintage inspired mountings, and its soft corners make it less prone to chipping than a princess or other square cut with sharp points.",
        ],
      },
      {
        h: "How the cut handles color",
        p: [
          "Broad pavilion facets tend to pool color, which suits paler material and stones with uneven color. A cutter can orient a stripe of stronger color so it reflects across the whole face. The result often looks richer than the same rough would as an oval.",
          "The same depth that holds color can make very dark material look inky. With strong royal blues or deep teals, look at the video for life in the center, not only saturation at the edges.",
        ],
      },
      {
        h: "Square or elongated, and checking proportions",
        p: [
          "Divide length by width. A square cushion sits close to 1.00 to 1.10, while elongated versions run to about 1.30 and behave more like an oval face up. Pick one family for a design and keep pairs within a few hundredths.",
          "Cushions are often cut deep. Compare face-up measurements with weight: a 2 ct stone of normal depth is roughly 7 mm square, so one of the same weight that measures 6.4 mm carries a lot of weight below the girdle. That is not a defect, but the setting must allow for it.",
        ],
      },
      {
        h: "Native cushions and recutting",
        p: [
          "Many Sri Lankan cushions are native cut, finished by hand to maximize weight. They can have a slightly irregular outline, a higher crown or a culet that is not centered. Some buyers like the character; others send the best of them for a recut, accepting a loss of weight in exchange for symmetry and brightness.",
          "If you plan to recut, choose stones with clean color and enough depth to lose a little. Ask the team for extra photos if a listing does not show the side profile.",
        ],
      },
      {
        h: "Treatment and paperwork",
        p: [
          "Each listing states its treatment as heated, unheated or another process. When a laboratory report is attached, the listing marks it lab documented and shows the report. Treatment can only be confirmed by laboratory testing.",
          "For center stones above two carats, or any gem sold as unheated, a report from a recognized laboratory adds confidence for your customer and protects your margin.",
        ],
      },
      {
        h: "Antique style and modern facet patterns",
        p: [
          "Not every cushion is faceted the same way. Antique style stones have fewer, larger facets and a high crown, which gives broad flashes of color and a soft, glowing look. Modern versions add more pavilion facets for a busier, brighter sparkle, closer to a brilliant. Native Sri Lankan cutting often falls between the two.",
          "Neither is better; they suit different designs. Large facets flatter rich, even color, while a busier pattern hides small inclusions and lifts paler material. Look closely at the face-up photo, and keep one style across a matched set so the stones read alike.",
        ],
      },
      {
        h: "Value compared with other shapes",
        p: [
          "Because the outline follows square rough, a cushion often keeps more weight than a round cut from the same crystal, and that usually shows in the price per carat. Some of that saving is offset by depth: a deep stone faces up smaller than its weight suggests.",
          "The best value is a stone of moderate depth with good color, since you pay for face-up size and color rather than hidden weight. Comparing measurements across the cushions listed here is the quickest way to find those stones.",
        ],
      },
    ],
    faqs: [
      { q: "How many cushion cut sapphires are in stock?", a: "{count} loose cushions are listed right now, from {min} to {max} ct, all from reviewed Sri Lankan suppliers." },
      { q: "Is a cushion smaller face up than an oval of the same weight?", a: "Usually a little, because cushions are often cut deeper. Compare listed measurements rather than carat weight when you need a set face-up size." },
      { q: "Do cushion sapphires chip easily?", a: "Less than shapes with sharp corners. Rounded corners spread stress, and sapphire is 9 on the Mohs scale. Prongs or a bezel at the corners still help in rings worn every day." },
      { q: "What is the difference between a cushion and a radiant cut?", a: "Both are square or rectangular, but a radiant has clipped straight corners and a brilliant pavilion, while a cushion has curved corners and often larger facets. Cushions tend to show deeper color; radiants show more scattered sparkle." },
    ],
    related: [["/radiant-cut-sapphire", "Radiant cut sapphires"], ["/oval-sapphire", "Oval sapphires"], ["/emerald-cut-sapphire", "Emerald cut sapphires"], ["/2-carat-sapphire", "2 carat sapphires"], [REPORT, "Reading a gemstone certificate"]],
  },
  {
    kind: "shape",
    key: "pear",
    slug: "pear-shaped-sapphire",
    name: "Pear shaped sapphire",
    plural: "pear shaped sapphires",
    navName: "Pear",
    shapes: ["pear"],
    h1: "Pear shaped sapphires",
    metaTitle: "Pear Shaped Sapphire: Loose Teardrop Stones",
    description: "Loose pear shaped sapphires from reviewed Sri Lankan suppliers, with measurements, color and treatment per stone. Trade prices for approved retailers.",
    lede: "A pear shaped sapphire is a teardrop cut: rounded at one end and tapering to a point at the other. The stones listed here come from reviewed suppliers in Sri Lanka, each with its weight, length and width, color and stated treatment.",
    facts: [
      ["Outline", "Teardrop, one rounded end and one point"],
      ["Typical ratio", "Length to width of about 1.40 to 1.70"],
      ["Facet style", "Brilliant, sometimes with a mixed pavilion"],
      ["Watch for", "Bow tie, uneven shoulders, a thin or chipped point"],
      ["Protect", "The point, with a V prong or a bezel"],
      ["Common uses", "Pendants, drop earrings, solitaire and halo rings"],
    ],
    sections: [
      {
        h: "Why the teardrop works in sapphire",
        p: [
          "Pear shapes often come from rough that is wider at one end, a common habit in tapering corundum crystals. Following that outline lets the cutter keep weight that a round or oval would lose. The point also gives the eye a direction, which is why pears are a favorite for pendants and drops.",
          "Fewer pears are cut than ovals or cushions, so they appear in smaller numbers in any catalog. Matching a pair for earrings takes patience; reserve candidates together and compare them on the same day.",
        ],
      },
      {
        h: "Ratio, shoulders and symmetry",
        p: [
          "A ratio near 1.50 gives the familiar teardrop. Lower ratios look stubby and higher ones look narrow and elegant. Beyond the ratio, look at the shoulders, the curves either side of the point. They should be even and full; flat or uneven shoulders make a stone look lopsided once set.",
          "Draw an imaginary line from the point through the center of the rounded end. A well cut pear is a mirror image on each side of that line. Check the top view photo carefully, since small asymmetry is easy to miss in a list view.",
        ],
      },
      {
        h: "Bow tie and the dark point",
        p: [
          "Like ovals and marquises, pears can show a bow tie across the widest part. Strongly colored stones can also go dark toward the tip, where the pavilion is steep. A video that shows the gem moving is the best way to judge whether either effect is mild or distracting.",
          "Lighter blues, yellows and pinks usually handle the shape better than very dark material. If a dark teardrop is what a design needs, look for one with a shallower pavilion near the point.",
        ],
      },
      {
        h: "Setting and protecting the point",
        p: [
          "The tip is the most vulnerable part of the stone. A V shaped prong or a bezel around it protects the point during setting and wear. Ask your setter to check that it is not thin or already nicked before setting; the listing photos often show it clearly.",
          "For pendants and drop earrings the point usually faces down. In rings it traditionally points toward the fingertip, though designers turn it either way.",
        ],
      },
      {
        h: "Color, treatment and reports",
        p: [
          "Pear shaped stones are listed in the colors suppliers have in stock, and each one states its treatment. A treatment value marked lab documented means a laboratory report is attached to the listing.",
          "For unheated stones, or blues of strong color above two carats, ask for a report from a recognized laboratory before the gem goes into a finished piece.",
        ],
      },
      {
        h: "Sizes and how big a pear looks",
        p: [
          "Length makes a teardrop look generous for its weight. A well proportioned 1 ct stone measures roughly 8 by 5.5 mm, and a 2 ct stone roughly 10 by 6.5 mm, though depth and ratio move both numbers. That extra length is why the shape is popular when a design needs presence without a heavier stone.",
          "Check that the listed length and width match the weight. A pear that is short for its carats carries weight in a deep belly, which can also darken the point.",
        ],
      },
      {
        h: "Matching pears for earrings",
        p: [
          "Earring pairs need more than equal weight. The two stones should share a ratio, a similar shoulder curve and the same tone, and ideally they are mirror images, so the facets reflect in balance when the stones hang side by side.",
          "Suppliers sometimes cut pairs from the same crystal, which makes matching far easier. When two listings come from one supplier with similar measurements and color, reserve both and compare them on video together before you commit.",
        ],
      },
    ],
    faqs: [
      { q: "How many pear shaped sapphires are listed?", a: "{count} loose teardrop stones are in the catalog now, between {min} and {max} ct. New stones appear as suppliers list them." },
      { q: "Which way should a pear sapphire point in a ring?", a: "Traditionally toward the fingertip, which visually lengthens the finger. Many modern designs turn it the other way or set it east to west. Either way, protect the point with a V prong or a bezel." },
      { q: "Are pear cut sapphires good for earrings?", a: "They are among the most popular drop earring shapes. The hard part is matching two stones in size, ratio and color, so reserve several candidates and compare them together." },
      { q: "Why does the tip of a pear sapphire look dark?", a: "Steep pavilion facets near the point can let light escape, so strongly colored stones may look darker there. A lighter color or a shallower pavilion at the tip reduces the effect." },
      { q: "How big is a 1 carat pear shaped sapphire?", a: "Roughly 8 by 5.5 mm face up for a stone of normal depth. Its length makes it look larger than a round of the same weight." },
    ],
    related: [["/marquise-sapphire", "Marquise sapphires"], ["/heart-shaped-sapphire", "Heart shaped sapphires"], ["/oval-sapphire", "Oval sapphires"], ["/pink-sapphire", "Pink sapphires"], [HEAT, "Heat treatment in sapphire"]],
  },
  {
    kind: "shape",
    key: "emerald",
    slug: "emerald-cut-sapphire",
    name: "Emerald cut sapphire",
    plural: "emerald cut sapphires",
    navName: "Emerald cut",
    shapes: ["emerald", "octagon"],
    h1: "Emerald cut sapphires",
    metaTitle: "Emerald Cut Sapphire: Loose Step Cut Stones",
    description: "Loose emerald cut and octagon sapphires from reviewed Sri Lankan suppliers, with measurements, color and treatment per stone. Trade prices for approved retailers.",
    lede: "An emerald cut sapphire is a step cut rectangle or square with clipped corners, faceted in long parallel rows instead of a brilliant pattern. This page lists stones that suppliers describe as emerald cut or octagon, the trade name for the same cut-corner outline, all from reviewed suppliers in Sri Lanka.",
    facts: [
      ["Outline", "Rectangle or square with beveled corners"],
      ["Facet style", "Step cut: rows of long facets parallel to the girdle"],
      ["Also listed as", "Octagon, octagonal step cut"],
      ["Look", "Broad flashes of color rather than scattered sparkle"],
      ["Watch for", "Visible inclusions and color zoning, a dark or open center"],
      ["Common settings", "Solitaire and three stone rings, east-west settings, pendants"],
    ],
    sections: [
      {
        h: "What a step cut shows",
        p: [
          "Stepped facets work like a set of mirrors arranged in rows. Instead of the many small flashes of a brilliant, they show wide planes of color and a hall of mirrors effect as the stone moves. In sapphire that look is calm and architectural, and it lets a saturated blue or yellow read as one even color.",
          "The same openness that shows color also shows what is inside. Inclusions, silk and color zoning are easier to see through a large table, so this cut is usually reserved for cleaner rough. Expect fewer of these stones in any parcel than ovals or cushions.",
        ],
      },
      {
        h: "Emerald cut and octagon: the same family",
        p: [
          "Suppliers in Sri Lanka often write octagon for a rectangle or square with its four corners cut off, faceted in steps. In the wider trade that outline is sold as an emerald cut, named after the gem it was developed for. This page includes both labels so buyers see every stone of the family in one place.",
          "Check the listing photos to tell the variations apart. Some octagons have a brilliant style pavilion under a stepped crown, which adds sparkle and moves them closer to a radiant. For the classic look, check for straight, parallel facet rows through the whole stone.",
        ],
      },
      {
        h: "Ratio and proportions",
        p: [
          "A classic rectangular stone sits around 1.30 to 1.50 length to width, while square versions, sometimes called Asscher style, sit near 1.00. Long, slim stones suit east-west settings and bands; squarer stones suit solitaires.",
          "These stones can look glassy if they are too shallow, with a window that shows the finger through the center. Cut too deep, the gem looks dark and smaller than its weight. Compare the listed face-up size with the weight to judge where a stone sits.",
        ],
      },
      {
        h: "Choosing color for a step cut",
        p: [
          "Medium tones with strong saturation suit the cut best. Pale stones can look washed out because stepped facets return less scattered light, and very dark stones can close up in the center. Yellow and lighter blue sapphires are often cut this way for that reason.",
          "Color zoning, common in Sri Lankan material, is easier to see through long, open facets. Look at the face-up photo for bands of lighter and darker color running across the stone.",
        ],
      },
      {
        h: "Treatment and documentation",
        p: [
          "Each listing states its treatment and marks it lab documented only when a laboratory report is attached. Clean, well colored stones of this cut are often the ones that justify a report, especially when they are sold as unheated.",
          "If a report is not attached, the treatment shown is the supplier's statement. Ask the team if you need a stone tested before you commit.",
        ],
      },
      {
        h: "Weight, size and the corners",
        p: [
          "The cut corners and straight sides hold more material than a curved outline, so an emerald cut often weighs more than an oval with the same length and width. A 7 by 5 mm stone of this kind commonly weighs a little over a carat, where a 7 by 5 mm oval sits close to one. Read listings by measurement when a mounting is fixed.",
          "The clipped corners are there for a reason. They remove the sharp points of a plain rectangle, which would chip easily, and give the setter a flat edge to hold with a prong or a bezel.",
        ],
      },
      {
        h: "Settings that suit the outline",
        p: [
          "Four corner prongs or a full bezel follow the outline cleanly. Three stone rings pair a rectangular center with tapered baguettes or smaller step cuts on either side, keeping the architectural look. East-west settings, with the long axis across the finger, suit slimmer stones and modern designs.",
          "Because the open table shows the inside of the stone, avoid settings that put a prong or a gallery directly under it, where it can show through as a dark spot.",
        ],
      },
    ],
    faqs: [
      { q: "How many emerald cut sapphires are listed?", a: "{count} loose emerald cut and octagon stones are listed now, from {min} to {max} ct." },
      { q: "Is an octagon sapphire the same as an emerald cut?", a: "In most listings, yes. Octagon is a common supplier name for a step cut rectangle or square with cut corners, which the trade calls an emerald cut. Some octagons use a brilliant pavilion, so check the photos." },
      { q: "Do emerald cut sapphires show more inclusions?", a: "They can. The large table and long facets make inclusions and color zoning easier to see than in a brilliant cut, so the cut is usually given to cleaner material." },
      { q: "Is an emerald cut sapphire less sparkly?", a: "It shows a different kind of light: broad flashes and a hall of mirrors effect instead of many small sparkles. Many buyers choose it for that calm, even color." },
      { q: "What is an Asscher cut sapphire?", a: "A square version of the emerald cut, with deeper corners and a high crown that give a concentric, windmill like pattern. Suppliers usually list such stones as emerald or octagon, so they appear on this page." },
    ],
    related: [["/radiant-cut-sapphire", "Radiant cut sapphires"], ["/cushion-cut-sapphire", "Cushion cut sapphires"], ["/princess-cut-sapphire", "Princess cut sapphires"], ["/yellow-sapphire", "Yellow sapphires"], [REPORT, "Reading a gemstone certificate"]],
  },
  {
    kind: "shape",
    key: "marquise",
    slug: "marquise-sapphire",
    name: "Marquise sapphire",
    plural: "marquise sapphires",
    navName: "Marquise",
    shapes: ["marquise"],
    h1: "Marquise sapphires",
    metaTitle: "Marquise Sapphire: Loose Navette Cut Stones",
    description: "Loose marquise sapphires from reviewed Sri Lankan suppliers, with length, width, color and treatment for each stone. Trade prices for approved retailers.",
    lede: "A marquise sapphire is a long, boat shaped brilliant with a point at each end, also called a navette. The stones listed here come from reviewed suppliers in Sri Lanka and show their weight, length, width, color and stated treatment.",
    facts: [
      ["Outline", "Elongated with two points, also called navette"],
      ["Typical ratio", "Length to width of about 1.75 to 2.25"],
      ["Face-up size", "Looks large for its weight because of its length"],
      ["Watch for", "Bow tie, uneven wings, chipped or thin points"],
      ["Protect", "Both points, with V prongs or a bezel"],
      ["Common uses", "Rings, east-west settings, clusters, earrings"],
    ],
    sections: [
      {
        h: "Why a marquise looks bigger",
        p: [
          "A marquise spreads its weight along a long axis, so it covers more of the finger than an oval or round of the same carat weight. For sapphire, which already faces up smaller than diamond per carat, that is a useful way to give a design presence without moving up to a heavier, costlier stone.",
          "The shape follows long, narrow rough, so it can also save weight at the cutting stage. Even so, navettes are cut in smaller numbers than ovals, and fewer appear in any catalog.",
        ],
      },
      {
        h: "Ratio and the wings",
        p: [
          "Most buyers prefer a ratio near 2.00. Shorter stones look plump, longer ones look needle thin. The curves on each side, called wings, should be even and gently rounded. Flat wings make the outline look boxy; uneven wings make it look bent once set.",
          "Fold the outline in half lengthwise and crosswise in your mind. A good stone matches itself both ways, and its points line up on the same axis.",
        ],
      },
      {
        h: "Bow tie and color",
        p: [
          "This cut almost always shows some bow tie across its width. In sapphire, how strong it looks depends on color depth and pavilion angles. Light and medium tones keep the effect mild; very dark blues can show a heavy band. Use the video to judge it in motion.",
          "Color also concentrates toward the points, where the pavilion is steep, which can make the ends look darker than the center.",
        ],
      },
      {
        h: "Setting the points",
        p: [
          "Two points mean two places to chip. V prongs or a bezel at each end protect them. Before setting, have the jeweler check both tips under magnification; the listing photos usually show if one has been knocked.",
          "Marquises suit solitaires set north to south, east-west settings and clusters with other shapes. Small ones work well as side stones to a round or oval center.",
        ],
      },
      {
        h: "Treatment and reports",
        p: [
          "Each listing gives the treatment as heated, unheated or another stated process, marked lab documented only when a laboratory report is attached. Without a report, the value is the supplier's statement.",
          "Ask the team if you need more photos of the points or the side profile before you reserve.",
        ],
      },
      {
        h: "Sizes in millimeters",
        p: [
          "A well proportioned 1 ct marquise measures roughly 10 by 5 mm, and a stone close to 2 ct roughly 12 by 6 mm. Compare that with a 1 ct round at about 6 mm across and the appeal is clear: the long outline covers far more of the finger for the weight.",
          "Depth and ratio change these figures. A plump stone with a ratio near 1.7 will be shorter and wider; a slim one near 2.2 longer and narrower. Read both measurements on the listing, not only the weight.",
        ],
      },
      {
        h: "A shape with a courtly past",
        p: [
          "Trade lore ties the name to the eighteenth century French court, and the outline has moved in and out of fashion ever since. It was a favorite of vintage cluster rings and returns whenever designers want a long, elegant line.",
          "In sapphire the shape has a particular use: it lets a blue or yellow stone read as larger and more slender than its weight suggests, which suits contemporary rings set north to south or across the finger.",
        ],
      },
      {
        h: "Small marquises in designs",
        p: [
          "Small navette stones are workhorses in jewelry design. Set in pairs beside a round or oval center, they draw the eye outward; arranged in a ring of six or eight, they form a flower; lined up end to end, they make a leaf or a sweeping band.",
          "For this kind of work, matching color matters more than size, and stones from one supplier's parcel usually match best. Reserve them together and compare them in a single video if you can.",
        ],
      },
    ],
    faqs: [
      { q: "How many marquise sapphires are listed?", a: "{count} loose navette cut stones are listed at the moment, from {min} to {max} ct." },
      { q: "Is a marquise sapphire the same as a navette?", a: "Yes. Navette, French for little boat, is another name for the marquise outline: a long brilliant with a point at each end." },
      { q: "Does a marquise look bigger than an oval?", a: "For the same weight, usually yes. Its length gives it more face-up coverage, which is useful in a dense gem like sapphire." },
      { q: "How do you protect the points of a marquise?", a: "Set each point under a V prong or inside a bezel, and check the tips under magnification before setting. Thin points are the most common source of chips." },
      { q: "What ratio is best for a marquise sapphire?", a: "Most buyers like a ratio around 1.85 to 2.10. Below that the stone looks plump; above it the stone looks very slender and the points become more fragile." },
    ],
    related: [["/pear-shaped-sapphire", "Pear shaped sapphires"], ["/oval-sapphire", "Oval sapphires"], ["/round-sapphire", "Round sapphires"], ["/blue-sapphire", "Blue sapphires"], [HEAT, "Heat treatment in sapphire"]],
  },
  {
    kind: "shape",
    key: "radiant",
    slug: "radiant-cut-sapphire",
    name: "Radiant cut sapphire",
    plural: "radiant cut sapphires",
    navName: "Radiant",
    shapes: ["radiant"],
    h1: "Radiant cut sapphires",
    metaTitle: "Radiant Cut Sapphire: Loose Stones for Retailers",
    description: "Loose radiant cut sapphires from reviewed Sri Lankan suppliers, with measurements, color and treatment on every stone. Trade prices for approved retailers.",
    lede: "A radiant cut sapphire combines the clipped corners of an emerald cut with a brilliant style pavilion, giving a rectangular or square stone with lively sparkle. Stones listed here come from reviewed suppliers in Sri Lanka, with weight, measurements, color and stated treatment.",
    facts: [
      ["Outline", "Rectangle or square with clipped corners"],
      ["Facet style", "Mixed: step style crown edges with a brilliant pavilion"],
      ["Typical ratio", "1.00 to 1.10 square, 1.20 to 1.40 rectangular"],
      ["Look", "Bright, scattered sparkle with saturated color"],
      ["Watch for", "Excess depth, uneven corners, a dark center in deep blues"],
      ["Common settings", "Solitaire and three stone rings, halos, pendants"],
    ],
    sections: [
      {
        h: "Between a step cut and a brilliant",
        p: [
          "The radiant outline looks like an emerald cut, but the facets underneath are cut in a brilliant pattern. That mix hides small inclusions and color zoning better than a step cut while keeping the clean, cornered outline many designs need. In sapphire it gives a bright, lively face with strong color.",
          "Because its trimmed corners remove the sharp points of a square, a radiant is also more durable than a princess cut, which makes it a sensible choice for rings worn every day.",
        ],
      },
      {
        h: "Radiant, octagon and cushion compared",
        p: [
          "Suppliers sometimes list radiant style stones as octagons, especially native cuts with a stepped crown and a brilliant pavilion. Others call them modified cushions when the corners are slightly rounded. The photos are the best guide: straight, trimmed corners and a crisscross pattern of facets under the table point to a radiant.",
          "If you need several stones with one look, describe the outline and facet style you want when you contact the team, and they will check with suppliers.",
        ],
      },
      {
        h: "Proportions and face-up size",
        p: [
          "Radiants are often cut deep to keep weight, which can make them face up smaller than an oval or a step cut of the same weight. Compare the listed length and width with the carat weight before you reserve.",
          "Square stones suit solitaires and halos. Rectangular ones near 1.30 sit well between baguettes or tapered side stones, and they make a clean east-west center as well.",
        ],
      },
      {
        h: "Color behavior",
        p: [
          "The brilliant pavilion scatters light, so this cut makes paler colors look livelier and helps yellow, pink and lighter blue sapphires look saturated. In very dark material the same depth can close up the center.",
          "Use the listing video to see the stone move. Even sparkle across the face, without a dark cross or a dead corner, is what to look for.",
        ],
      },
      {
        h: "Treatment and paperwork",
        p: [
          "Each listing states the treatment and marks it lab documented when a laboratory report is attached. Otherwise the value is as stated by the supplier.",
          "A report from a recognized laboratory is worth having for unheated stones and for larger blues, where treatment has the greatest effect on value.",
        ],
      },
      {
        h: "When a radiant is the right choice",
        p: [
          "Pick this cut when a design needs a cornered outline but the stone itself is not clean enough for a step cut. The busy pavilion breaks up small inclusions and uneven color, so material that would look flawed under long, open facets can look bright and even here.",
          "It also suits buyers who want sparkle in a rectangle. Where a step cut gives calm flashes, a radiant gives lively scintillation closer to an oval or round, which many customers prefer under store lighting.",
        ],
      },
      {
        h: "Size guide",
        p: [
          "A 1 ct radiant of normal depth measures roughly 6 by 5 mm, a little smaller face up than an oval of the same weight. Squares come in around 5.5 mm at a carat. Deeper native stones can be smaller still.",
          "If a mounting is already made, match the stone to the mounting's opening by measurement, allowing for the corners: a radiant needs prongs at the corners or a bezel that follows the cut edges.",
        ],
      },
      {
        h: "Matching radiants for three stone rings",
        p: [
          "A rectangular radiant center flanked by two smaller radiants or trapezoids is a classic three stone layout. The side stones should share a facet style with each other and sit a shade lighter or equal in tone to the center, so the eye goes to the middle.",
          "Because few radiants are listed at any time, consider a radiant center with step cut sides, which are easier to source and still follow the straight lines of the design.",
        ],
      },
    ],
    faqs: [
      { q: "How many radiant cut sapphires are listed?", a: "{count} loose radiant cut stones are listed now, from {min} to {max} ct. Stones described as octagon with a brilliant pavilion may appear under emerald cut instead." },
      { q: "What is the difference between a radiant and an emerald cut sapphire?", a: "Both have clipped corners, but an emerald cut is faceted in steps and shows broad flashes of color, while a radiant has a brilliant pavilion that gives more sparkle and hides inclusions better." },
      { q: "Is a radiant cut more durable than a princess cut?", a: "Yes. Its clipped corners remove the sharp points that make princess cuts vulnerable to chipping." },
      { q: "Does a radiant cut sapphire look smaller than an oval?", a: "Often slightly, because radiants are usually cut deeper to keep weight. Compare the listed length and width rather than the carat weight." },
      { q: "Are radiant cut sapphires common?", a: "Less common than ovals or cushions. Many radiant style stones from Sri Lanka are listed as octagons, so check the emerald cut page as well when you search for this look." },
    ],
    related: [["/emerald-cut-sapphire", "Emerald cut sapphires"], ["/cushion-cut-sapphire", "Cushion cut sapphires"], ["/princess-cut-sapphire", "Princess cut sapphires"], ["/yellow-sapphire", "Yellow sapphires"], [REPORT, "Reading a gemstone certificate"]],
  },
  {
    kind: "shape",
    key: "princess",
    slug: "princess-cut-sapphire",
    name: "Princess cut sapphire",
    plural: "princess cut sapphires",
    navName: "Princess",
    shapes: ["princess"],
    h1: "Princess cut sapphires",
    metaTitle: "Princess Cut Sapphire: Loose Square Stones",
    description: "Loose princess cut sapphires from reviewed Sri Lankan suppliers, with measurements, color and treatment on every stone. Trade prices for approved retailers.",
    lede: "A princess cut sapphire is a square brilliant with sharp, pointed corners and a pavilion faceted like an inverted pyramid. The stones listed here come from reviewed suppliers in Sri Lanka, with weight, measurements, color and stated treatment.",
    facts: [
      ["Outline", "Square with four pointed corners"],
      ["Typical ratio", "1.00 to 1.05 for a true square"],
      ["Facet style", "Brilliant, with chevron facets on the pavilion"],
      ["Strengths", "Crisp modern outline, good sparkle, sets neatly in rows"],
      ["Watch for", "Chipped corners, uneven sides, extra depth"],
      ["Protect", "All four corners, with V prongs or a bezel"],
    ],
    sections: [
      {
        h: "A modern square for colored stones",
        p: [
          "The princess cut was developed for diamonds in the late twentieth century and has since been adapted to sapphire. It suits calibrated work, where square stones sit edge to edge in channel settings, bands and invisible settings, as much as single center stones.",
          "Large stones in this cut are uncommon. The shape needs square rough and costs weight at the corners, so most are cut in small calibrated sizes. Single stones over a carat are worth noting when they appear.",
        ],
      },
      {
        h: "Corners and durability",
        p: [
          "Sapphire is hard, 9 on the Mohs scale, but sharp corners are still the weakest point of any gem. A knock on a corner can chip it. Always set this cut with the corners covered by V prongs or a bezel, and check them under magnification before setting.",
          "If a design will see heavy wear, a radiant or cushion offers a similar square look with clipped or rounded corners that are less exposed.",
        ],
      },
      {
        h: "Proportions and face-up appearance",
        p: [
          "A true princess is square within a few hundredths of a millimeter. Compare listed length and width. Depth matters too: deep stones carry weight below the girdle and face up small, while shallow ones can show a window.",
          "Under the table, a good stone shows an even X or cross pattern of reflections. Uneven patterns point to off center facets.",
        ],
      },
      {
        h: "Color and treatment",
        p: [
          "Square brilliants show color crisply and work well for blue, pink and yellow sapphires in calibrated runs. Matching tone across several stones matters more than the exact shade of any single one.",
          "Every listing states its treatment and marks it lab documented when a laboratory report is attached. Without a report, the value is the supplier's statement.",
        ],
      },
      {
        h: "Calibrated squares for channel and invisible settings",
        p: [
          "Much of the demand for square sapphires comes from production work: eternity bands, channel set rows and invisible set panels, where stones sit side by side with no metal between them. These designs need stones cut to exact sizes, often in steps of a quarter millimeter, with matching depth so the table line stays flat.",
          "Color matching across a run matters as much as size. A single stone that is a shade lighter breaks the line. When sourcing a run, ask for stones from one parcel and compare them together under the same light before setting.",
        ],
      },
      {
        h: "Princess, radiant or cushion: choosing a square",
        p: [
          "All three give a square face, but they behave differently. A princess has the sharpest, most modern outline and the brightest sparkle of the three, at the cost of exposed corners. A radiant trims those corners, keeps much of the sparkle and wears better. A cushion rounds them off, often shows the richest color and suits vintage designs.",
          "For a ring worn every day, a radiant or cushion is the safer pick. For pendants, earrings and channel work, where the corners are protected or rarely knocked, a princess gives the crispest look.",
        ],
      },
      {
        h: "Size guide",
        p: [
          "A 1 ct stone of normal depth measures roughly 5.5 mm square. That is smaller than a 1 ct round of about 6 mm, because the square carries more of its weight in the corners and the pavilion. A 2 ct stone sits close to 7 mm square.",
          "Deep stones weigh more for their size, so read the listed measurements before you choose a mounting.",
        ],
      },
    ],
    faqs: [
      { q: "How many princess cut sapphires are listed?", a: "{count} loose princess cut stones are listed now, from {min} to {max} ct." },
      { q: "Are princess cut sapphires rare?", a: "They are less common than ovals, cushions or rounds, especially above one carat, because the shape needs square rough and loses weight at the corners." },
      { q: "How should a princess cut stone be set?", a: "With all four corners protected by V prongs or a bezel. The pointed corners are the most likely place to chip." },
      { q: "What size is a 1 carat princess cut sapphire?", a: "Roughly 5.5 mm square for a stone of normal depth. Deeper stones of the same weight measure less across." },
      { q: "Is a princess cut a good engagement ring center?", a: "It can be, provided the corners are protected by V prongs or a bezel. For a ring worn every day, many buyers choose a radiant or cushion instead, which give a similar square look with less exposed corners." },
      { q: "What is the difference between a princess and a radiant cut?", a: "Both are square brilliants, but a princess has sharp pointed corners while a radiant has its corners trimmed. The radiant is more durable; the princess has the crisper outline." },
    ],
    related: [["/radiant-cut-sapphire", "Radiant cut sapphires"], ["/cushion-cut-sapphire", "Cushion cut sapphires"], ["/emerald-cut-sapphire", "Emerald cut sapphires"], ["/blue-sapphire", "Blue sapphires"], [HEAT, "Heat treatment in sapphire"]],
  },
  {
    kind: "shape",
    key: "heart",
    slug: "heart-shaped-sapphire",
    name: "Heart shaped sapphire",
    plural: "heart shaped sapphires",
    navName: "Heart",
    shapes: ["heart"],
    h1: "Heart shaped sapphires",
    metaTitle: "Heart Shaped Sapphire: Loose Stones for Jewelers",
    description: "Loose heart shaped sapphires from reviewed Sri Lankan suppliers, with measurements, color and treatment on every stone. Trade prices for approved retailers.",
    lede: "A heart shaped sapphire is a brilliant cut with two rounded lobes, a cleft between them and a point at the base. The stones on this page come from reviewed suppliers in Sri Lanka, each listed with weight, measurements, color and stated treatment.",
    facts: [
      ["Outline", "Two lobes, a central cleft and a point"],
      ["Typical ratio", "Length to width of about 0.90 to 1.10"],
      ["Facet style", "Brilliant"],
      ["Size advice", "Small hearts can look round once set; larger stones show the outline clearly"],
      ["Watch for", "Uneven lobes, a shallow cleft, a thin point"],
      ["Common uses", "Pendants, rings, earrings, gifts"],
    ],
    sections: [
      {
        h: "A shape that depends on symmetry",
        p: [
          "A heart is a pear with a cleft, and like a pear it needs balance. The two lobes should match in size and curve, the cleft should be clear, and the point should sit on the center line. Small differences that would pass in an oval are obvious here.",
          "Cutting one also costs weight and skill, so these stones are cut in small numbers. Expect only a few in any catalog at one time.",
        ],
      },
      {
        h: "Size and how the outline reads",
        p: [
          "In very small sizes the cleft and point blur into a rounded outline once prongs cover the edges. Larger stones show the shape clearly, which is why hearts are often chosen at a carat or more for pendants and rings.",
          "A ratio near 1.00 looks classic. Longer hearts look slimmer, wider ones look broad and soft.",
        ],
      },
      {
        h: "Color and light",
        p: [
          "The brilliant pavilion can show a faint bow tie, and color tends to gather toward the point. Medium tones of pink, blue and padparadscha show the shape best, while very dark stones can lose the outline.",
          "Check the listing video for an even face. A stone that looks dark on one lobe is not cut evenly.",
        ],
      },
      {
        h: "Setting and care",
        p: [
          "Protect the point with a V prong and hold each lobe with a prong or a bezel. Pendants usually hang point down.",
          "As with every listing, the treatment is shown on the stone and marked lab documented when a laboratory report is attached.",
        ],
      },
      {
        h: "Size guide",
        p: [
          "A heart of about 1 ct measures roughly 6 to 6.5 mm wide and long, and a 2 ct stone about 7.5 mm. Because the outline spreads weight across two lobes, a heart looks broad for its weight, closer to a cushion than a pear.",
          "The cleft takes some depth out of the top of the stone, so hearts are often cut a little deeper in the belly to keep weight. Compare the listed measurements with the carat figure before reserving.",
        ],
      },
      {
        h: "Designing with hearts",
        p: [
          "Pendants are the natural home for this shape, usually hung point down from a bail at the cleft. Hearts also appear as ring centers, in halos that trace the outline, and in two stone rings beside a round or pear. As small accents they work in clusters and charm bracelets.",
          "A thin bezel follows the outline closely and protects both the point and the lobes, which makes it a good choice for pieces that will be worn often.",
        ],
      },
      {
        h: "Matching hearts for earrings",
        p: [
          "Stud earrings need two stones of similar size, ratio, cleft depth and color. Hearts are cut in small numbers, so pairs are hard to assemble from separate parcels. When one supplier lists two similar stones, reserve both and compare them together before deciding.",
          "Small differences in the depth of the cleft are more visible than small differences in weight, so judge pairs on the face-up photos first.",
        ],
      },
      {
        h: "Proportions to check on a listing",
        p: [
          "Look at four things in the top view photo: the two lobes should be equal in width and height, the cleft should be crisp and centered, the point should be sharp but not thin, and the sides between lobe and point should curve evenly without flat spots.",
          "Then compare length and width. A ratio between about 0.95 and 1.05 gives a balanced heart; outside that range the stone starts to look either stretched or squat once set.",
        ],
      },
    ],
    faqs: [
      { q: "How many heart shaped sapphires are listed?", a: "{count} loose heart shaped stones are listed now, from {min} to {max} ct." },
      { q: "What makes a well cut heart?", a: "Even lobes, a clear cleft, a point on the center line and a ratio near 1.00. Color should be even across the face without a dark lobe." },
      { q: "How big is a 1 carat heart shaped sapphire?", a: "Roughly 6 to 6.5 mm wide and long for a stone of normal depth. It faces up broader than a 1 ct pear because the weight is spread across two lobes." },
      { q: "Which colors suit a heart shaped stone?", a: "Medium tones of pink, blue, purple and padparadscha show the outline best. Very dark material can hide the cleft, and very pale stones can look washed out in the lobes." },
      { q: "Should a heart point up or down in a pendant?", a: "Usually down, with the bail at the cleft. Some designers hang it sideways or point up for a modern look, but point down is the familiar orientation." },
      { q: "Are heart shaped sapphires rare?", a: "They are cut in small numbers because the shape costs weight and needs precise cutting, so only a few are usually available at a time." },
    ],
    related: [["/pear-shaped-sapphire", "Pear shaped sapphires"], ["/pink-sapphire", "Pink sapphires"], ["/padparadscha-sapphire", "Padparadscha sapphires"], ["/oval-sapphire", "Oval sapphires"], [HEAT, "Heat treatment in sapphire"]],
  },
];

export const CARAT_PAGES: FacetPageDef[] = [
  {
    kind: "carat",
    key: "1",
    slug: "1-carat-sapphire",
    name: "1 carat sapphire",
    plural: "1 carat sapphires",
    navName: "1 ct",
    carat: "1",
    h1: "1 carat sapphires",
    metaTitle: "1 Carat Sapphire: Loose Stones from 1 to 1.99 ct",
    description: "Loose 1 carat sapphires from 1.00 to 1.99 ct, sourced from reviewed Sri Lankan suppliers, with measurements, color and treatment on every stone.",
    lede: "A 1 carat sapphire, on this page any stone from 1.00 to 1.99 ct, is the most traded size for rings, pendants and earrings. Every stone comes from a reviewed supplier in Sri Lanka and lists its exact weight, measurements, color and stated treatment, with trade prices for approved retailers.",
    facts: [
      ["Weight range on this page", "1.00 to 1.99 ct"],
      ["Round size", "About 6 mm across at 1 ct, about 6.8 mm at 1.50 ct"],
      ["Oval size", "About 7 x 5 mm at 1 ct, about 8 x 6 mm at 1.50 ct"],
      ["Compared with diamond", "Faces up smaller, since sapphire is about 13 percent denser"],
      ["Price steps", "Price per carat often rises at 1.00 ct and again around 1.50 ct"],
      ["Common uses", "Engagement and fashion rings, studs, pendants"],
    ],
    sections: [
      {
        h: "Why one carat is the busiest size",
        p: [
          "One carat is the weight most customers ask for by name. It is large enough to be the center of a ring and small enough to stay affordable in most sapphire colors, so it is the size retailers stock most deeply. In Sri Lankan production it is also a weight where good color is reasonably plentiful, especially in blue, yellow and pink.",
          "Because demand clusters at round numbers, price per carat tends to step up at 1.00 ct and again around 1.50 ct. A stone of 0.95 ct can cost noticeably less than one at 1.02 ct with little visible difference, and a 1.45 ct gem can be better value than one at 1.52 ct.",
        ],
      },
      {
        h: "How big a one carat stone looks",
        p: [
          "Corundum is denser than diamond, so the same weight takes up less space. A well cut 1 ct round measures about 6 mm across, against about 6.5 mm for a diamond. A 1 ct oval is roughly 7 by 5 mm. Cut depth changes these numbers, so read the measurements on each listing.",
          "When a customer asks for a one carat look, measurements matter more than weight. A 1.30 ct native cut stone can face up smaller than a 1.10 ct stone cut to better proportions.",
        ],
      },
      {
        h: "Shapes you will find in this range",
        p: [
          "Ovals dominate the range because they keep the most weight from sapphire rough, followed by cushions and rounds. Pears, emerald cuts and other fancy shapes appear in smaller numbers. Use the shape tiles in the filters to narrow the list.",
          "For pairs and earrings, stones around this size are the easiest to match, since suppliers often hold several of similar weight and color from the same rough.",
        ],
      },
      {
        h: "Color, treatment and when to get a report",
        p: [
          "Most sapphires of this size are heated, which is the accepted norm, and each listing states its treatment. Unheated stones exist in every color but are fewer and priced higher. A treatment marked lab documented has a laboratory report attached.",
          "For heated stones a report is not always necessary at this weight, but it is worth having for an unheated claim, for padparadscha, and for any gem that will be sold as a center stone with a written description.",
        ],
      },
      {
        h: "Planning a one carat line",
        p: [
          "Decide the face-up size first, then the color range and treatment, then reserve stones that meet all three. The carat filter and the shape and color links on this page let you see what fits before you sign in to see prices.",
          "Reservations go to the supplier, who confirms the stone is in hand before the order goes ahead, so you can hold candidates and release what you do not use.",
        ],
      },
      {
        h: "One carat stones by color",
        p: [
          "Blue is the deepest category at this weight, from light cornflower to strong royal tones. Yellow follows, often in clean, bright stones that are easy to match. Pink, purple, teal and green appear regularly, and peach and padparadscha are offered at this size more often than at larger weights, where they become scarce.",
          "Because so many colors are available here, one carat is a good size for a line that offers the same design in several hues. Use the color links on this page to see what is listed in each.",
        ],
      },
    ],
    faqs: [
      { q: "How many 1 carat sapphires are listed?", a: "{count} loose stones between 1.00 and 1.99 ct are listed now, from {min} to {max} ct." },
      { q: "What size is a 1 carat sapphire in mm?", a: "About 6 mm across for a round and about 7 by 5 mm for an oval, depending on how deep it is cut. It looks a little smaller than a 1 carat diamond." },
      { q: "Why is a 1.00 ct sapphire priced higher than a 0.95 ct?", a: "Demand clusters at round weights, so dealers price stones at or just over a carat higher per carat. Just under the mark, the visible difference is minimal." },
      { q: "Do 1 carat sapphires need a certificate?", a: "Not always. For a heated stone of this size, a clear supplier disclosure is often enough. For an unheated claim or a padparadscha, a laboratory report is strongly advised." },
      { q: "Are 1.50 carat stones included on this page?", a: "Yes. This page covers every listed stone from 1.00 to 1.99 ct. Stones from 2.00 ct up are on the 2 carat page." },
    ],
    related: [["/2-carat-sapphire", "2 carat sapphires"], ["/oval-sapphire", "Oval sapphires"], ["/round-sapphire", "Round sapphires"], ["/blue-sapphire", "Blue sapphires"], [REPORT, "Reading a gemstone certificate"]],
  },
  {
    kind: "carat",
    key: "2",
    slug: "2-carat-sapphire",
    name: "2 carat sapphire",
    plural: "2 carat sapphires",
    navName: "2 ct",
    carat: "2",
    h1: "2 carat sapphires",
    metaTitle: "2 Carat Sapphire: Loose Stones from 2 to 2.99 ct",
    description: "Loose 2 carat sapphires between 2.00 and 2.99 ct from reviewed Sri Lankan suppliers, with measurements, color and treatment on each stone.",
    lede: "A 2 carat sapphire, on this page any stone from 2.00 to 2.99 ct, is the size where a center stone starts to feel substantial. Each one comes from a reviewed supplier in Sri Lanka and shows its exact weight, measurements, color and stated treatment, with trade prices for approved retailers.",
    facts: [
      ["Weight range on this page", "2.00 to 2.99 ct"],
      ["Round size", "About 7.5 mm across at 2 ct"],
      ["Oval size", "About 8.5 x 6.5 mm at 2 ct"],
      ["Cushion size", "About 7 mm square at 2 ct"],
      ["Price steps", "Price per carat usually steps up at 2.00 ct"],
      ["Common uses", "Engagement ring centers, statement rings, pendants"],
    ],
    sections: [
      {
        h: "Where two carats sits in the market",
        p: [
          "Two carats is a real step up in presence. A 2 ct oval has roughly 60 percent more face-up area than a 1 ct stone, and in strong colors it reads clearly from across a room. It is also the weight where differences in color, clarity and treatment start to move prices sharply, so careful selection pays.",
          "Fine material is scarcer here. Many crystals that yield good one carat gems are not large enough or clean enough to cut a two carat stone, which is why stock in this range is thinner than at one carat in almost every color.",
        ],
      },
      {
        h: "Size in millimeters",
        p: [
          "A 2 ct round measures about 7.5 mm across, an oval of the same weight about 8.5 by 6.5 mm and a cushion about 7 mm square. A diamond of equal weight is noticeably larger, about 8.1 mm for a round. Depth changes everything, so read each listing's measurements.",
          "Native cut stones in this range often carry extra weight below the girdle. A 2.40 ct cushion that measures only 7 mm square faces up like a two carat gem, so price it on face-up size, not weight.",
        ],
      },
      {
        h: "Shapes and colors at two carats",
        p: [
          "Ovals and cushions make up most of the range because they keep weight from larger rough. Rounds this size are less common and cost more per carat. Blues and yellows are the most available colors; pinks, teals and padparadscha appear less often.",
          "Use the shape tiles and color links to see exactly what is listed in this range today.",
        ],
      },
      {
        h: "Treatment and laboratory reports",
        p: [
          "From two carats up, treatment has a large effect on value, and customers increasingly expect paperwork. Each listing states its treatment and marks it lab documented when a laboratory report is attached.",
          "For an unheated stone, a padparadscha or any blue sold as a center stone, a report from a recognized laboratory is strongly advised. If a stone you want has no report, ask the team before you commit.",
        ],
      },
      {
        h: "Matching and reserving",
        p: [
          "Pairs at this weight are hard to assemble. If you need two stones, reserve several candidates together and compare them on video under the same light, then release the rest.",
          "Every reservation goes to the supplier, who confirms the stone is in hand before the order goes ahead.",
        ],
      },
      {
        h: "Checking a two carat stone before you reserve",
        p: [
          "Start with the face-up measurements and compare them with the sizes above, so you know whether the weight is visible or hidden in depth. Then look at color in the photos and video: even across the face, without a window in the center or heavy zoning across the table.",
          "Next, read the inclusion notes and look under the table, where anything dark will be most visible once set. Finally, check the treatment line and whether a report is attached. Stones that pass all four checks are the ones worth holding.",
        ],
      },
      {
        h: "Where two carat stones go in a collection",
        p: [
          "Two carat sapphires anchor the upper end of most bridal and fine jewelry lines. They are large enough to carry a halo or a pair of side stones without looking crowded, and small enough to sit in a classic solitaire mounting.",
          "Many retailers keep a small selection in blue and one or two other colors, then source additional stones to order. Saving a search for this range makes that faster.",
        ],
      },
    ],
    faqs: [
      { q: "How many 2 carat sapphires are listed?", a: "{count} loose stones between 2.00 and 2.99 ct are listed now, from {min} to {max} ct." },
      { q: "How big is a 2 carat sapphire?", a: "About 7.5 mm across for a round, about 8.5 by 6.5 mm for an oval and about 7 mm square for a cushion. A 2 carat diamond is larger, since diamond is less dense." },
      { q: "Is two carats a good engagement ring size for sapphire?", a: "It is a popular center stone size. Sapphire's hardness of 9 suits daily wear, and two carats gives the color room to show. Make sure the setting suits the stone's depth." },
      { q: "Should a 2 carat sapphire have a lab report?", a: "For unheated stones, padparadscha and fine blues, yes. Treatment cannot be confirmed without laboratory testing, and at this size it has a large effect on value." },
      { q: "Are 2.50 carat stones included here?", a: "Yes. This page lists every stone from 2.00 to 2.99 ct. Heavier stones are on the 3 carat page." },
    ],
    related: [["/1-carat-sapphire", "1 carat sapphires"], ["/3-carat-sapphire", "3 carat sapphires"], ["/oval-sapphire", "Oval sapphires"], ["/cushion-cut-sapphire", "Cushion cut sapphires"], [REPORT, "Reading a gemstone certificate"]],
  },
  {
    kind: "carat",
    key: "3",
    slug: "3-carat-sapphire",
    name: "3 carat sapphire",
    plural: "3 carat sapphires",
    navName: "3 ct",
    carat: "3",
    h1: "3 carat sapphires",
    metaTitle: "3 Carat Sapphire: Loose Stones from 3 to 3.99 ct",
    description: "Loose 3 carat sapphires between 3.00 and 3.99 ct from reviewed Sri Lankan suppliers, with measurements, color and treatment on every listing.",
    lede: "A 3 carat sapphire, here any stone from 3.00 to 3.99 ct, is a statement center stone. The listings below come from reviewed suppliers in Sri Lanka, each with its exact weight, measurements, color and stated treatment, and trade prices for approved retailers.",
    facts: [
      ["Weight range on this page", "3.00 to 3.99 ct"],
      ["Round size", "About 8.5 mm across at 3 ct"],
      ["Oval size", "About 9.5 x 7.5 mm at 3 ct"],
      ["Availability", "Far fewer stones than at 1 or 2 ct in every color"],
      ["Paperwork", "A laboratory report is usual at this size"],
      ["Common uses", "Center stones, cocktail rings, pendants"],
    ],
    sections: [
      {
        h: "A scarcer weight",
        p: [
          "Each step up in weight cuts the supply of fine stones sharply. A crystal has to be large, well colored and clean enough to give a three carat gem after cutting, and most are not. In Sri Lankan material, blues, yellows and some pinks reach this size more often than other colors.",
          "That scarcity shows in price per carat, which rises faster from two to three carats than from one to two. It also means stock changes quickly, so check this page often if you are sourcing for a specific design.",
        ],
      },
      {
        h: "Millimeters and face-up size",
        p: [
          "A 3 ct round measures about 8.5 mm across and an oval of that weight about 9.5 by 7.5 mm. That is still smaller than a diamond of equal weight, which would be about 9.3 mm for a round.",
          "In this range, cut makes a large difference to how big a stone looks. Compare the listed length and width with the weight, and look at the side profile in the photos to see how much depth it carries.",
        ],
      },
      {
        h: "Color and clarity at three carats",
        p: [
          "Larger stones show color zoning and inclusions more readily than smaller ones, simply because there is more to see. Check the face-up photos for even color, and the video for life in the center. A gem that looks bright in a small photo can look darker once it fills a ring.",
          "Silk, the fine rutile needles common in Ceylon material, softens color and is acceptable in moderation. Dense silk that makes the stone look milky lowers value.",
        ],
      },
      {
        h: "Treatment and documentation",
        p: [
          "At this size, buyers and their customers expect a laboratory report. Each listing states the treatment and marks it lab documented when a report is attached; otherwise the value is the supplier's statement.",
          "For unheated stones especially, a report from a recognized laboratory is the standard way to support the claim. Reports can also state origin, which matters to many buyers of Ceylon sapphire.",
        ],
      },
      {
        h: "Designing around a three carat stone",
        p: [
          "A stone this size suits solitaires, halos, three stone rings with smaller side stones and pendants. Because native cuts can be deep, have your setter review the measurements before you commit to a mounting.",
          "Reserve the stone first; the supplier confirms it is in hand before the order goes ahead.",
        ],
      },
      {
        h: "Side stones for a three carat center",
        p: [
          "In three stone rings, side stones usually weigh between a fifth and a half of the center, so a 3 ct sapphire pairs with sides of roughly 0.60 to 1.50 ct each. Matching the side stones to each other matters more than matching them to the center, since contrast between center and sides is often deliberate.",
          "Diamonds, white sapphires or smaller blue sapphires all work. If you use colored sides, choose a slightly lighter tone so the center stays the focus.",
        ],
      },
      {
        h: "Everyday wear at three carats",
        p: [
          "Sapphire is 9 on the Mohs scale and has no cleavage, so it is well suited to rings worn every day. At this size the risk is less about the stone and more about the mounting: a tall setting catches on clothing and takes knocks.",
          "A lower profile, a bezel or six prongs, and a regular check of the prongs keep a large center secure.",
        ],
      },
    ],
    faqs: [
      { q: "How many 3 carat sapphires are listed?", a: "{count} loose stones between 3.00 and 3.99 ct are listed now, from {min} to {max} ct." },
      { q: "How big is a 3 carat sapphire?", a: "About 8.5 mm across for a round and about 9.5 by 7.5 mm for an oval, depending on cut depth." },
      { q: "Why does price per carat climb so fast at three carats?", a: "Few crystals are large, clean and well colored enough to cut a stone of this size, so supply falls quickly as weight rises and price per carat climbs." },
      { q: "Do stones of this size come with certificates?", a: "Many do, and at this size a laboratory report is advised for any stone sold as unheated or as a fine center stone." },
      { q: "Can a 3 carat sapphire be worn every day?", a: "Yes. Sapphire is hard and tough enough for daily wear. Choose a setting that protects the stone and keeps it close to the finger, and have the prongs checked regularly." },
      { q: "How much bigger does three carats look than two?", a: "An oval of about 9.5 by 7.5 mm at three carats has roughly 30 percent more face-up area than a two carat oval of about 8.5 by 6.5 mm." },
    ],
    related: [["/2-carat-sapphire", "2 carat sapphires"], ["/4-carat-sapphire", "4 carat sapphires"], ["/blue-sapphire", "Blue sapphires"], ["/unheated-sapphires", "Unheated sapphires"], [REPORT, "Reading a gemstone certificate"]],
  },
  {
    kind: "carat",
    key: "4",
    slug: "4-carat-sapphire",
    name: "4 carat sapphire",
    plural: "4 carat sapphires",
    navName: "4 ct",
    carat: "4",
    h1: "4 carat sapphires",
    metaTitle: "4 Carat Sapphire: Loose Stones from 4 to 4.99 ct",
    description: "Loose 4 carat sapphires between 4.00 and 4.99 ct from reviewed Sri Lankan suppliers, with measurements, color and treatment for every stone.",
    lede: "A 4 carat sapphire, on this page any stone from 4.00 to 4.99 ct, is a size you choose stone by stone. The listings come from reviewed suppliers in Sri Lanka, each with its exact weight, measurements, color and stated treatment.",
    facts: [
      ["Weight range on this page", "4.00 to 4.99 ct"],
      ["Round size", "About 9.4 mm across at 4 ct"],
      ["Oval size", "About 10.5 x 8.3 mm at 4 ct"],
      ["Availability", "Limited, and changes quickly"],
      ["Paperwork", "Laboratory reports are standard at this weight"],
      ["Common uses", "Statement rings, pendants, high jewelry centers"],
    ],
    sections: [
      {
        h: "Why four carats is a different market",
        p: [
          "Past the three carat mark, a sapphire stops being a stock item and becomes a stone you choose individually. Only a small share of rough crystals can yield a clean, well colored gem of this weight, so each one has its own character and its own price.",
          "Buyers at this size are usually sourcing for a specific design or client. It helps to know the face-up size, color range and treatment you will accept before you look, so you can act quickly when a stone appears.",
        ],
      },
      {
        h: "Size and proportions",
        p: [
          "A 4 ct round measures about 9.4 mm across and an oval of the same weight about 10.5 by 8.3 mm. Deep native cuts can reach this weight and still face up like a stone of three, so measurements matter more than weight.",
          "Look at the side profile in the photos and, if it is not shown, ask the team for one before you reserve.",
        ],
      },
      {
        h: "Color, clarity and how large stones behave",
        p: [
          "Big stones show more of everything: more color, more zoning and more inclusions. A medium tone that looks lively at one carat can look rich at four. Very dark blues can turn inky in large sizes, so look at the video under daylight and warm light.",
          "Ceylon material is known for staying bright in larger sizes, one reason Sri Lankan stones are sought after in this range.",
        ],
      },
      {
        h: "Treatment and documentation",
        p: [
          "At four carats a laboratory report is expected. Each listing states its treatment and marks it lab documented when a report is attached. A report from a recognized laboratory supports unheated and origin claims and protects both you and your customer.",
          "If a stone has no report, the treatment shown is the supplier's statement. Ask the team before you commit.",
        ],
      },
      {
        h: "Shapes at four carats",
        p: [
          "Ovals and cushions make up most stones of this weight, because they keep the most material from large crystals. Emerald cuts appear when the rough is clean enough to show through long facets, and rounds of four carats are scarce.",
          "If a design calls for a specific outline, keep the brief flexible on weight. A 3.80 ct cushion or a 4.30 ct oval may suit the piece better than holding out for an exact figure.",
        ],
      },
      {
        h: "Mountings for large stones",
        p: [
          "A stone of this size is heavy enough to need a sturdy mounting. Six prongs or a full bezel hold it securely, and a lower basket keeps it from catching. Deep native cuts may need a taller head, so share the side profile with your setter before choosing one.",
          "For pendants, a bezel or a collet protects the girdle from knocks. For rings, ask the setter to check the prongs after the first weeks of wear.",
        ],
      },
      {
        h: "Sourcing for a client",
        p: [
          "When you are buying for one customer, reserve a shortlist of two or three stones that meet the brief, share the photos and video with the client, then release the stones that are not chosen. The supplier confirms each stone is in hand before an order goes ahead.",
          "If nothing listed fits, write to the team with the size, color and treatment you need. Suppliers often hold larger stones that have not been listed yet.",
        ],
      },
    ],
    faqs: [
      { q: "How many 4 carat sapphires are listed?", a: "{count} loose stones between 4.00 and 4.99 ct are listed now, from {min} to {max} ct." },
      { q: "How big is a 4 carat sapphire?", a: "About 9.4 mm across for a round and about 10.5 by 8.3 mm for an oval, depending on depth." },
      { q: "Is a 4 carat sapphire rare?", a: "Fine stones of this size are uncommon in every color, and availability changes quickly as stones sell." },
      { q: "What setting suits a stone this large?", a: "Six prongs or a full bezel, with a low basket so the stone sits close to the finger. Check the stone's depth first, since deep native cuts may need a taller head." },
      { q: "Should a stone of this size be unheated?", a: "Not necessarily. Heated stones of this size are accepted and widely sold; unheated ones are rarer and priced higher. What matters is that the treatment is disclosed and, at this weight, supported by a laboratory report." },
      { q: "Do larger sapphires cost more per carat?", a: "Yes. Price per carat rises with weight because fine large stones are scarce, so a 4 ct stone costs much more than twice a 2 ct stone of similar quality." },
    ],
    related: [["/3-carat-sapphire", "3 carat sapphires"], ["/5-carat-sapphire", "5 carat sapphires and larger"], ["/blue-sapphire", "Blue sapphires"], ["/ceylon-sapphires", "Ceylon sapphires"], [REPORT, "Reading a gemstone certificate"]],
  },
  {
    kind: "carat",
    key: "5-plus",
    slug: "5-carat-sapphire",
    name: "5 carat sapphire",
    plural: "sapphires of 5 carats and over",
    navName: "5 ct +",
    carat: "5-plus",
    h1: "5 carat sapphires and larger",
    metaTitle: "5 Carat Sapphire and Larger: Loose Stones",
    description: "Loose sapphires of 5 carats and over from reviewed Sri Lankan suppliers, with measurements, color and treatment on every stone. Trade prices for approved retailers.",
    lede: "This page lists every sapphire of 5 carats and over in the catalog. A 5 carat sapphire is a rare, individual stone, and each one here comes from a reviewed supplier in Sri Lanka with its exact weight, measurements, color and stated treatment.",
    facts: [
      ["Weight range on this page", "5.00 ct and over"],
      ["Round size", "About 10.2 mm across at 5 ct"],
      ["Oval size", "About 11 x 9 mm at 5 ct"],
      ["Availability", "Very limited; every stone is individual"],
      ["Paperwork", "A laboratory report is expected"],
      ["Common uses", "Statement rings, pendants, collector pieces"],
    ],
    sections: [
      {
        h: "Large sapphires from Sri Lanka",
        p: [
          "Sri Lanka has produced some of the best known large sapphires in the world, and its gem gravels still yield stones of five carats and more each year. Most are blue or yellow, with occasional pinks, purples and padparadscha. Each is cut individually to keep as much weight and color as the crystal allows.",
          "Because supply is so thin, this page may hold only a few stones at a time, and each listing is worth reading in full.",
        ],
      },
      {
        h: "Size, weight and cut",
        p: [
          "A 5 ct round measures about 10.2 mm across and an oval of that weight about 11 by 9 mm. Large native cuts often carry extra depth, so a 6 ct stone can face up like one of five. Judge size from the listed measurements.",
          "Some large stones benefit from a recut to improve brightness, at the cost of weight. Discuss that with your cutter before you buy if you plan to change the gem.",
        ],
      },
      {
        h: "What to check in a large stone",
        p: [
          "Look for even color across the face, life in the center and inclusions that do not reach the surface or sit under the table. Silk is common in Ceylon material and can be attractive in moderation. Color zoning is easier to see in large stones; the face-up photo shows it best.",
          "Use the video to see how the stone behaves as it moves, and compare daylight and warm light if both are shown.",
        ],
      },
      {
        h: "Color at five carats and beyond",
        p: [
          "Size deepens color. A medium blue that looks bright at one carat can look rich and saturated at five, and a stone that is already dark at two carats may look almost black at this weight. Pale and medium tones often make the most attractive large stones for that reason.",
          "Yellow sapphires keep their brightness well in big sizes, which is one reason large yellows are more often available than large pinks or padparadscha.",
        ],
      },
      {
        h: "Treatment, origin and reports",
        p: [
          "At this size a laboratory report is the norm. Reports from recognized laboratories state treatment and often origin, both of which have a large effect on value. Each listing here states its treatment and marks it lab documented when a report is attached.",
          "If a large stone has no report, treat the stated treatment as the supplier's statement until it is tested.",
        ],
      },
      {
        h: "Mounting a large sapphire",
        p: [
          "Stones of five carats and up are heavy and deep. A full bezel, a collet or six well placed prongs hold them securely, and the head height should match the stone's depth so it sits level. Have the setter measure the stone before choosing a mounting rather than relying on weight.",
          "Large sapphires also make striking pendants, where a bezel protects the girdle and the stone can be seen from the side as well as the front.",
        ],
      },
      {
        h: "Sourcing stones of this size",
        p: [
          "Few buyers carry stones like these in stock; most source them for a specific client or piece. Shortlist two or three stones, share the listing photos and video, and reserve the one that fits. The supplier confirms it is in hand before the order goes ahead.",
          "If the right stone is not listed, contact the team with the size, color and treatment you need. Large stones are often held back from general sale, and suppliers may have suitable gems that are not yet online.",
        ],
      },
    ],
    faqs: [
      { q: "How many sapphires over 5 carats are listed?", a: "{count} loose stones of 5 ct and over are listed now, from {min} to {max} ct." },
      { q: "How big is a 5 carat sapphire?", a: "About 10.2 mm across for a round and about 11 by 9 mm for an oval, depending on depth." },
      { q: "Are large sapphires from Sri Lanka usually heated?", a: "Many are, as with sapphires of every size, and each listing states its treatment. Unheated large stones exist but are scarce, and the claim should be supported by a laboratory report." },
      { q: "What is the largest sapphire listed right now?", a: "The largest stone in the catalog at the moment weighs {max} ct. The listing shows its measurements, photos and treatment." },
      { q: "Do large sapphires need a recut?", a: "Not always. Many native cut stones are left as they are because recutting costs weight. A recut makes sense when a stone has a window, a heavy belly or an off center culet that hides its color." },
    ],
    related: [["/4-carat-sapphire", "4 carat sapphires"], ["/3-carat-sapphire", "3 carat sapphires"], ["/ceylon-sapphires", "Ceylon sapphires"], ["/unheated-sapphires", "Unheated sapphires"], [REPORT, "Reading a gemstone certificate"]],
  },
];

export const FACET_PAGES: FacetPageDef[] = [...SHAPE_PAGES, ...CARAT_PAGES];
export const facetPageBySlug = (slug: string) => FACET_PAGES.find((p) => p.slug === slug);
