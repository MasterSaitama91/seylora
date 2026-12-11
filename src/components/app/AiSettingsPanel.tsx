import Link from "next/link";
import { getAiSettings } from "@/lib/ai";
import { db } from "@/lib/db";
import { AiActions, AiSettingsForm } from "./AiSettingsForm";

/** Admin > Settings and Admin > AI agent: key, model and switches for the agent and the chat assistant. */
export async function AiSettingsPanel({ showDashboardLink = true }: { showDashboardLink?: boolean }) {
  const s = await getAiSettings();
  const guides = await db.aiContent.findMany({ where: { kind: "guide", status: { in: ["PUBLISHED", "DRAFT"] } }, select: { body: true } }).catch(() => []);
  const written = new Set(guides.map((g) => String((g.body as { topic?: string } | null)?.topic ?? "").trim().toLowerCase()));
  const done = s.topics.filter((t) => written.has(t.trim().toLowerCase())).length;
  const topicStats = { total: s.topics.length, written: done, left: s.topics.length - done };
  return (
    <section className="panel p-6 lg:p-8">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <p className="eyebrow">AI agent</p>
          <h2 className="mt-3 font-display text-[32px] leading-tight text-white">SEO, AEO, writing and research</h2>
        </div>
        <span className={s.key ? "status-ok" : "status-warn"}>{s.key ? "Key saved" : "Key not set"}</span>
      </div>
      <p className="mt-3 text-[14px] text-slate leading-relaxed max-w-[70ch]">The agent writes a short answer-first paragraph and three FAQs for every live stone, writes guides from the topics below through the day (guides per day setting), and once a month checks whether AI answers cite seyloragems.com. Guides and visibility checks are the only tasks that use paid web searches; the buttons below run them sooner when needed. Every piece is checked for facts, duplicates and banned wording before it publishes. The same key powers the website chat assistant (English and Sinhala).</p>
      <AiSettingsForm current={{ keyHint: s.keyHint, model: s.model, agent: s.agent, autoPublish: s.autoPublish, chat: s.chat, topics: s.topics.join("\n"), guidesPerDay: s.guidesPerDay, topicStats }} />
      <div className="mt-8 pt-6 border-t border-white/[0.08] flex items-center justify-between gap-4 flex-wrap">
        <AiActions hasKey={!!s.key} />
        {showDashboardLink && <Link href="/admin/ai" className="text-[14px] text-goldl hover:underline underline-offset-4">Open the AI agent dashboard</Link>}
      </div>
    </section>
  );
}
