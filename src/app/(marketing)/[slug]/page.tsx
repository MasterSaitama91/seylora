import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ColorPage } from "@/components/marketing/ColorPage";
import { FacetPage } from "@/components/marketing/FacetPage";
import { colorPageBySlug } from "@/content/colors";
import { facetPageBySlug } from "@/content/facets";
import { colorStats, facetScope, stoneStats } from "@/lib/nav";
import { brand } from "@/config/brand";

export const dynamic = "force-dynamic";

type Props = { params: { slug: string }; searchParams: Record<string, string | string[] | undefined> };

/** Top-level content pages that are not their own route: sapphire colors (/blue-sapphire), shapes (/oval-sapphire) and carat weights (/2-carat-sapphire). */
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const color = colorPageBySlug(params.slug);
  const facet = color ? undefined : facetPageBySlug(params.slug);
  const page = color ?? facet;
  if (!page) return {};
  const filtered = Object.keys(searchParams).length > 0;
  const stats = await (color ? colorStats(color.key) : stoneStats(facetScope(facet!))).catch(() => null);
  const noindex = filtered || !stats || stats.count === 0;
  return {
    title: page.metaTitle,
    description: page.description,
    alternates: { canonical: `/${page.slug}` },
    robots: noindex ? { index: false, follow: true } : undefined,
    openGraph: { title: `${page.metaTitle} · ${brand.name}`, description: page.description, url: `${brand.domain}/${page.slug}` },
  };
}

export default async function Page({ params, searchParams }: Props) {
  const color = colorPageBySlug(params.slug);
  if (color) return <ColorPage page={color} searchParams={searchParams} />;
  const facet = facetPageBySlug(params.slug);
  if (facet) return <FacetPage page={facet} searchParams={searchParams} />;
  notFound();
}
