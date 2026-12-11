import Link from "next/link";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth";
import { fmtDate, whereFromFilters, gemTitle } from "@/lib/catalog";
import { AiSettingsPanel } from "@/components/app/AiSettingsPanel";
import { ContentButton } from "@/components/app/AiSettingsForm";
import { VISIBILITY_PROMPTS } from "@/lib/agent";
import { PRICES, SEARCH_PRICE, estimateCost, getAiSettings } from "@/lib/ai";

export const dynamic = "force-dynamic";

type Aeo = { intro?: string; faqs?: { q: string; a: string }[] };
type Guide = { title?: string; slug?: string; description?: string };

export default async function Page() {
  await requireSuperAdmin();
  const live = await db.gemstone.findMany({ where: whereFromFilters({}), select: { id: true } });
  const liveIds = live.map((g) => g.id);
  const [withAeo, drafts, guidesLive, rejected24, content, runs, vis, chats] = await Promise.all([
    db.aiContent.groupBy({ by: ["targetId"], where: { kind: "stone_aeo", status: "PUBLISHED", targetId: { in: liveIds } } }),
    db.aiContent.count({ where: { status: "DRAFT" } }),
    db.aiContent.count({ where: { kind: "guide", status: "PUBLISHED" } }),
    db.aiContent.count({ where: { status: "REJECTED", createdAt: { gt: new Date(Date.now() - 24 * 3_600_000) } } }),
    db.aiContent.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
    db.aiRun.findMany({ orderBy: { createdAt: "desc" }, take: 25 }),
    db.aiVisibility.findMany({ orderBy: { createdAt: "desc" }, take: 40 }),
    db.chatSession.findMany({ orderBy: { updatedAt: "desc" }, take: 20, include: { messages: { orderBy: { createdAt: "asc" }, take: 40 } } }),
  ]);
  const gemIds = content.filter((c) => c.kind === "stone_aeo").map((c) => c.targetId);
  const gems = await db.gemstone.findMany({ where: { id: { in: gemIds } }, select: { id: true, slug: true, gemstoneType: true, caratWeight: true, color: true, variety: true, shape: true } });
  const gemMap = new Map(gems.map((g) => [g.id, g]));
  const latestVis = VISIBILITY_PROMPTS.map((p) => vis.find((v) => v.prompt === p)).filter(Boolean) as typeof vis;
  const domain = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

  // Spend estimate from the run log (tokens at list price plus web searches).
  const model = (await getAiSettings().catch(() => null))?.model ?? "";
  const since = (h: number) => new Date(Date.now() - h * 3_600_000);
  const sumFields = { tokensIn: true, tokensOut: true, searches: true } as const;
  const windows = [["Last 24 hours", 24], ["Last 7 days", 168], ["Last 30 days", 720]] as const;
  const [sums, byTask] = await Promise.all([
    Promise.all(windows.map(([, h]) => db.aiRun.aggregate({ where: { createdAt: { gt: since(h) } }, _sum: sumFields, _count: { _all: true } }))),
    db.aiRun.groupBy({ by: ["task"], where: { createdAt: { gt: since(720) } }, _sum: sumFields, _count: { _all: true } }),
  ]);
  const tot = (x: { tokensIn: number | null; tokensOut: number | null; searches: number | null }) => ({ tokensIn: x.tokensIn ?? 0, tokensOut: x.tokensOut ?? 0, searches: x.searches ?? 0 });
  const money = (n: number | null) => (n === null ? "n/a" : n < 0.01 ? "under $0.01" : "$" + n.toFixed(2));
  const kTok = (n: number) => (n >= 1000 ? (n / 1000).toFixed(n >= 100_000 ? 0 : 1) + "k" : String(n));
  const taskName: Record<string, string> = { stone_aeo: "Stone AEO blocks", guide: "Guides (research and writing)", visibility: "AI visibility checks", chat: "Website chat", agent: "Agent errors" };
  const price = PRICES[model];

  return (
    <div className="grid gap-6">
      <AiSettingsPanel showDashboardLink={false} />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Live stones with an AEO block", `${withAeo.length} of ${liveIds.length}`],
          ["Waiting as drafts", String(drafts)],
          ["Rejected by checks (24h)", String(rejected24)],
          ["Guides published", String(guidesLive)],
        ].map(([k, v]) => (
          <div key={k} className="panel p-5"><p className="text-[13px] text-slate">{k}</p><p className="mt-2 font-display text-[30px] text-white tnum">{v}</p></div>
        ))}
      </section>

      <section className="panel overflow-hidden">
        <div className="px-6 h-14 flex items-center justify-between border-b border-white/[0.08]"><span className="font-medium text-white">OpenAI spend (estimate)</span><span className="kicker">Model {model || "not set"}</span></div>
        <div className="grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.06]">
          {windows.map(([label], i) => {
            const t = tot(sums[i]._sum);
            return (
              <div key={label} className="p-5">
                <p className="text-[13px] text-slate">{label}</p>
                <p className="mt-2 font-display text-[30px] text-white tnum">{money(estimateCost(model, t))}</p>
                <p className="mt-1 text-[12px] text-slate tnum">{sums[i]._count._all} runs · {kTok(t.tokensIn)} in · {kTok(t.tokensOut)} out · {t.searches} searches</p>
              </div>
            );
          })}
        </div>
        {byTask.length > 0 && (
          <div className="overflow-x-auto border-t border-white/[0.08]"><table className="table">
            <thead><tr><th>Last 30 days by task</th><th className="text-right">Runs</th><th className="text-right">Tokens in</th><th className="text-right">Tokens out</th><th className="text-right">Searches</th><th className="text-right">Estimate</th></tr></thead>
            <tbody>
              {byTask.sort((a, b) => (estimateCost(model, tot(b._sum)) ?? 0) - (estimateCost(model, tot(a._sum)) ?? 0)).map((r) => {
                const t = tot(r._sum);
                return (
                  <tr key={r.task}>
                    <td className="text-white text-[14px]">{taskName[r.task] ?? r.task}</td>
                    <td className="text-right tnum text-[13px]">{r._count._all}</td>
                    <td className="text-right tnum text-[13px]">{kTok(t.tokensIn)}</td>
                    <td className="text-right tnum text-[13px]">{kTok(t.tokensOut)}</td>
                    <td className="text-right tnum text-[13px]">{t.searches}</td>
                    <td className="text-right tnum text-[13px] text-white">{money(estimateCost(model, t))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        )}
        <p className="px-6 py-4 border-t border-white/[0.08] text-[12.5px] text-slate leading-relaxed">
          {price ? `Estimated at $${price[0].toFixed(2)} per 1M input and $${price[1].toFixed(2)} per 1M output tokens, plus $${SEARCH_PRICE.toFixed(2)} per web search. ` : "No price on file for this model, so only token and search counts are shown. "}
          Your OpenAI usage page has the exact figure. Web searches are counted from 31 October 2026 onward. Guides run through the day at the guides-per-day setting and visibility checks once a month; Run agent now never starts them.
        </p>
      </section>

      <section className="panel overflow-hidden">
        <div className="px-6 h-14 flex items-center justify-between border-b border-white/[0.08]"><span className="font-medium text-white">AI visibility (monthly)</span><span className="kicker">Does AI cite seyloragems.com?</span></div>
        {latestVis.length === 0 ? <p className="p-6 text-[14px] text-slate">No checks yet. They run once a month, or use Check AI visibility now.</p> : (
          <div className="overflow-x-auto"><table className="table"><tbody>
            {latestVis.map((v) => {
              const src = ((v.sources ?? []) as unknown as { url: string }[]).map((x) => domain(x.url));
              return (
                <tr key={v.id}>
                  <td className="text-white text-[14px] max-w-[320px]">{v.prompt}</td>
                  <td><span className={v.cited ? "status-ok" : v.mentioned ? "status-info" : "status-neutral"}>{v.cited ? "Cited" : v.mentioned ? "Mentioned" : "Not cited"}</span></td>
                  <td className="text-[12.5px] text-slate max-w-[380px]">{Array.from(new Set(src)).slice(0, 6).join(", ") || "no sources"}</td>
                  <td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(v.createdAt)}</td>
                </tr>
              );
            })}
          </tbody></table></div>
        )}
      </section>

      <section className="panel overflow-hidden">
        <div className="px-6 h-14 flex items-center border-b border-white/[0.08]"><span className="font-medium text-white">Latest content</span></div>
        {content.length === 0 ? <p className="p-6 text-[14px] text-slate">Nothing written yet.</p> : (
          <ul className="divide-y divide-white/[0.06]">
            {content.map((c) => {
              const g = gemMap.get(c.targetId);
              const b = c.body as unknown as Aeo & Guide;
              const href = c.kind === "guide" ? "/learn/" + c.targetId : g ? "/" + (g.gemstoneType === "ruby" ? "rubies" : "sapphires") + "/" + g.slug : null;
              const title = c.kind === "guide" ? b.title ?? c.targetId : g ? gemTitle(g, true) : c.targetId;
              const problems = ((c.checks ?? {}) as unknown as { problems?: string[] }).problems;
              return (
                <li key={c.id} className="px-6 py-4 grid gap-2">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span className={c.status === "PUBLISHED" ? "status-ok" : c.status === "REJECTED" ? "status-danger" : c.status === "DRAFT" ? "status-warn" : "status-neutral"}>{c.status.toLowerCase()}</span>
                    <span className="kicker">{c.kind === "guide" ? "Guide" : "Stone AEO"}</span>
                    {href ? <Link href={href} className="text-white hover:text-goldl">{title}</Link> : <span className="text-white">{title}</span>}
                    <span className="text-[12px] text-slate ml-auto">{fmtDate(c.createdAt)}</span>
                  </div>
                  <p className="text-[13.5px] text-slate leading-relaxed line-clamp-3">{c.kind === "guide" ? b.description : b.intro}</p>
                  {problems && <p className="text-[12.5px] text-danger">{problems.join("; ")}</p>}
                  <div className="flex gap-2">
                    {c.status === "PUBLISHED" && <ContentButton id={c.id} to="ARCHIVED" label={c.kind === "guide" ? "Unpublish" : "Unpublish and rewrite"} />}
                    {(c.status === "DRAFT" || c.status === "ARCHIVED") && <ContentButton id={c.id} to="PUBLISHED" label="Publish" />}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="grid gap-6 xl:grid-cols-2 items-start">
        <section className="panel overflow-hidden">
          <div className="px-6 h-14 flex items-center border-b border-white/[0.08]"><span className="font-medium text-white">Run log</span></div>
          {runs.length === 0 ? <p className="p-6 text-[14px] text-slate">No runs yet.</p> : (
            <div className="overflow-x-auto"><table className="table"><tbody>
              {runs.map((r) => (
                <tr key={r.id}>
                  <td><span className={r.ok ? "status-ok" : "status-danger"}>{r.task}</span></td>
                  <td className="text-[12.5px] text-slate max-w-[340px] truncate" title={r.note ?? ""}>{r.note}</td>
                  <td className="text-[12px] text-slate tnum whitespace-nowrap">{kTok(r.tokensIn + r.tokensOut)} tok{r.searches ? ` · ${r.searches} searches` : ""}</td>
                  <td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(r.createdAt)}</td>
                </tr>
              ))}
            </tbody></table></div>
          )}
        </section>
        <section className="panel overflow-hidden">
          <div className="px-6 h-14 flex items-center border-b border-white/[0.08]"><span className="font-medium text-white">Website chats</span></div>
          {chats.length === 0 ? <p className="p-6 text-[14px] text-slate">No chats yet.</p> : (
            <ul className="divide-y divide-white/[0.06]">
              {chats.map((c) => (
                <li key={c.id} className="px-6 py-3">
                  <details>
                    <summary className="cursor-pointer flex items-center gap-3 flex-wrap text-[14px]">
                      <span className="status-neutral">{c.lang === "si" ? "Sinhala" : "English"}</span>
                      {c.topic && <span className="kicker">{c.topic}</span>}
                      <span className="text-white">{c.email ?? "anonymous"}</span>
                      {c.handedOff && <span className="status-ok">sent to inbox</span>}
                      <span className="text-[12px] text-slate ml-auto">{fmtDate(c.updatedAt)}</span>
                    </summary>
                    <div className="mt-3 grid gap-2">
                      {c.messages.map((m) => (
                        <p key={m.id} className={"text-[13px] leading-relaxed whitespace-pre-line " + (m.role === "assistant" ? "text-slate" : "text-white")}><span className="kicker mr-2">{m.role === "assistant" ? "Bot" : "Visitor"}</span>{m.content}</p>
                      ))}
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
