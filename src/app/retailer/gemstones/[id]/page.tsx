import { redirect } from "next/navigation";
import { db } from "@/lib/db";
export default async function Page({ params }: { params: { id: string } }) {
  const g = await db.gemstone.findFirst({ where: { OR: [{ publicId: params.id }, { slug: params.id }] } });
  if (!g) redirect("/retailer");
  redirect(`/${g.gemstoneType === "ruby" ? "rubies" : "sapphires"}/${g.slug}`);
}
