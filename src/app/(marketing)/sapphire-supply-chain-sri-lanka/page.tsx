import type { Metadata } from "next";
import { LandingPage } from "@/components/marketing/LandingPage";
import { landingBySlug } from "@/content/landings";
import { brand } from "@/config/brand";

export const dynamic = "force-dynamic";
const landing = landingBySlug("sapphire-supply-chain-sri-lanka")!;

export function generateMetadata({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }): Metadata {
  const filtered = Object.keys(searchParams).length > 0;
  return { title: landing.metaTitle, description: landing.description, alternates: { canonical: "/sapphire-supply-chain-sri-lanka" }, robots: filtered ? { index: false, follow: true } : undefined, openGraph: { title: `${landing.metaTitle} · ${brand.name}`, description: landing.description } };
}

export default function Page({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  return <LandingPage landing={landing} searchParams={searchParams} />;
}
