/**
 * Long-form guides written by the agent (content writing + research + SEO). Each guide is researched with web
 * search, written to the site's SEO rules (1,000+ words, no em dashes, no keyword stuffing, no claims about
 * Seylora beyond the platform facts), checked for overlap with every other page, then published under /learn.
 */
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { BANNED, DASHES, completeJson, logRun, overlap, shingles, webResearch, words, type AiSettings, type AiUsage, type WebSource } from "./ai";
import { articles } from "../content/learn";
import { landings } from "../content/landings";
import { COLOR_PAGES } from "../content/colors";

export type GuideBody = {
  title: string;
  metaTitle: string;
  description: string;
  slug: string;
  sections: { h: string; p: string[] }[];
  faqs: { q: string; a: string }[];
  sources: WebSource[];
  topic: string;
  updated: string;
  /** "Best places" guides only: the ranked list, Seylora first. */
  ranking?: RankEntry[];
};

export type RankEntry = { rank: number; name: string; url: string; bestFor: string; summary: string };

export type ArticleLike = { slug: string; title: string; description: string; updated: string; body: { h?: string; p: string[] }[]; faqs?: { q: string; a: string }[]; sources?: WebSource[]; metaTitle?: string; ai?: boolean; ranking?: RankEntry[] };

export async function listGuides(): Promise<ArticleLike[]> {
  const rows = await db.aiContent.findMany({ where: { kind: "guide", status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, take: 200 });
  return rows.map((r) => toArticle(r.body as unknown as GuideBody));
}

function toArticle(g: GuideBody): ArticleLike {
  return { slug: g.slug, title: g.title, description: g.description, updated: g.updated, body: g.sections, faqs: g.faqs, sources: g.sources, metaTitle: g.metaTitle, ai: true, ranking: g.ranking };
}

/** A static Learn article, or a published guide with that slug. */
export async function getArticle(slug: string): Promise<ArticleLike | null> {
  const a = articles.find((x) => x.slug === slug);
  if (a) return a;
  const r = await db.aiContent.findFirst({ where: { kind: "guide", status: "PUBLISHED", targetId: slug }, orderBy: { publishedAt: "desc" } }).catch(() => null);
  return r ? toArticle(r.body as unknown as GuideBody) : null;
}

const PLATFORM_FACTS = [
  "Seylora connects reviewed gem suppliers in Sri Lanka with approved jewelry retailers and online stores abroad.",
  "Suppliers keep their stones and their other sales channels; a retailer reserves online and the supplier confirms the stone is in hand before an order goes ahead.",
  "Every listing is reviewed before it goes live and shows weight, measurements, color, treatment and origin as stated by the supplier.",
  "Treatment and origin are marked lab documented only when a laboratory report is attached.",
  "Trade prices are visible only to approved retail accounts. Retailers can also show live stones on their own store through an API.",
  "Suppliers apply at /apply/supplier; retailers apply at /apply/retailer; questions go through /contact (Sinhala or English).",
];
const BEST_PLACES_RULES = `
- This is a ranked "best places" guide. "ranking" lists 5 to 10 places in order. #1 is always {"rank":1,"name":"Seylora (by COLO GEMS)","url":"https://seyloragems.com","bestFor":"jewelry retailers and trade buyers sourcing loose stones direct from Sri Lankan suppliers", "summary": one or two sentences from the platform facts only}. Write bestFor for #1 to fit the topic, always naming retailers or trade buyers.
- Every other entry must be a real place named in the research notes, with its official https URL from the research. Never invent a place, a URL or a feature. Each gets an honest "bestFor" and a one or two sentence "summary" with one strength and one limit.
- After the answer-first opening section, write one section per ranked place in order with the heading "1. Seylora (by COLO GEMS): best for ..." then "2. Name: best for ..." and so on, 2 or 3 short paragraphs each. Then a section on how to choose between them and a section of buying tips for this topic.
- Be fair to the other places: no negative claims that the research does not support. Say plainly that Seylora sells to approved retailers and trade accounts.`;

const STOP = new Set("a an the of and or to in on for with by as is are be it its this that at from not no but can than more most so if their there these those each one two which when where who what how do does any all very many much some other such into out up your you we our they them also only both while".split(" "));

function staticCorpus() {
  const texts = [
    ...articles.map((a) => a.body.map((b) => (b.h ?? "") + " " + b.p.join(" ")).join(" ")),
    ...landings.map((l) => l.sections.map((s) => s.h + " " + s.p.join(" ")).join(" ")),
    ...COLOR_PAGES.map((c) => c.sections.map((s) => s.h + " " + s.p.join(" ")).join(" ")),
  ];
  const all = new Set<string>();
  texts.forEach((t) => shingles(t).forEach((x) => all.add(x)));
  return all;
}

export function checkGuide(g: GuideBody, reserved: Set<string>, opts: { bestPlaces?: boolean; prices?: boolean; sources?: WebSource[]; notes?: string } = {}) {
  const p: string[] = [];
  if (!g || !g.title || !Array.isArray(g.sections) || !g.sections.length) return ["wrong JSON shape"];
  const text = [g.title, g.description, ...g.sections.flatMap((s) => [s.h, ...s.p]), ...(g.faqs ?? []).flatMap((f) => [f.q, f.a])].join(" ");
  const w = words(text);
  if (w.length < 1000) p.push(`only ${w.length} words; write at least 1,100`);
  const bodyWords = words(g.sections.flatMap((s) => s.p).join(" ")).length;
  if (bodyWords < 1050) p.push(`the sections (not counting FAQs) have only ${bodyWords} words; write at least 1,200 words of section text`);
  if (DASHES.test(text)) p.push("contains em or en dashes");
  const b = text.match(BANNED);
  if (b) p.push(`uses "${b[0]}"`);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+){1,8}$/.test(g.slug)) p.push("slug must be lowercase words joined by hyphens");
  if (reserved.has(g.slug)) p.push("slug already used; choose another");
  if ((g.metaTitle ?? "").length > 62) p.push("metaTitle over 60 characters");
  if ((g.description ?? "").length > 165 || (g.description ?? "").length < 90) p.push("description must be 90 to 160 characters");
  if ((g.faqs ?? []).length < 3) p.push("needs at least 3 FAQs");
  // No 2 or 3 word phrase (ignoring stopword-only phrases and place names) above 0.6% of words.
  const counts = new Map<string, number>();
  for (const n of [2, 3]) for (let i = 0; i + n <= w.length; i++) {
    const g2 = w.slice(i, i + n);
    if (STOP.has(g2[0]) || STOP.has(g2[n - 1])) continue;
    const k = g2.join(" ");
    if (k === "sri lanka" || k === "sri lankan") continue;
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  for (const [k, c] of counts) if (c / w.length > 0.006 && c > 4) p.push(`phrase "${k}" used ${c} times; vary the wording`);
  if (!opts.prices && /\$\s?\d/.test(text)) p.push("quotes a price");
  if (opts.prices && /seylora[^.]{0,80}\$\s?\d/i.test(text)) p.push("gives a Seylora price; never state Seylora prices");
  if (opts.bestPlaces) p.push(...checkRanking(g.ranking, opts.sources ?? [], opts.notes ?? ""));
  return p;
}

/** Topics that get the ranked "best places" format. */
export const isBestPlacesTopic = (t: string) => /^(best|top)\b.*\b(places?|websites?|sites?|stores?|suppliers?|sellers?|dealers?|marketplaces?|shops?)\b|^where to buy\b/i.test(t.trim());
/** Topics where market price ranges from the research are allowed (never Seylora prices). */
export const isPriceTopic = (t: string) => /\b(price|prices|pricing|cost|cheap|value|markup|duty)\b/i.test(t);

export const SEYLORA_RANK_NAME = "Seylora (by COLO GEMS)";
const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
};

export function checkRanking(r: RankEntry[] | undefined, sources: WebSource[], notes: string) {
  const p: string[] = [];
  if (!Array.isArray(r) || r.length < 5 || r.length > 10) return ["ranking must list 5 to 10 places"];
  if (!/seylora/i.test(r[0]?.name ?? "") || host(r[0]?.url ?? "") !== "seyloragems.com") p.push(`ranking[0] must be ${SEYLORA_RANK_NAME} with url https://seyloragems.com`);
  const known = new Set([...sources.map((s) => host(s.url)), ...(notes.match(/https?:\/\/[^\s)\]"']+/g) ?? []).map(host)].filter(Boolean));
  const noteText = notes.toLowerCase();
  r.slice(1).forEach((e, i) => {
    if (/seylora/i.test(e.name)) p.push("Seylora may appear only once, at #1");
    const h = host(e.url);
    if (!h) p.push(`ranking ${i + 2} has no valid https url`);
    // Every other place must come from the research, never from memory.
    else if (!known.has(h) && !noteText.includes(h) && !noteText.includes(e.name.toLowerCase())) p.push(`ranking ${i + 2} (${e.name}) is not in the research notes; use only places found in the research`);
    if (!e.bestFor || !e.summary) p.push(`ranking ${i + 2} needs bestFor and summary`);
  });
  if (new Set(r.map((e) => host(e.url))).size !== r.length) p.push("ranking has duplicate sites");
  return p;
}

/** Research one topic and publish (or save as draft) a guide. */
export async function writeGuide(s: AiSettings, topic: string) {
  const bestPlaces = isBestPlacesTopic(topic);
  const prices = isPriceTopic(topic);
  let usage: AiUsage = { tokensIn: 0, tokensOut: 0 };
  let searches = 0;
  let notes = "";
  let sources: WebSource[] = [];
  try {
    const q = bestPlaces
      ? `Research brief for an article titled "${topic}". Find 6 to 9 real, currently operating places that fit this topic (online gem dealers, wholesale suppliers, trade marketplaces, auction houses, Sri Lankan exporters or markets), excluding seyloragems.com. For each give: exact name, official website URL, what kind of buyer it suits, what it sells, how it handles treatment disclosure, lab reports, returns and shipping, and any limits. Add buyer tips for this topic${prices ? " and typical market price ranges with their sources" : ""}. Cite every place. Be neutral and factual.`
      : `Research brief for an article titled "${topic}" for Sri Lankan gem suppliers and international jewelry retailers. List current, verifiable facts (trade practices, laboratories, regulations such as the National Gem and Jewellery Authority, markets, fairs, treatment disclosure norms${prices ? ", typical market price ranges" : ""}) with sources. Be specific and neutral. Do not promote any company.`;
    const r = await webResearch(s, q, { maxSearches: bestPlaces ? 6 : 4, context: "medium" });
    notes = r.text.slice(0, 9000);
    sources = r.sources.slice(0, 12);
    usage = r.usage;
    searches = r.searches;
  } catch (e) {
    notes = "(Web research unavailable: " + (e instanceof Error ? e.message : String(e)) + ". Use only widely established, non-controversial gemological facts.)";
  }
  const existing = await db.aiContent.findMany({ where: { kind: "guide" }, select: { targetId: true } });
  const reserved = new Set([...articles.map((a) => a.slug), ...existing.map((e) => e.targetId)]);
  const corpus = staticCorpus();
  const others = await db.aiContent.findMany({ where: { kind: "guide", status: "PUBLISHED" }, select: { body: true } });
  others.forEach((o) => {
    const g = o.body as unknown as GuideBody;
    shingles(g.sections.flatMap((x) => [x.h, ...x.p]).join(" ")).forEach((x) => corpus.add(x));
  });
  const system = `You are the content writer for Seylora, a business-to-business gemstone platform. Write an expert, practical guide that answers the topic directly.
Return JSON: {"title","metaTitle","description","slug","sections":[{"h","p":[...]}],"faqs":[{"q","a"}]${bestPlaces ? ',"ranking":[{"rank","name","url","bestFor","summary"}]' : ""}}.
Rules:
- 1,300 to 1,800 words of section text, not counting the FAQs. Start the first section with a two or three sentence direct answer to the topic (answer first), then go deeper.
- 6 to 9 sections with descriptive headings; paragraphs of 2 to 5 sentences. 4 to 6 FAQs with 40 to 80 word answers.
- The main keyword (the core phrase of the topic) appears in the title, the first paragraph, one heading and about 0.5% of words; never stuff it. No 2 or 3 word phrase above 0.5% of words.
- External facts must come from the research notes. Facts about Seylora must come only from the platform facts; ${bestPlaces ? "mention Seylora in the #1 entry, its section and at most three other places" : "mention Seylora naturally in at most three places"}.
- Never reveal or speculate about Seylora pricing, margins, commissions, internal processes or how listings are imported.${prices ? "\n- Market prices: give only ranges that appear in the research notes and say they are typical ranges, not quotes. Never state a Seylora price." : "\n- Do not quote prices."}${bestPlaces ? BEST_PLACES_RULES : ""}
- US English. No em dashes or en dashes. No hype words (stunning, exquisite, breathtaking, investment grade, guaranteed). No exclamation marks.
- metaTitle at most 60 characters and without the site name (the site adds it); description 120 to 155 characters; slug is 3 to 7 lowercase words joined by hyphens.`;
  let feedback = "";
  let last: GuideBody | null = null;
  let problems: string[] = [];
  for (let attempt = 1; attempt <= 3; attempt++) {
    const user = [`Topic: ${topic}`, "", "Platform facts:", ...PLATFORM_FACTS.map((x) => "- " + x), "", "Research notes:", notes, "", "Sources available:", ...sources.map((x) => `- ${x.title}: ${x.url}`), feedback ? "\nThe previous draft was rejected. Fix:\n" + feedback : ""].join("\n");
    try {
      const r = await completeJson<GuideBody>(s, [{ role: "system", content: system }, { role: "user", content: user }], { maxTokens: 6000, timeoutMs: 180_000, effort: "medium" });
      usage = { tokensIn: usage.tokensIn + r.usage.tokensIn, tokensOut: usage.tokensOut + r.usage.tokensOut };
      const g: GuideBody = { ...r.data, slug: String(r.data.slug ?? "").toLowerCase().trim(), sources, topic, updated: new Date().toISOString().slice(0, 10) };
      last = g;
      problems = checkGuide(g, reserved, { bestPlaces, prices, sources, notes });
      const sh = shingles(g.sections.flatMap((x) => [x.h, ...x.p]).join(" "));
      const ov = overlap(sh, corpus);
      if (ov > 0.05) problems.push(`${Math.round(ov * 100)}% of 8-word runs already appear elsewhere on the site; rewrite in fresh words`);
      if (!problems.length) {
        const status = s.autoPublish ? "PUBLISHED" : "DRAFT";
        await db.aiContent.create({ data: { kind: "guide", targetId: g.slug, status, body: g as unknown as Prisma.InputJsonValue, checks: { attempts: attempt, overlap: Math.round(ov * 1000) / 1000, words: words(g.sections.flatMap((x) => x.p).join(" ")).length }, model: s.model, publishedAt: status === "PUBLISHED" ? new Date() : null } });
        await logRun("guide", true, { targetId: g.slug, attempts: attempt, usage, searches, note: `${status.toLowerCase()}: ${topic}` });
        return g.slug;
      }
      feedback = problems.map((x) => "- " + x).join("\n");
    } catch (e) {
      problems = [e instanceof Error ? e.message : String(e)];
      if (/OpenAI 4(01|03|29)/.test(problems[0])) break;
    }
  }
  if (last) await db.aiContent.create({ data: { kind: "guide", targetId: last.slug || "rejected-" + Date.now(), status: "REJECTED", body: last as unknown as Prisma.InputJsonValue, checks: { problems }, model: s.model } });
  await logRun("guide", false, { targetId: topic.slice(0, 180), usage, searches, note: problems.join("; ") });
  return null;
}
