/**
 * Per-stone AEO block: a short answer-first paragraph (this stone + how Seylora sources and lists it) and three
 * FAQs, written by the agent from the stone's own data only. Every block is checked before it can publish:
 * no dashes, no hype words, no numbers or countries that are not in the facts, no treatment claims the data
 * does not support, and no 8-word run shared with more than a sliver of any other stone's block.
 */
import { createHash } from "crypto";
import type { Gemstone, GemstoneMedia, Prisma } from "@prisma/client";
import { db } from "./db";
import { BANNED, DASHES, completeJson, logRun, overlap, shingles, words, type AiSettings, type AiUsage } from "./ai";
import { gemTitle, treatmentLabel, whereFromFilters } from "./catalog";

export type AeoBody = { intro: string; faqs: { q: string; a: string }[] };
type Gem = Gemstone & { media: GemstoneMedia[] };

const PLATFORM_FACTS = [
  "Seylora is a trade platform that connects reviewed gem suppliers in Sri Lanka with approved jewelry retailers and online stores.",
  "Every listing is reviewed before it goes live.",
  "Treatment and origin are shown as the supplier states them, and are marked lab documented only when a laboratory report is attached to the listing.",
  "Approved retailers can reserve a stone online; the supplier then confirms the stone is in hand before the order goes ahead.",
  "Trade prices are shown only to approved retail accounts, never to the public.",
  "The stone stays with the supplier until an order is confirmed; shipping, insurance and inspection are agreed for each order.",
];

const COUNTRIES = ["sri lanka", "ceylon", "madagascar", "myanmar", "burma", "thailand", "tanzania", "australia", "kashmir", "montana", "nigeria", "cambodia", "vietnam", "kenya", "mozambique", "afghanistan", "india", "china", "ethiopia"];

/** Supplier sheets send tone as a code like "gemstone_medium dark"; the model and the public only see "medium dark". */
const toneOf = (v: string | null) => (v ? v.replace(/^gemstone_\s*/i, "").replace(/_/g, " ").trim() || null : null);

/** A raw data code (snake_case token) must never reach public copy. */
const RAW_CODE = /\b[a-z]+_[a-z_]*\b/i;

export function stoneFacts(g: Gem) {
  const photos = g.media.filter((m) => m.kind === "PHOTO" && m.status === "APPROVED").length;
  const video = g.media.some((m) => m.kind === "VIDEO" && m.status === "APPROVED");
  const n = (v: unknown, d = 2) => (v === null || v === undefined ? null : Number(v).toFixed(d));
  const facts: Record<string, string | number | boolean | null> = {
    title: gemTitle(g, true),
    gemstone: g.gemstoneType,
    variety: g.variety,
    carat_weight: n(g.caratWeight),
    length_mm: n(g.lengthMm),
    width_mm: n(g.widthMm),
    depth_mm: n(g.depthMm),
    shape: g.shape,
    color: g.color,
    color_tone: toneOf(g.colorDescription),
    clarity: g.clarity,
    transparency: g.transparency,
    cut_quality: g.cutQuality,
    treatment: treatmentLabel[g.treatment],
    treatment_evidence: g.certificateUrl ? "laboratory report attached" : "supplier-reported, no report attached",
    treatment_details: g.treatmentDetails,
    origin_country: g.originCountry,
    origin_region: g.originRegion,
    origin_evidence: g.originEvidence === "LAB_DOCUMENTED" ? "laboratory documented" : "declared by the supplier",
    laboratory: g.certificationLab,
    report_number: g.certificateNumber,
    photos,
    has_video: video,
  };
  for (const k of Object.keys(facts)) {
    const v = facts[k];
    if (typeof v === "string") facts[k] = v.replace(/_/g, " ").replace(/\s+/g, " ").trim();
    if (facts[k] === null || facts[k] === "") delete facts[k];
  }
  return facts;
}

export const factsHash = (f: Record<string, unknown>) => createHash("sha256").update(JSON.stringify(f)).digest("hex");

/** Question angles; three are picked per stone from the ones its data can answer, rotated by stone id. */
function pickAngles(g: Gem, f: Record<string, unknown>) {
  const angles = [
    { key: "treatment", ok: true, hint: "what the treatment value means for this stone and whether a report backs it" },
    { key: "origin", ok: !!f.origin_country, hint: "the stated origin and how it is evidenced" },
    { key: "size", ok: !!f.length_mm && !!f.carat_weight, hint: "how large it will face up given its millimeter size and weight" },
    { key: "color", ok: !!(f.color || f.color_tone || f.variety), hint: "how to judge its color from the photos and video" },
    { key: "setting", ok: !!f.shape, hint: "which jewelry settings suit this shape and size" },
    { key: "report", ok: true, hint: f.laboratory ? "what the attached laboratory report covers" : "whether to request a laboratory report before buying" },
    { key: "buying", ok: true, hint: "how an approved retailer reserves and buys this stone on Seylora" },
  ].filter((a) => a.ok);
  const seed = parseInt(createHash("md5").update(g.id).digest("hex").slice(0, 8), 16);
  const out: typeof angles = [];
  for (let i = 0; out.length < 3 && i < angles.length * 2; i++) {
    const a = angles[(seed + i * 3) % angles.length];
    if (!out.includes(a)) out.push(a);
  }
  return out;
}

const SYSTEM = `You write short, factual copy for Seylora, a business-to-business gemstone trade platform. Readers are jewelry retailers.
Return a JSON object: {"intro": string, "faqs": [{"q": string, "a": string}, {"q": string, "a": string}, {"q": string, "a": string}]}.
Rules:
- Use ONLY the facts given. Never invent a mine, region, clarity grade, treatment, laboratory, price, rarity or quality claim.
- intro: 70 to 110 words. Start with a direct description of this exact stone (weight, shape, color, size, treatment as stated). Then one or two sentences on how Seylora sources and lists it, paraphrasing the platform facts in your own words.
- faqs: exactly three questions a jewelry retailer would ask about THIS stone, following the angles given. Each answer 30 to 60 words, answer first, using this stone's facts.
- If treatment evidence is "supplier-reported", say the treatment is as stated by the supplier; never call it certified or lab confirmed.
- Never mention prices, discounts or availability dates. Never compare with other websites.
- US English. Plain, specific sentences. No em dashes or en dashes. No exclamation marks. Avoid words like stunning, exquisite, breathtaking, investment grade, guaranteed.
- Vary sentence openings; do not start the intro with "This" or "Discover".`;

export function checkAeo(body: AeoBody, facts: Record<string, unknown>) {
  const problems: string[] = [];
  if (!body || typeof body.intro !== "string" || !Array.isArray(body.faqs) || body.faqs.length !== 3) return ["wrong JSON shape"];
  const all = [body.intro, ...body.faqs.flatMap((f) => [f.q, f.a])].join(" ");
  const iw = words(body.intro).length;
  if (iw < 55 || iw > 135) problems.push(`intro is ${iw} words (needs 70 to 110)`);
  body.faqs.forEach((f, i) => {
    const aw = words(f.a ?? "").length;
    if (!/\?\s*$/.test(f.q ?? "")) problems.push(`question ${i + 1} must end with a question mark`);
    if (aw < 20 || aw > 85) problems.push(`answer ${i + 1} is ${aw} words (needs 30 to 60)`);
  });
  if (DASHES.test(all)) problems.push("contains an em or en dash");
  if (/!/.test(all)) problems.push("contains an exclamation mark");
  const raw = all.match(RAW_CODE);
  if (raw) problems.push(`contains a raw data code "${raw[0]}"; describe it in plain words`);
  const banned = all.match(BANNED);
  if (banned) problems.push(`uses the word "${banned[0]}"`);
  if (/\$\s?\d|\bUSD\b|\bprice[ds]? (?:at|from|of)\b/i.test(all)) problems.push("mentions a price");
  // Decimal numbers must come from the facts (weights and millimeters).
  const factNums = new Set(Object.values(facts).flatMap((v) => String(v).match(/\d+(?:\.\d+)?/g) ?? []).flatMap((x) => [x, String(Number(x))]));
  for (const num of all.match(/\d+\.\d+/g) ?? []) if (!factNums.has(num) && !factNums.has(String(Number(num)))) problems.push(`number ${num} is not in the stone data`);
  // Countries other than the stated origin (Sri Lanka is always allowed: that is where suppliers are).
  const origin = String(facts.origin_country ?? "").toLowerCase();
  const low = all.toLowerCase();
  for (const c of COUNTRIES) if (low.includes(c) && c !== origin && c !== "sri lanka" && !(c === "ceylon" && origin.includes("sri lanka"))) problems.push(`mentions ${c}, which is not this stone's origin`);
  const treat = String(facts.treatment ?? "").toLowerCase();
  if (/\bunheated\b|\bno heat\b|\bnot heated\b/.test(low) && treat !== "unheated") problems.push("claims unheated but the data does not");
  if (facts.treatment_evidence !== "laboratory report attached" && /\b(certified|lab[- ]confirmed|laboratory[- ]confirmed|lab[- ]verified)\b/.test(low)) problems.push("claims a laboratory confirmation that is not attached");
  return problems;
}

/**
 * The sentence about Seylora is meant to appear on every stone (paraphrased), so its wording is not counted as
 * duplication. What must be unique is the stone-specific copy.
 */
const BOILERPLATE = shingles(PLATFORM_FACTS.join(" "));
const stoneShingles = (b: AeoBody) =>
  new Set([...shingles([b.intro, ...(b.faqs ?? []).flatMap((f) => [f.q, f.a])].join(" "))].filter((x) => !BOILERPLATE.has(x) && !/\bseylora\b/.test(x)));

async function corpus(excludeId: string) {
  const rows = await db.aiContent.findMany({ where: { kind: "stone_aeo", status: "PUBLISHED", NOT: { targetId: excludeId } }, select: { body: true }, take: 2000 });
  const all = new Set<string>();
  const freq = new Map<string, number>();
  const each = rows.map((r) => {
    const s = stoneShingles(r.body as unknown as AeoBody);
    s.forEach((x) => { all.add(x); freq.set(x, (freq.get(x) ?? 0) + 1); });
    return s;
  });
  // Phrases already used on two or more stones: handed to the model up front so it does not have to be rejected first.
  const common = [...freq.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([x]) => x);
  return { all, each, common };
}

/** Generate, check and (if allowed) publish the AEO block for one stone. Returns true when something was published. */
export async function generateStoneAeo(s: AiSettings, gem: Gem) {
  const facts = stoneFacts(gem);
  const hash = factsHash(facts);
  const angles = pickAngles(gem, facts);
  const { all, each, common } = await corpus(gem.id);
  let feedback = "";
  let usage: AiUsage = { tokensIn: 0, tokensOut: 0 };
  let last: AeoBody | null = null;
  let problems: string[] = [];
  const MAX_ATTEMPTS = 2;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const user = [
      "Stone facts (JSON):",
      JSON.stringify(facts, null, 1),
      "",
      "Platform facts you may paraphrase:",
      ...PLATFORM_FACTS.map((p) => "- " + p),
      "",
      "FAQ angles to use, in this order:",
      ...angles.map((a, i) => `${i + 1}. ${a.hint}`),
      common.length ? "\nWording already used on other stones; do not repeat these runs of words:\n" + common.map((c) => `- "${c}"`).join("\n") : "",
      feedback ? "\nYour previous draft was rejected. Fix these problems:\n" + feedback : "",
    ].join("\n");
    try {
      const r = await completeJson<AeoBody>(s, [{ role: "system", content: SYSTEM }, { role: "user", content: user }], { maxTokens: 1400, effort: "low" });
      usage = { tokensIn: usage.tokensIn + r.usage.tokensIn, tokensOut: usage.tokensOut + r.usage.tokensOut };
      last = r.data;
      problems = checkAeo(r.data, facts);
      const sh = stoneShingles(r.data);
      const vsAll = overlap(sh, all);
      const vsOne = each.reduce((m, o) => Math.max(m, overlap(sh, o)), 0);
      // vsOne guards against near copies of a single stone; vsAll against stock phrasing spreading across the catalog.
      if (vsAll > 0.25 || vsOne > 0.12) {
        const dup = [...sh].filter((x) => all.has(x)).slice(0, 5);
        problems.push(`too similar to other stones' text (${Math.round(vsAll * 100)}% shared). Rephrase these runs: ${dup.map((d) => `"${d}"`).join("; ")}`);
      }
      if (!problems.length) {
        const status = s.autoPublish ? "PUBLISHED" : "DRAFT";
        if (status === "PUBLISHED") await db.aiContent.updateMany({ where: { kind: "stone_aeo", targetId: gem.id, status: "PUBLISHED" }, data: { status: "ARCHIVED" } });
        await db.aiContent.create({ data: { kind: "stone_aeo", targetId: gem.id, status, body: r.data as unknown as Prisma.InputJsonValue, checks: { attempts: attempt, overlap: Math.round(vsAll * 1000) / 1000, angles: angles.map((a) => a.key) }, sourceHash: hash, model: s.model, publishedAt: status === "PUBLISHED" ? new Date() : null } });
        await logRun("stone_aeo", true, { targetId: gem.id, attempts: attempt, usage, note: status === "PUBLISHED" ? "published" : "saved as draft" });
        return true;
      }
      feedback = problems.map((p) => "- " + p).join("\n");
    } catch (e) {
      problems = [e instanceof Error ? e.message : String(e)];
      if (/OpenAI 4(01|03|29)/.test(problems[0])) break; // key, permission or quota problem: stop, do not hammer
    }
  }
  if (last) await db.aiContent.create({ data: { kind: "stone_aeo", targetId: gem.id, status: "REJECTED", body: last as unknown as Prisma.InputJsonValue, checks: { problems }, sourceHash: hash, model: s.model } });
  await logRun("stone_aeo", false, { targetId: gem.id, attempts: MAX_ATTEMPTS, usage, note: problems.join("; ") });
  return false;
}

/** Stones that are publicly visible and have no published block for their current data. */
export async function stonesNeedingAeo(limit: number) {
  const gems = await db.gemstone.findMany({ where: whereFromFilters({}), include: { media: true }, orderBy: { platformUpdatedAt: "desc" }, take: 500 });
  const done = await db.aiContent.findMany({ where: { kind: "stone_aeo", status: { in: ["PUBLISHED", "DRAFT"] }, targetId: { in: gems.map((g) => g.id) } }, select: { targetId: true, sourceHash: true } });
  const rejectedRecently = await db.aiContent.findMany({ where: { kind: "stone_aeo", status: "REJECTED", createdAt: { gt: new Date(Date.now() - 24 * 3_600_000) } }, select: { targetId: true } });
  const skip = new Set(rejectedRecently.map((r) => r.targetId));
  const ok = new Map(done.map((d) => [d.targetId + ":" + d.sourceHash, true]));
  return gems.filter((g) => !skip.has(g.id) && !ok.has(g.id + ":" + factsHash(stoneFacts(g)))).slice(0, limit);
}

export async function publishedAeo(gemstoneId: string) {
  const r = await db.aiContent.findFirst({ where: { kind: "stone_aeo", targetId: gemstoneId, status: "PUBLISHED" }, orderBy: { publishedAt: "desc" } });
  if (!r || RAW_CODE.test(JSON.stringify(r.body))) return null;
  return r.body as unknown as AeoBody;
}
