import Link from "next/link";
import { notFound } from "next/navigation";
import { MarketingShell } from "./Shell";
import { breadcrumbLd } from "./Editorial";
import { Gallery } from "./Gallery";
import { ReserveButton } from "@/components/app/ReserveButton";
import { getGemBySlug, cap, treatmentLabel, availabilityLabel, gemTitle } from "@/lib/catalog";
import { publishedAeo } from "@/lib/aeo";
import { getSessionUser } from "@/lib/auth";
import { priceForRetailer } from "@/lib/pricing";
import { formatUsd } from "@/lib/money";
import { feedStaleness, getSettings } from "@/lib/settings";
import { mediaUrl } from "@/lib/serialize";
import { brand } from "@/config/brand";
import { ViewBeacon } from "./ViewBeacon";

export async function GemDetail({ slug, category }: { slug: string; category: "sapphires" | "rubies" }) {
  const gem = await getGemBySlug(slug);
  if (!gem) notFound();
  const user = await getSessionUser();
  const isRetailer = !!user && user.role === "RETAILER" && user.orgStatus === "APPROVED";
  const canSeePrice = !!user && (user.role === "SUPERADMIN" || isRetailer);
  const price = canSeePrice ? await priceForRetailer(gem, isRetailer ? user!.orgId : null) : null;
  const settings = await getSettings();
  const lastSync = gem.supplier.feeds[0]?.lastSuccessAt ?? gem.lastSyncedAt ?? null;
  const st = feedStaleness(lastSync, settings);
  const aeo = await publishedAeo(gem.id).catch(() => null);
  const photos = gem.media.filter((m) => m.kind === "PHOTO" && m.status === "APPROVED").sort((a, b) => a.slot - b.slot);
  const video = gem.media.find((m) => m.kind === "VIDEO" && m.status === "APPROVED");
  const title = gemTitle(gem);
  const sellable = gem.availabilityState === "AVAILABLE" && st.level !== "STALE";
  const catLabel = category === "rubies" ? "Rubies" : "Sapphires";

  const ld = [
    breadcrumbLd([{ name: "Home", url: brand.domain }, { name: catLabel, url: `${brand.domain}/${category}` }, { name: title, url: `${brand.domain}/${category}/${gem.slug}` }]),
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: title,
      sku: gem.publicId,
      image: photos.map((p) => `${brand.domain}${mediaUrl(p)}`),
      description: gem.description ?? undefined,
      additionalProperty: [
        { "@type": "PropertyValue", name: "Carat weight", value: gem.caratWeight ? Number(gem.caratWeight) : undefined },
        { "@type": "PropertyValue", name: "Treatment", value: treatmentLabel[gem.treatment] },
        { "@type": "PropertyValue", name: "Origin (supplier-declared)", value: gem.originCountry ?? undefined },
      ],
    },
  ];

  const specs: [string, React.ReactNode][] = [
    ["Weight", <span key="w" className="tnum">{gem.caratWeight ? Number(gem.caratWeight).toFixed(3).replace(/0$/, "") : "?"} ct</span>],
    ["Dimensions", gem.lengthMm ? <span key="d" className="tnum">{Number(gem.lengthMm).toFixed(2)} × {Number(gem.widthMm ?? 0).toFixed(2)} × {Number(gem.depthMm ?? 0).toFixed(2)} mm</span> : "Not stated"],
    ["Shape", cap(gem.shape)],
    ["Color", colorLine(gem)],
    ["Clarity", gem.clarity ?? "Not stated"],
    ["Transparency", cap(gem.transparency) || "Not stated"],
    ["Cut quality", cap(gem.cutQuality) || "Not stated"],
    ["Species / variety", `${gem.species ?? "corundum"} / ${gem.variety ?? gem.gemstoneType}`],
  ];

  return (
    <MarketingShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <ViewBeacon id={gem.publicId} />
      <div className="max-w-marketing mx-auto px-5 lg:px-8 pt-8 pb-16">
        <nav aria-label="Breadcrumb" className="text-[13px] text-slate mb-6">
          <Link href="/" className="hover:text-goldl">Home</Link> / <Link href={`/${category}`} className="hover:text-goldl">{catLabel}</Link> / <span className="text-ink">{title}</span>
        </nav>
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7"><Gallery photos={photos.map((p) => ({ src: mediaUrl(p), alt: `${title}, view ${p.slot}` }))} video={video ? mediaUrl(video) : null} /></div>

          {/* Purchase panel */}
          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-24 panel p-6">
              <p className="text-[13px] text-slate">Listing {gem.publicId}</p>
              <h1 className="font-display font-medium text-[30px] leading-tight mt-1">{title}</h1>
              <div className="mt-4 flex items-center gap-2 flex-wrap">
                <span className={sellable ? "status-ok" : "status-neutral"}>{sellable ? "Available to reserve" : availabilityLabel[gem.availabilityState] === "Available" ? "Reservation paused" : availabilityLabel[gem.availabilityState]}</span>
              </div>
              {st.level === "STALE" && <p className="mt-3 text-[13px] text-danger">Availability is being re-confirmed with the supplier, so reservations are paused for now.</p>}

              <div className="mt-6 hairline pt-5">
                {price ? (
                  <>
                    <div className="flex items-baseline gap-2"><span className="tnum text-[34px] font-medium">{formatUsd(price.sellPriceUsd)}</span><span className="text-slate text-[14px]">USD per stone</span></div>
                    <p className="text-[13px] text-slate mt-1">Your account price, locked when you reserve. Shipping, insurance and duties are quoted separately.</p>
                  </>
                ) : (
                  <p className="text-[15px] text-slate">Trade price is shown to approved retail accounts. <Link href="/login" className="text-sapphire underline underline-offset-2">Sign in</Link> or <Link href="/apply/retailer" className="text-sapphire underline underline-offset-2">apply for access</Link>.</p>
                )}
              </div>

              <div className="mt-6">
                {isRetailer ? <ReserveButton gemstoneId={gem.publicId} disabled={!sellable} /> : !user ? <Link href="/apply/retailer" className="btn-primary w-full">Become a retail partner</Link> : null}
                {isRetailer && <p className="text-[13px] text-slate mt-3">Reserving locks this stone for your account immediately. The supplier confirms within {Math.round(settings.holdTtlMinutes / 60)} hours, then you can place the order.</p>}
              </div>

              <dl className="mt-6 hairline pt-5 text-[14px] space-y-2.5">
                <Row k="Treatment"><span>{treatmentLabel[gem.treatment]}</span> <Ev ok={!!gem.certificateUrl} /></Row>
                <Row k="Origin"><span>{gem.originCountry ?? "Not stated"}{gem.originRegion ? `, ${gem.originRegion}` : ""}</span> <Ev ok={gem.originEvidence === "LAB_DOCUMENTED"} /></Row>
                <Row k="Certificate">{gem.certificationLab ? <>{gem.certificationLab} {gem.certificateNumber} {gem.certificateUrl && <a href={gem.certificateUrl} className="text-sapphire underline underline-offset-2" rel="noopener" target="_blank">View report</a>}</> : "None attached"}</Row>
                <Row k="Quantity"><span className="tnum">{gem.quantity}</span></Row>
              </dl>
            </div>
          </div>
        </div>

        <div className="mt-14 grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="font-display font-medium text-[26px]">Specifications</h2>
            <dl className="mt-4 panel divide-y divide-rule text-[15px]">
              {specs.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[160px_1fr] gap-3 px-4 py-3"><dt className="text-slate">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
            {aeo && (
            <div className="mt-10">
              <h2 className="font-display font-medium text-[26px]">About this stone</h2>
              <p className="mt-3 text-[16px] leading-relaxed text-ink/85 max-w-prose">{aeo.intro}</p>
              <h2 className="mt-8 font-display font-medium text-[26px]">Questions about this stone</h2>
              <div className="mt-3 grid gap-5 max-w-prose">
                {aeo.faqs.map((f) => (
                  <div key={f.q}>
                    <h3 className="text-[16px] font-semibold text-white">{f.q}</h3>
                    <p className="mt-1.5 text-[15.5px] leading-relaxed text-ink/80">{f.a}</p>
                  </div>
                ))}
              </div>
              <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: aeo.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }) }} />
            </div>
          )}
          {gem.description && (
              <div className="mt-8">
                <h2 className="font-display font-medium text-[26px]">Supplier's description</h2>
                <p className="mt-3 text-[16px] leading-relaxed text-ink/85 max-w-prose whitespace-pre-line">{gem.description}</p>
              </div>
            )}
            {gem.treatmentDetails && (
              <div className="mt-8">
                <h2 className="font-display font-medium text-[26px]">Treatment details</h2>
                <p className="mt-3 text-[16px] leading-relaxed text-ink/85 max-w-prose">{gem.treatmentDetails}</p>
              </div>
            )}
          </div>
          <aside className="lg:col-span-5">
            <details className="panel p-5" open>
            <summary className="cursor-pointer font-semibold text-[16px]">Buying this stone</summary>
            <ul className="mt-3 text-[14px] leading-relaxed text-slate space-y-2 list-disc pl-5">
              <li>Treatment and origin are as stated by the supplier{gem.certificateUrl ? ", and the laboratory report is linked above." : ". If you need a laboratory report, ask before you reserve."}</li>
              <li>Approved retailers can reserve online. The supplier then confirms the stone is in hand before the order goes ahead.</li>
              <li>Questions about this stone? <Link href={"/contact?topic=retailer&stone=" + gem.publicId} className="text-sapphire underline underline-offset-2">Ask the team</Link> and quote listing {gem.publicId}.</li>
            </ul>
          </details>
            <details className="panel p-5 mt-4">
              <summary className="cursor-pointer font-semibold text-[16px]">Fulfillment and inspection</summary>
              <p className="mt-3 text-[14px] leading-relaxed text-slate">After the supplier confirms a reservation you can place the order. Shipping, insurance, import duties and inspection terms are agreed per order and disclosed before payment. See the <Link href="/policies/fulfillment" className="text-sapphire underline underline-offset-2">logistics and inspection policy</Link>.</p>
            </details>
          </aside>
        </div>
      </div>
    </MarketingShell>
  );
}

function colorLine(g: { color: string | null; colorDescription: string | null; variety: string | null }) {
  const base = g.color ? cap(g.color) : (g.variety ?? "").replace(/\s*sapph\w*$/i, "").replace(/\s+colou?r\b/i, "").trim();
  const raw = (g.colorDescription ?? "").trim();
  const tone = /^gemstone_/i.test(raw) ? raw.replace(/^gemstone_/i, "").replace(/_/g, " ").trim() + " tone" : raw;
  return ([base, tone].filter(Boolean).join(", ") || "Not stated").replace(/colour/gi, (m) => (m[0] === "C" ? "Color" : "color"));
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return <div className="grid grid-cols-[100px_1fr] gap-2"><dt className="text-slate">{k}</dt><dd className="flex flex-wrap items-center gap-2">{children}</dd></div>;
}
function Ev({ ok }: { ok: boolean }) {
  return <span className={ok ? "status-info" : "status-neutral"}>{ok ? "lab documented" : "supplier-reported"}</span>;
}
