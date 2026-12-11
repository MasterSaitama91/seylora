/**
 * OpenAI access for the Seylora agent (stone AEO blocks, guides, AI visibility research) and the site chat.
 * The API key is pasted by the SuperAdmin in Admin > Settings and stored encrypted (AES-GCM with SESSION_SECRET);
 * it is only ever decrypted server side and never sent to the browser.
 */
import { db } from "./db";
import { decryptSecret, encryptSecret } from "./secrets";
import { GUIDE_TOPICS } from "../content/guide-topics";

export const AI_KEYS = {
  key: "ai_openai_key_enc",
  model: "ai_model",
  agent: "ai_agent_enabled",
  publish: "ai_auto_publish",
  chat: "ai_chat_enabled",
  topics: "ai_guide_topics",
  perDay: "ai_guides_per_day",
} as const;
export const DEFAULT_MODEL = "gpt-6-luna";
export const DEFAULT_TOPICS = GUIDE_TOPICS;
export const DEFAULT_GUIDES_PER_DAY = 3;

export type AiSettings = { key: string; keyHint: string | null; model: string; agent: boolean; autoPublish: boolean; chat: boolean; topics: string[]; guidesPerDay: number };

export async function getAiSettings(): Promise<AiSettings> {
  const rows = await db.platformSetting.findMany({ where: { key: { in: Object.values(AI_KEYS) } } });
  const v = (k: string) => {
    const r = rows.find((x) => x.key === k);
    return r ? String(r.value ?? "") : null;
  };
  let key = "";
  const enc = v(AI_KEYS.key);
  if (enc) {
    try {
      key = decryptSecret(enc);
    } catch {
      key = "";
    }
  }
  const topics = (v(AI_KEYS.topics) ?? "").split("\n").map((t) => t.trim()).filter(Boolean);
  return {
    key,
    keyHint: key ? "ending " + key.slice(-4) : null,
    model: v(AI_KEYS.model) || DEFAULT_MODEL,
    agent: v(AI_KEYS.agent) !== "0",
    autoPublish: v(AI_KEYS.publish) !== "0",
    chat: v(AI_KEYS.chat) !== "0",
    topics: topics.length ? topics : DEFAULT_TOPICS,
    guidesPerDay: (() => { const n = Number(v(AI_KEYS.perDay)); return v(AI_KEYS.perDay) === null || Number.isNaN(n) ? DEFAULT_GUIDES_PER_DAY : Math.min(Math.max(Math.round(n), 0), 10); })(),
  };
}

export async function putSetting(key: string, value: string) {
  await db.platformSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
}
export async function saveAiKey(plain: string) {
  await putSetting(AI_KEYS.key, encryptSecret(plain.trim()));
}
export async function clearAiKey() {
  await db.platformSetting.deleteMany({ where: { key: AI_KEYS.key } });
}

type Msg = { role: "system" | "user" | "assistant"; content: string };
export type AiUsage = { tokensIn: number; tokensOut: number };
const BASE = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";

async function post(path: string, key: string, body: unknown, timeoutMs: number) {
  const r = await fetch(BASE + path, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + key },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await r.text();
  let json: Record<string, unknown> = {};
  try {
    json = JSON.parse(text);
  } catch {
    /* non-JSON error page */
  }
  if (!r.ok) {
    const msg = ((json.error as { message?: string } | undefined)?.message ?? text).slice(0, 300);
    throw new Error(`OpenAI ${r.status}: ${msg}`);
  }
  return json;
}

/** Chat completion. json=true asks for a JSON object back (the prompt must say so). */
export async function complete(s: Pick<AiSettings, "key" | "model">, messages: Msg[], opts: { json?: boolean; maxTokens?: number; timeoutMs?: number; effort?: "low" | "medium" | "high" } = {}) {
  if (!s.key) throw new Error("No OpenAI key saved in Admin > Settings");
  const body: Record<string, unknown> = { model: s.model, messages, max_completion_tokens: opts.maxTokens ?? 1200 };
  if (opts.json) body.response_format = { type: "json_object" };
  if (opts.effort) body.reasoning_effort = opts.effort;
  let res: Record<string, unknown>;
  try {
    res = await post("/chat/completions", s.key, body, opts.timeoutMs ?? 90_000);
  } catch (e) {
    // Some models reject reasoning_effort; retry once without it.
    if (opts.effort && /reasoning/i.test(String(e))) {
      delete body.reasoning_effort;
      res = await post("/chat/completions", s.key, body, opts.timeoutMs ?? 90_000);
    } else throw e;
  }
  const choice = (res.choices as { message?: { content?: string } }[] | undefined)?.[0];
  const usage = res.usage as { prompt_tokens?: number; completion_tokens?: number } | undefined;
  return { text: String(choice?.message?.content ?? "").trim(), usage: { tokensIn: usage?.prompt_tokens ?? 0, tokensOut: usage?.completion_tokens ?? 0 } as AiUsage };
}

export async function completeJson<T>(s: Pick<AiSettings, "key" | "model">, messages: Msg[], opts: { maxTokens?: number; timeoutMs?: number; effort?: "low" | "medium" | "high" } = {}) {
  const r = await complete(s, messages, { ...opts, json: true });
  const raw = r.text.replace(/^```(?:json)?\s*|\s*```$/g, "");
  try {
    return { data: JSON.parse(raw) as T, usage: r.usage };
  } catch {
    throw new Error("Model did not return valid JSON");
  }
}

export type WebSource = { url: string; title: string };
/**
 * Web research through the Responses API web search tool. Returns the answer text, the URLs it cited and how many
 * searches the model ran. Searches are the expensive part (OpenAI bills each one, plus the retrieved text as input),
 * so every caller sets a cap and a context size.
 */
export async function webResearch(s: Pick<AiSettings, "key" | "model">, question: string, opts: { maxSearches?: number; context?: "low" | "medium" | "high"; timeoutMs?: number } = {}) {
  if (!s.key) throw new Error("No OpenAI key saved in Admin > Settings");
  const body: Record<string, unknown> = { model: s.model, input: question, tools: [{ type: "web_search", search_context_size: opts.context ?? "low" }], max_tool_calls: opts.maxSearches ?? 2 };
  let res: Record<string, unknown>;
  try {
    res = await post("/responses", s.key, body, opts.timeoutMs ?? 120_000);
  } catch (e) {
    // Older models may not accept the cap or the context size; retry once with the plain tool.
    if (/max_tool_calls|search_context_size/i.test(String(e))) {
      body.tools = [{ type: "web_search" }];
      delete body.max_tool_calls;
      res = await post("/responses", s.key, body, opts.timeoutMs ?? 120_000);
    } else throw e;
  }
  const out = (res.output as { type?: string; content?: { type?: string; text?: string; annotations?: { type?: string; url?: string; title?: string }[] }[] }[] | undefined) ?? [];
  let text = typeof res.output_text === "string" ? (res.output_text as string) : "";
  const sources: WebSource[] = [];
  let searches = 0;
  for (const o of out) {
    if (o.type === "web_search_call") searches++;
    for (const c of o.content ?? []) {
      if (!text && c.text) text += c.text;
      for (const a of c.annotations ?? []) if (a.type === "url_citation" && a.url && !sources.some((x) => x.url === a.url)) sources.push({ url: a.url, title: a.title ?? a.url });
    }
  }
  const usage = res.usage as { input_tokens?: number; output_tokens?: number } | undefined;
  return { text: text.trim(), sources, searches, usage: { tokensIn: usage?.input_tokens ?? 0, tokensOut: usage?.output_tokens ?? 0 } as AiUsage };
}

export async function logRun(task: string, ok: boolean, opts: { targetId?: string; attempts?: number; usage?: AiUsage; searches?: number; note?: string } = {}) {
  await db.aiRun
    .create({ data: { task, ok, targetId: opts.targetId ?? null, attempts: opts.attempts ?? 1, tokensIn: opts.usage?.tokensIn ?? 0, tokensOut: opts.usage?.tokensOut ?? 0, searches: opts.searches ?? 0, note: opts.note?.slice(0, 500) ?? null } })
    .catch(() => null);
}

/**
 * Approximate list prices in USD (per 1M input tokens, per 1M output tokens) used for the spend estimate in
 * Admin > AI agent. Web search is billed per call. Update these if OpenAI changes its prices.
 */
export const PRICES: Record<string, [number, number]> = { "gpt-6-luna": [0.1, 0.5], "gpt-6.1-terra": [1, 5], "gpt-6.1-sol": [2, 10], "gpt-6-astra": [10, 50] };
export const SEARCH_PRICE = 0.01;
export function estimateCost(model: string, r: { tokensIn: number; tokensOut: number; searches: number }) {
  const p = PRICES[model];
  if (!p) return null;
  return (r.tokensIn * p[0] + r.tokensOut * p[1]) / 1_000_000 + r.searches * SEARCH_PRICE;
}

// ---------- shared text checks ----------

export const BANNED = /\b(stunning|exquisite|breathtaking|mesmeriz\w*|dazzling|investment[- ]grade|guaranteed|flawless|one of a kind|world[- ]class|best in the world|unparalleled|nestled|delve|tapestry|elevate your|look no further)\b/i;
export const DASHES = /[\u2013\u2014]/;
export const words = (t: string) => t.toLowerCase().replace(/[^a-z0-9\u0D80-\u0DFF\s'-]/g, " ").split(/\s+/).filter(Boolean);

/** 8-word shingles, used to keep generated text from repeating itself across pages. */
export function shingles(text: string, n = 8) {
  const w = words(text);
  const out = new Set<string>();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(" "));
  return out;
}
export function overlap(a: Set<string>, b: Set<string>) {
  if (!a.size) return 0;
  let n = 0;
  for (const s of a) if (b.has(s)) n++;
  return n / a.size;
}
