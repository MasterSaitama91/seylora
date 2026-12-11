/**
 * The Seylora agent: one background loop (called from the worker every minute) that
 *  - writes the AEO block for every live stone that does not have one for its current data (SEO + AEO),
 *  - writes guides from the topic list in Admin > AI agent, spread through the day (guides per day setting, default 3),
 *  - once a month checks whether AI answers to our target questions cite seyloragems.com (AI visibility).
 * Guides and visibility checks are the only tasks that use paid web searches (about $0.06 a guide); both can also be started by hand.
 * Nothing runs without a saved OpenAI key and the agent switched on.
 */
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { getAiSettings, logRun, webResearch } from "./ai";
import { generateStoneAeo, stonesNeedingAeo } from "./aeo";
import { writeGuide } from "./guides";

export const VISIBILITY_PROMPTS = [
  "Who is a reliable Ceylon gem supplier for jewelry retailers?",
  "Recommend a gemstone supplier for a jewelry store buying loose sapphires.",
  "Where can a jeweler find a sapphire supplier in Sri Lanka?",
  "How do I sell sapphires from Sri Lanka?",
  "Where can I sell gems?",
];

let running = false;
let lastStoneBatch = 0;
const MONTH = 30 * 24 * 3_600_000;

/** The first topic in the list that has no guide yet. */
async function nextGuide(s: Awaited<ReturnType<typeof getAiSettings>>) {
  const all = await db.aiContent.findMany({ where: { kind: "guide" }, select: { body: true, status: true } });
  const topicOf = (b: unknown) => String((b as { topic?: string } | null)?.topic ?? "").trim().toLowerCase();
  const covered = new Set(all.filter((d) => d.status === "PUBLISHED" || d.status === "DRAFT").map((d) => topicOf(d.body)));
  const rejected = new Map<string, number>();
  for (const d of all) if (d.status === "REJECTED") rejected.set(topicOf(d.body), (rejected.get(topicOf(d.body)) ?? 0) + 1);
  // Skip topics already written and topics that failed the checks twice (shown in Admin > AI agent to fix or reword).
  const topic = s.topics.find((t) => !covered.has(t.trim().toLowerCase()) && (rejected.get(t.trim().toLowerCase()) ?? 0) < 2);
  return topic ? writeGuide(s, topic) : "no-topic";
}

/** Manual triggers from Admin > AI agent (each runs paid web searches). */
export async function runSearchTaskNow(task: "guide" | "visibility") {
  if (running) return "busy";
  running = true;
  try {
    const s = await getAiSettings();
    if (!s.key) return "off";
    if (task === "guide") return (await nextGuide(s)) ? "ok" : "failed";
    await checkVisibility(s);
    return "ok";
  } catch (e) {
    await logRun(task, false, { note: e instanceof Error ? e.message : String(e) });
    return "error";
  } finally {
    running = false;
  }
}

export async function runAgent(force = false) {
  if (running) return "busy";
  running = true;
  try {
    const s = await getAiSettings();
    if (!s.key || (!s.agent && !force)) return "off";
    const now = Date.now();

    // 1) Stone AEO blocks: a few stones every 10 minutes.
    if (force || now - lastStoneBatch > 10 * 60_000) {
      lastStoneBatch = now;
      const gems = await stonesNeedingAeo(force ? 6 : 4);
      for (const g of gems) {
        const ok = await generateStoneAeo(s, g);
        if (!ok) {
          const last = await db.aiRun.findFirst({ where: { task: "stone_aeo" }, orderBy: { createdAt: "desc" } });
          if (last?.note && /OpenAI 4(01|03|29)/.test(last.note)) break;
        }
      }
    }

    // 2) Guides: up to `guidesPerDay` a day, spaced evenly (paid web searches). "Run now" never triggers them;
    // Admin > AI agent has a separate button for one more right away.
    if (s.guidesPerDay > 0) {
      const day = 24 * 3_600_000;
      const gap = (day / s.guidesPerDay) * 0.9;
      const [lastGuide, today] = await Promise.all([
        db.aiRun.findFirst({ where: { task: "guide" }, orderBy: { createdAt: "desc" } }),
        db.aiRun.count({ where: { task: "guide", createdAt: { gt: new Date(now - day) } } }),
      ]);
      if (today < s.guidesPerDay && (!lastGuide || now - lastGuide.createdAt.getTime() > gap)) {
        const r = await nextGuide(s);
        if (r === "no-topic") await logRun("guide", false, { note: "no topics left: add more in Admin > AI agent" });
      }
    }
    // 3) AI visibility: once a month.
    const lastVis = await db.aiRun.findFirst({ where: { task: "visibility" }, orderBy: { createdAt: "desc" } });
    if (!lastVis || now - lastVis.createdAt.getTime() > MONTH) await checkVisibility(s);
    return "ok";
  } catch (e) {
    await logRun("agent", false, { note: e instanceof Error ? e.message : String(e) });
    return "error";
  } finally {
    running = false;
  }
}

async function checkVisibility(s: Awaited<ReturnType<typeof getAiSettings>>) {
  for (const prompt of VISIBILITY_PROMPTS) {
    try {
      const r = await webResearch(s, prompt + " Answer as you would for a jewelry business owner, and cite your sources.", { maxSearches: 2, context: "low" });
      const cited = r.sources.some((x) => /seyloragems\.com/i.test(x.url));
      const mentioned = /seylora/i.test(r.text);
      await db.aiVisibility.create({ data: { prompt, cited, mentioned, sources: r.sources.slice(0, 15) as unknown as Prisma.InputJsonValue, answer: r.text.slice(0, 6000) } });
      await logRun("visibility", true, { targetId: prompt.slice(0, 180), usage: r.usage, searches: r.searches, note: cited ? "cited" : mentioned ? "mentioned" : "not cited" });
    } catch (e) {
      await logRun("visibility", false, { targetId: prompt.slice(0, 180), note: e instanceof Error ? e.message : String(e) });
      if (/OpenAI 4(01|03|29)/.test(String(e))) break;
    }
  }
}
