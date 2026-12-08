import Link from "next/link";
import { listGemstones, colorCounts, shapeAndCaratCounts, caratBand, shapeLabel, COLORS, type CatalogFilters, treatmentLabel } from "@/lib/catalog";
import { ALLOWED } from "@/lib/feeds/contract";
import { GemCard } from "./GemCard";
import { ShapeIcon } from "./ShapeIcon";
import { getSessionUser } from "@/lib/auth";
import { priceForRetailer } from "@/lib/pricing";
import { formatUsd } from "@/lib/money";

type Href = (over: Record<string, string | undefined>) => string;
type Counts = Awaited<ReturnType<typeof shapeAndCaratCounts>>;

export async function Catalog({ filters, basePath, lockType, lockColor, lockShapes, lockCarat }: { filters: CatalogFilters; basePath: string; lockType?: string; lockColor?: string; lockShapes?: string[]; lockCarat?: string }) {
  const f: CatalogFilters = { ...filters, type: lockType ?? filters.type, color: lockColor ?? filters.color, shapes: lockShapes, carat: lockCarat ?? filters.carat };
  if (lockShapes) f.shape = undefined;
  const scope: CatalogFilters = { type: f.type, color: lockColor, shapes: lockShapes, carat: lockCarat };
  const user = await getSessionUser();
  const canSeePrice = !!user && (user.role === "SUPERADMIN" || (user.role === "RETAILER" && user.orgStatus === "APPROVED"));
  const [res, colors, facets] = await Promise.all([listGemstones(f), lockColor ? Promise.resolve([]) : colorCounts(scope), shapeAndCaratCounts(scope)]);
  const prices = canSeePrice ? await Promise.all(res.items.map(async (g) => (await priceForRetailer(g, user!.role === "RETAILER" ? user!.orgId : null))?.sellPriceUsd)) : [];
  const band = caratBand(f.carat);

  const chips: { k: string; label: string; clear: Record<string, undefined> }[] = [];
  if (f.origin) chips.push({ k: "origin", label: `Origin: ${f.origin}`, clear: { origin: undefined } });
  if (f.treatment) chips.push({ k: "treatment", label: treatmentLabel[f.treatment], clear: { treatment: undefined } });
  if (f.shape && !lockShapes) chips.push({ k: "shape", label: `Shape: ${shapeLabel(f.shape)}`, clear: { shape: undefined } });
  if (f.certified) chips.push({ k: "certified", label: "Certificate attached", clear: { certified: undefined } });
  if (band && !lockCarat) chips.push({ k: "carat", label: band.label, clear: { carat: undefined } });
  else if (!band && (f.caratMin !== undefined || f.caratMax !== undefined)) chips.push({ k: "carat_range", label: `Carats ${f.caratMin ?? 0} to ${f.caratMax ?? "∞"}`, clear: { carat_min: undefined, carat_max: undefined } });
  if (f.available) chips.push({ k: "available", label: "Available now", clear: { available: undefined } });
  if (f.color && !lockColor) chips.push({ k: "color", label: "Color: " + (COLORS.find((c) => c.key === f.color)?.label ?? f.color), clear: { color: undefined } });
  if (f.video) chips.push({ k: "video", label: "With video", clear: { video: undefined } });

  const qs: Href = (over) => {
    const p = new URLSearchParams();
    const cur: Record<string, string | undefined> = {
      origin: f.origin, treatment: f.treatment, shape: lockShapes ? undefined : f.shape, certified: f.certified ? "1" : undefined,
      carat: lockCarat ? undefined : f.carat, carat_min: band ? undefined : f.caratMin?.toString(), carat_max: band ? undefined : f.caratMax?.toString(),
      available: f.available ? "1" : undefined, color: lockColor ? undefined : f.color, video: f.video ? "1" : undefined, sort: f.sort !== "newest" ? f.sort : undefined, ...over,
    };
    for (const [k, v] of Object.entries(cur)) if (v) p.set(k, v);
    const s = p.toString();
    return s ? `${basePath}?${s}` : basePath;
  };
  const props = { f, basePath, lockType, colors, lockColor, lockShapes: !!lockShapes, lockCarat: !!lockCarat, facets, href: qs };

  return (
    <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
      <details className="lg:hidden panel" open={false}>
        <summary className="px-4 h-11 flex items-center cursor-pointer text-[15px] font-medium">Filters ({chips.length})</summary>
        <div className="p-4 border-t border-rule"><Filters {...props} /></div>
      </details>
      <aside className="hidden lg:block"><Filters {...props} /></aside>
      <div>
        <div className="flex flex-wrap items-center gap-2 justify-between mb-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[14px] text-slate tnum">{res.total} {res.total === 1 ? "stone" : "stones"}</span>
            {chips.map((c) => (
              <Link key={c.k} href={qs({ ...c.clear, page: undefined })} className="status-neutral hover:bg-rule" aria-label={`Remove ${c.label}`}>{c.label} ×</Link>
            ))}
          </div>
          <div className="text-[14px] text-slate flex gap-3">
            <span>Sort</span>
            {(["newest", "carat_desc", "carat_asc"] as const).map((s) => (
              <Link key={s} href={qs({ sort: s })} className={f.sort === s ? "text-white font-medium" : "hover:text-goldl"}>{{ newest: "Newest", carat_desc: "Carats high to low", carat_asc: "Carats low to high" }[s]}</Link>
            ))}
          </div>
        </div>
        {res.items.length ? (
          <div className="gem-grid">{res.items.map((g, i) => <GemCard key={g.id} gem={g} price={prices[i] ? formatUsd(prices[i]!) : null} />)}</div>
        ) : (
          <div className="panel p-12 text-center">
            <p className="text-[17px] font-medium">No stones match these filters yet.</p>
            <p className="mt-2 text-slate">Try removing a filter, or <Link href="/apply/retailer" className="text-sapphire underline">apply for trade access</Link> to be notified as inventory is approved.</p>
          </div>
        )}
        {res.pages > 1 && (
          <nav className="mt-8 flex gap-2 justify-center text-[14px]" aria-label="Pagination">
            {res.page > 1 && <Link className="btn-secondary btn-sm" href={qs({ page: String(res.page - 1) })} rel="prev">Previous</Link>}
            <span className="btn-quiet btn-sm tnum">Page {res.page} of {res.pages}</span>
            {res.page < res.pages && <Link className="btn-secondary btn-sm" href={qs({ page: String(res.page + 1) })} rel="next">Next</Link>}
          </nav>
        )}
        {!canSeePrice && (
          <p className="mt-8 text-[14px] text-slate">Trade prices are shown to approved retail accounts. <Link href="/login" className="text-sapphire underline underline-offset-2">Sign in</Link> or <Link href="/apply/retailer" className="text-sapphire underline underline-offset-2">apply</Link>.</p>
        )}
      </div>
    </div>
  );
}

function Filters({ f, basePath, lockType, colors, lockColor, lockShapes, lockCarat, facets, href }: { f: CatalogFilters; basePath: string; lockType?: string; colors: { key: string; label: string; count: number }[]; lockColor?: string; lockShapes: boolean; lockCarat: boolean; facets: Counts; href: Href }) {
  const shapes: { key: string; label: string; count: number }[] = facets.shapes.length
    ? facets.shapes
    : (ALLOWED.shape as readonly string[]).filter((s) => s !== "other").map((key) => ({ key, label: shapeLabel(key), count: 0 }));
  const bands = facets.carats.filter((b) => b.count > 0 || b.key === f.carat);
  const custom = !f.carat && (f.caratMin !== undefined || f.caratMax !== undefined);
  return (
    <form action={basePath} method="get" className="space-y-5 text-[14px]">
      {!lockShapes && (
        <fieldset>
          <legend className="label">Shape</legend>
          {f.shape && <input type="hidden" name="shape" value={f.shape} />}
          <div className="grid grid-cols-3 gap-1.5">
            {shapes.map((s) => {
              const on = f.shape?.toLowerCase() === s.key;
              return (
                <Link
                  key={s.key}
                  href={href({ shape: on ? undefined : s.key, page: undefined })}
                  aria-pressed={on}
                  className={"group flex flex-col items-center gap-1 rounded-xl border px-1 py-2 text-center transition-colors " + (on ? "border-goldl/60 bg-goldl/10 text-white" : "border-white/10 bg-white/[0.02] text-white/70 hover:border-white/25 hover:text-white")}
                >
                  <ShapeIcon shape={s.key} size={24} className={on ? "text-goldl" : "text-white/60 group-hover:text-white/90"} />
                  <span className="text-[11.5px] leading-tight">{s.label}</span>
                  {s.count > 0 && <span className="text-[10.5px] text-white/40 tnum">{s.count}</span>}
                </Link>
              );
            })}
          </div>
        </fieldset>
      )}
      {!lockCarat && (
        <fieldset>
          <legend className="label">Carat weight</legend>
          {f.carat && <input type="hidden" name="carat" value={f.carat} />}
          <div className="flex flex-wrap gap-1.5">
            {bands.map((b) => {
              const on = f.carat === b.key;
              return (
                <Link
                  key={b.key}
                  href={href({ carat: on ? undefined : b.key, carat_min: undefined, carat_max: undefined, page: undefined })}
                  aria-pressed={on}
                  className={"rounded-full border px-3 py-1.5 text-[12.5px] tnum transition-colors " + (on ? "border-goldl/60 bg-goldl/10 text-white" : "border-white/10 bg-white/[0.02] text-white/75 hover:border-white/25 hover:text-white")}
                >
                  {b.label} <span className="text-white/40">{b.count}</span>
                </Link>
              );
            })}
          </div>
          <details className="mt-2.5" open={custom}>
            <summary className="cursor-pointer text-[12.5px] text-white/55 hover:text-white">Custom range</summary>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <div><label className="label" htmlFor="carat_min">From</label><input id="carat_min" name="carat_min" type="number" step="0.01" min="0" defaultValue={custom ? f.caratMin ?? "" : ""} className="field h-10 tnum" /></div>
              <div><label className="label" htmlFor="carat_max">To</label><input id="carat_max" name="carat_max" type="number" step="0.01" min="0" defaultValue={custom ? f.caratMax ?? "" : ""} className="field h-10 tnum" /></div>
            </div>
          </details>
        </fieldset>
      )}
      {!lockType && (
        <div><label className="label" htmlFor="type">Type</label><select id="type" name="type" defaultValue={f.type ?? ""} className="field h-10">
          <option value="">All</option>{ALLOWED.gemstone_type.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
      )}
      {!lockColor && (
        <div><label className="label" htmlFor="color">Color</label><select id="color" name="color" defaultValue={f.color ?? ""} className="field h-10">
          <option value="">Any</option>{colors.map((c) => <option key={c.key} value={c.key}>{c.label} ({c.count})</option>)}</select></div>
      )}
      <div><label className="label" htmlFor="treatment">Treatment</label><select id="treatment" name="treatment" defaultValue={f.treatment ?? ""} className="field h-10">
        <option value="">Any</option>{ALLOWED.treatment.map((t) => <option key={t} value={t}>{treatmentLabel[t]}</option>)}</select></div>
      <div><label className="label" htmlFor="origin">Origin</label><input id="origin" name="origin" defaultValue={f.origin ?? ""} placeholder="e.g. Sri Lanka" className="field h-10" /></div>
      <label className="flex items-center gap-2"><input type="checkbox" name="certified" value="1" defaultChecked={!!f.certified} /> Certificate attached</label>
      <label className="flex items-center gap-2"><input type="checkbox" name="available" value="1" defaultChecked={!!f.available} /> Available now</label>
      <label className="flex items-center gap-2"><input type="checkbox" name="video" value="1" defaultChecked={!!f.video} /> With video</label>
      {f.sort && f.sort !== "newest" && <input type="hidden" name="sort" value={f.sort} />}
      <div className="flex gap-2"><button type="submit" className="btn-primary btn-sm">Apply filters</button><Link href={basePath} className="btn-quiet btn-sm">Reset</Link></div>
    </form>
  );
}
