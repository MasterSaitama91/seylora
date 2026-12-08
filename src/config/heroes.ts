// Higgsfield-generated hero art (WebP, under 100 KB; "-m" files are the 900px mobile crops).
const byPath: Record<string, string> = {
  "/": "home-sapphire",
  "/sapphires": "sapphire-parcel",
  "/ceylon-sapphires": "sapphire-spectrum",
  "/unheated-sapphires": "rough-to-cut",
  "/wholesale-sapphires": "sapphire-parcel",
  "/sapphire-supplier-sri-lanka": "sapphire-spectrum",
  "/rubies": "ruby",
  "/wholesale-rubies": "ruby",
  "/ruby-supplier-sri-lanka": "ruby",
  "/sri-lankan-gemstones": "sapphire-spectrum",
  "/sapphire-supply-chain-sri-lanka": "gem-mining",
  "/for-suppliers": "gem-mining",
  "/apply/supplier": "gem-mining",
  "/for-retailers": "jeweler-bench",
  "/apply/retailer": "jeweler-bench",
  "/gemstone-wholesale-supplier": "jeweler-bench",
  "/gemstone-supplier": "rough-to-cut",
  "/nivoda-alternative": "sapphire-parcel",
  "/gemstone-api": "api-network",
  "/learn": "rough-to-cut",
};

export function heroFor(path: string): string {
  if (byPath[path]) return byPath[path];
  if (path.startsWith("/rubies")) return "ruby";
  if (path.startsWith("/sapphires")) return "sapphire-parcel";
  if (path.startsWith("/learn")) return "rough-to-cut";
  if (path.startsWith("/policies")) return "sapphire-spectrum";
  return "home-sapphire";
}

export const heroSrc = (name: string) => "/hero/" + name + ".webp";
export const heroSrcMobile = (name: string) => "/hero/" + name + "-m.webp";
