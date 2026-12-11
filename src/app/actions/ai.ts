"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireSuperAdmin, audit } from "@/lib/auth";
import { AI_KEYS, clearAiKey, complete, getAiSettings, putSetting, saveAiKey } from "@/lib/ai";
import { runAgent, runSearchTaskNow } from "@/lib/agent";

export type AiFormState = { ok?: boolean; error?: string; message?: string };

export async function saveAiSettings(_: AiFormState, fd: FormData): Promise<AiFormState> {
  const u = await requireSuperAdmin();
  const key = String(fd.get("key") ?? "").trim();
  const model = String(fd.get("model") ?? "").trim() || "gpt-6-luna";
  if (key && !/^sk-[A-Za-z0-9_\-]{20,}$/.test(key)) return { error: "That does not look like an OpenAI API key (it starts with sk-)." };
  if (!/^[a-z0-9.\-_:]{3,60}$/i.test(model)) return { error: "Model name can use letters, numbers, dots and dashes." };
  const topics = String(fd.get("topics") ?? "").split("\n").map((t) => t.trim()).filter(Boolean).slice(0, 400).map((t) => t.slice(0, 160));
  if (key) await saveAiKey(key);
  else if (fd.get("clearKey") === "1") await clearAiKey();
  await putSetting(AI_KEYS.model, model);
  await putSetting(AI_KEYS.agent, fd.get("agent") === "1" ? "1" : "0");
  await putSetting(AI_KEYS.publish, fd.get("publish") === "1" ? "1" : "0");
  await putSetting(AI_KEYS.chat, fd.get("chat") === "1" ? "1" : "0");
  if (topics.length) await putSetting(AI_KEYS.topics, topics.join("\n"));
  const perDay = Number(fd.get("perDay"));
  if (!Number.isNaN(perDay) && fd.get("perDay") !== null) await putSetting(AI_KEYS.perDay, String(Math.min(Math.max(Math.round(perDay), 0), 10)));
  await audit("settings.ai", { actorId: u.id, targetType: "PlatformSetting", targetId: "ai", meta: { keyChanged: !!key, keyCleared: fd.get("clearKey") === "1", model, agent: fd.get("agent") === "1", publish: fd.get("publish") === "1", chat: fd.get("chat") === "1", topics: topics.length } });
  revalidatePath("/admin/settings");
  revalidatePath("/admin/ai");
  return { ok: true, message: key ? "Saved. The key is stored encrypted on the server." : "Saved." };
}

export async function testAi(): Promise<AiFormState> {
  await requireSuperAdmin();
  const s = await getAiSettings();
  if (!s.key) return { error: "No key saved yet." };
  try {
    const r = await complete(s, [{ role: "user", content: "Reply with the single word OK." }], { maxTokens: 40, timeoutMs: 30_000 });
    return { ok: true, message: `Connected to ${s.model}. It replied: ${r.text.slice(0, 40) || "(empty)"}` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

export async function runAgentNow(): Promise<AiFormState> {
  await requireSuperAdmin();
  const s = await getAiSettings();
  if (!s.key) return { error: "Save an OpenAI key first." };
  // Runs in the background on the server; progress shows in the run log.
  runAgent(true).catch(() => null);
  return { ok: true, message: "The agent is running. Refresh this page in a minute to see results." };
}

/** Manual web-search tasks: write the next guide, or run the AI visibility check. Both run in the background. */
export async function runSearchTask(task: "guide" | "visibility"): Promise<AiFormState> {
  const u = await requireSuperAdmin();
  const s = await getAiSettings();
  if (!s.key) return { error: "Save an OpenAI key first." };
  if (task !== "guide" && task !== "visibility") return { error: "Unknown task." };
  await audit("ai.run." + task, { actorId: u.id, targetType: "PlatformSetting", targetId: "ai" });
  runSearchTaskNow(task).catch(() => null);
  return { ok: true, message: task === "guide" ? "Researching and writing the next guide. It takes a few minutes; refresh to see it." : "Checking AI answers. Refresh in a minute or two to see results." };
}

export async function setContentStatus(id: string, status: "PUBLISHED" | "ARCHIVED"): Promise<AiFormState> {
  const u = await requireSuperAdmin();
  const c = await db.aiContent.findUnique({ where: { id } });
  if (!c) return { error: "Not found" };
  if (status === "PUBLISHED") await db.aiContent.updateMany({ where: { kind: c.kind, targetId: c.targetId, status: "PUBLISHED" }, data: { status: "ARCHIVED" } });
  await db.aiContent.update({ where: { id }, data: { status, publishedAt: status === "PUBLISHED" ? new Date() : c.publishedAt } });
  await audit("ai.content." + status.toLowerCase(), { actorId: u.id, targetType: "AiContent", targetId: id, meta: { kind: c.kind, target: c.targetId } });
  revalidatePath("/admin/ai");
  return { ok: true };
}
