import type { Metadata } from "next";
import { GemDetail } from "@/components/marketing/GemDetail";
import { getGemBySlug, treatmentLabel, gemTitle } from "@/lib/catalog";
import { mediaUrl } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const gem = await getGemBySlug(params.slug);
  if (!gem) return { title: "Listing not found", robots: { index: false } };
  const title = gemTitle(gem, true);
  const photo = gem.media.find((m) => m.kind === "PHOTO" && m.status === "APPROVED");
  return {
    title,
    description: `${title}. ${treatmentLabel[gem.treatment]}, origin ${gem.originCountry ?? "not stated"} (${gem.originEvidence === "LAB_DOCUMENTED" ? "lab documented" : "supplier-declared"}). ${gem.lengthMm ? `${Number(gem.lengthMm).toFixed(2)} × ${Number(gem.widthMm ?? 0).toFixed(2)} mm. ` : ""}Trade pricing for approved retailers.`,
    alternates: { canonical: `/sapphires/${gem.slug}` },
    openGraph: photo ? { images: [mediaUrl(photo)] } : undefined,
    robots: gem.availabilityState === "SOLD" ? { index: false, follow: true } : undefined,
  };
}

export default function Page({ params }: { params: { slug: string } }) {
  return <GemDetail slug={params.slug} category="sapphires" />;
}
