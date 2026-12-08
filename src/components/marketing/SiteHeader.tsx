import { Logo } from "@/components/ui/Logo";
import { getSessionUser, homeFor } from "@/lib/auth";
import { getNavData, type NavData } from "@/lib/nav";
import { MegaNav } from "./MegaNav";
import { SearchPalette } from "./SearchPalette";

const EMPTY: NavData = { sapphires: 0, rubies: 0, video: 0, unheated: 0, colors: [], shapes: [], carats: [] };

/** Fixed glass header with the mega menu (desktop), the drawer (mobile) and the site search palette. */
export async function SiteHeader() {
  const [user, data] = await Promise.all([getSessionUser(), getNavData().catch(() => EMPTY)]);
  return (
    <>
      <MegaNav logo={<Logo size={38} />} dashboardHref={user ? homeFor(user) : null} data={data} />
      <SearchPalette colors={data.colors} />
    </>
  );
}
