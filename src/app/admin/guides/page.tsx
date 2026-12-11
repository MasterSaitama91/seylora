import Link from "next/link";
import { db } from "@/lib/db";
import { requireSuperAdmin } from "@/lib/auth";
import { getAiSettings } from "@/lib/ai";
import { fmtDate } from "@/lib/catalog";
import { isBestPlacesTopic, type GuideBody } from "@/lib/guides";
import { ContentButton, AiActions } from "@/components/app/AiSettingsForm";

export const dynamic = "force-dynamic";
const PER_PAGE = 20;
const FILTERS = [["all", "All"], ["PUBLISHED", "Published"], ["DRAFT", "Drafts"], ["REJECTED", "Rejected"], ["ARCHIVED", "Archived"]] as const;

/** Admin > Guides: every guide the writer produced (the /learn blog), the topic queue and its progress. */
export default async function Page({ searchParams }: { searchParams: { status?: string; page?: string } }) {
  await requireSuperAdmin();
  const status = FILTERS.some(([k]) => k === searchParams.status) ? searchParams.status! : "all";
  const page = Math.max(1, Number(searchParams.page) || 1);
  const where = { kind: "guide", ...(status === "all" ? {} : { status: status as "PUBLISHED" }) };
  const [s, rows, total, byStatus, week] = await Promise.all([
    getAiSettings(),
    db.aiContent.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER_PAGE, take: PER_PAGE }),
    db.aiContent.count({ where }),
    db.aiContent.groupBy({ by: ["status"], where: { kind: "guide" }, _count: { _all: true } }),
    db.aiContent.count({ where: { kind: "guide", status: "PUBLISHED", publishedAt: { gt: new Date(Date.now() - 7 * 86_400_000) } } }),
  ]);
  const count = (k: string) => byStatus.find((b) => b.status === k)?._count._all ?? 0;
  const written = new Set((await db.aiContent.findMany({ where: { kind: "guide", status: { in: ["PUBLISHED", "DRAFT"] } }, select: { body: true } })).map((g) => String((g.body as { topic?: string } | null)?.topic ?? "").trim().toLowerCase()));
  const queue = s.topics.filter((t) => !written.has(t.trim().toLowerCase()));
  const done = s.topics.length - queue.length;
  const pct = s.topics.length ? Math.round((done / s.topics.length) * 100) : 0;
  const daysLeft = s.guidesPerDay > 0 ? Math.ceil(queue.length / s.guidesPerDay) : null;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const href = (st: string, p = 1) => `/admin/guides?status=${st}${p > 1 ? `&page=${p}` : ""}`;

  return (
    <div className="grid gap-6">
      <section className="panel p-6 lg:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="eyebrow">Blog</p>
            <h2 className="mt-3 font-display text-[32px] leading-tight text-white">Guides on /learn</h2>
            <p className="mt-2 text-[14px] text-slate max-w-[70ch]">Every article the writer has produced. Published guides are live at <Link href="/learn" className="text-goldl hover:underline" target="_blank">seyloragems.com/learn</Link>. Where-to-buy guides recommend only Seylora (by COLO GEMS). Topics, guides per day and the writer switch are in <Link href="/admin/ai" className="text-goldl hover:underline">AI agent</Link>.</p>
          </div>
          <AiActions hasKey={!!s.key} />
        </div>
        <div className="mt-6">
          <div className="flex justify-between text-[13px] text-slate tnum"><span>Topic queue: {done} of {s.topics.length} written</span><span>{s.guidesPerDay > 0 ? `${s.guidesPerDay} a day · about ${daysLeft} days to finish` : "Paused (0 a day)"}</span></div>
          <div className="mt-2 h-2.5 rounded-full bg-white/[0.06] overflow-hidden"><div className="h-full rounded-full bg-gradient-to-r from-sapphire to-goldl" style={{ width: pct + "%" }} /></div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[["Published", count("PUBLISHED"), "text-ok"], ["New this week", week, "text-goldl"], ["Drafts", count("DRAFT"), "text-white"], ["Rejected by checks", count("REJECTED"), "text-danger"], ["Left in queue", queue.length, "text-white"]].map(([k, v, c]) => (
          <div key={k as string} className="panel p-5"><p className="text-[13px] text-slate">{k}</p><p className={"mt-2 font-display text-[30px] tnum " + c}>{v}</p></div>
        ))}
      </section>

      <section className="panel overflow-hidden">
        <div className="px-6 py-3 flex flex-wrap items-center gap-2 border-b border-white/[0.08]">
          {FILTERS.map(([k, label]) => (
            <Link key={k} href={href(k)} className={"rounded-full px-3 py-1 text-[13px] border " + (status === k ? "border-goldl/60 text-goldl bg-goldl/10" : "border-white/10 text-slate hover:text-white")}>{label}{k !== "all" ? ` (${count(k)})` : ""}</Link>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="table min-w-[960px]">
            <thead><tr><th>Guide</th><th>Format</th><th>Status</th><th>Words</th><th>Date</th><th></th></tr></thead>
            <tbody>
              {rows.map((r) => {
                const g = r.body as unknown as GuideBody;
                const checks = (r.checks ?? {}) as { words?: number; problems?: string[] };
                const ranked = !!g.ranking?.length || isBestPlacesTopic(g.topic ?? "");
                return (
                  <tr key={r.id}>
                    <td className="max-w-[460px]">
                      {r.status === "PUBLISHED" ? <a href={"/learn/" + g.slug} target="_blank" className="font-medium text-white hover:text-goldl">{g.title}</a> : <span className="font-medium text-white">{g.title || g.topic}</span>}
                      <div className="text-[12px] text-slate truncate" title={g.topic}>Topic: {g.topic}</div>
                      {r.status === "REJECTED" && checks.problems?.length ? <div className="mt-1 text-[12px] text-danger line-clamp-2" title={checks.problems.join("; ")}>{checks.problems.join("; ")}</div> : null}
                    </td>
                    <td>{ranked ? <span className="status-warn">Where to buy · Seylora</span> : <span className="status-neutral">Guide</span>}</td>
                    <td><span className={r.status === "PUBLISHED" ? "status-ok" : r.status === "REJECTED" ? "status-danger" : "status-neutral"}>{r.status.toLowerCase()}</span></td>
                    <td className="tnum text-[13px] text-slate">{checks.words ?? "—"}</td>
                    <td className="text-[12px] text-slate whitespace-nowrap">{fmtDate(r.publishedAt ?? r.createdAt)}</td>
                    <td className="whitespace-nowrap">
                      {r.status === "DRAFT" && <ContentButton id={r.id} to="PUBLISHED" label="Publish" />}
                      {r.status === "PUBLISHED" && <ContentButton id={r.id} to="ARCHIVED" label="Unpublish" />}
                      {r.status === "ARCHIVED" && <ContentButton id={r.id} to="PUBLISHED" label="Republish" />}
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-slate">No guides here yet.</td></tr>}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="px-6 py-3 flex items-center justify-between border-t border-white/[0.08] text-[13px] text-slate">
            <span className="tnum">Page {page} of {pages} · {total} guides</span>
            <div className="flex gap-2">
              {page > 1 && <Link href={href(status, page - 1)} className="btn-quiet btn-sm">Previous</Link>}
              {page < pages && <Link href={href(status, page + 1)} className="btn-quiet btn-sm">Next</Link>}
            </div>
          </div>
        )}
      </section>

      <section className="panel overflow-hidden">
        <div className="px-6 h-14 flex items-center justify-between border-b border-white/[0.08]"><span className="font-medium text-white">Up next</span><Link href="/admin/ai" className="text-[13px] text-goldl hover:underline">Edit topics</Link></div>
        <ol className="divide-y divide-white/[0.06]">
          {queue.slice(0, 10).map((t, i) => (
            <li key={t} className="px-6 py-2.5 flex items-center gap-3 text-[14px]"><span className="tnum text-slate w-6">{i + 1}</span><span className="text-white/85 flex-1">{t}</span>{isBestPlacesTopic(t) && <span className="status-warn">Where to buy</span>}</li>
          ))}
          {queue.length === 0 && <li className="px-6 py-4 text-slate text-[14px]">Queue is empty. Add topics in AI agent.</li>}
        </ol>
      </section>
    </div>
  );
}
