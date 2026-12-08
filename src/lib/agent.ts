/**
 * The Seylora agent: one background loop (called from the worker every minute) that
 *  - writes the AEO block for every live stone that does not have one for its current data (SEO + AEO),
 *  - once a month researches and writes one guide from the topic list in Admin > AI agent (research + writing),
 *  - once a month checks whether AI answers to our target questions cite seyloragems.com (AI visibility).
 * The monthly tasks are the only ones that use paid web searches; both can also be started by hand.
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
  const done = await db.aiContent.findMany({ where: { kind: "guide", status: { in: ["PUBLISHED", "DRAFT"] } }, select: { body: true } });
  const covered = new Set(done.map((d) => String((d.body as unknown as { topic?: string }).topic ?? "")));
  const topic = s.topics.find((t) => !covered.has(t));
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

    // 2) and 3) use paid web searches, so they run once a month on their own. "Run now" never triggers them;
    // Admin > AI agent has separate buttons for when one is needed sooner.
    const lastGuide = await db.aiRun.findFirst({ where: { task: "guide" }, orderBy: { createdAt: "desc" } });
    if (!lastGuide || now - lastGuide.createdAt.getTime() > MONTH) await nextGuide(s);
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
