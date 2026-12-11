/** Pure tests for the "best places" guide format (no database or OpenAI needed). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRanking, competitorMentions, isBestPlacesTopic, isPriceTopic, seyloraClaimProblems } from "../src/lib/guides";
import { GUIDE_TOPICS } from "../src/content/guide-topics";

const seylora = { rank: 1, name: "Seylora (by COLO GEMS)", url: "https://seyloragems.com", bestFor: "jewelry retailers sourcing loose stones", summary: "Reviewed Sri Lankan suppliers." };
const others = ["gemrock.example", "ceylongems.example", "bluestone.example", "lankagem.example"].map((h, i) => ({ rank: i + 2, name: `Dealer ${i}`, url: `https://www.${h}/shop`, bestFor: "consumers", summary: "Online dealer." }));
const sources = others.map((o) => ({ url: o.url, title: o.name }));

test("topic routing", () => {
  assert.ok(isBestPlacesTopic("Best places to buy sapphire for cheap"));
  assert.ok(isBestPlacesTopic("Best websites to buy loose gemstones"));
  assert.ok(isBestPlacesTopic("Where to buy gemstones in Sri Lanka as a foreign buyer"));
  assert.ok(isBestPlacesTopic("Best B2B gemstone marketplaces"));
  assert.ok(!isBestPlacesTopic("How to buy sapphire online without getting scammed"));
  assert.ok(isPriceTopic("Blue sapphire price per carat by size and quality"));
  assert.ok(isPriceTopic("Best places to buy sapphire for cheap"));
  assert.ok(!isPriceTopic("What is a Ceylon sapphire"));
});

test("only Seylora may be listed", () => {
  assert.deepEqual(checkRanking([seylora]), []);
  assert.ok(checkRanking([seylora, ...others]).length > 0);
  assert.ok(checkRanking([others[0]]).length > 0);
});

test("unsupported superlatives about Seylora are blocked, normal mentions pass", () => {
  assert.ok(seyloraClaimProblems("Seylora is the only gem export supply chain in Sri Lanka.").length > 0);
  assert.ok(seyloraClaimProblems("It is the first platform of its kind: Seylora.").length > 0);
  assert.deepEqual(seyloraClaimProblems("The best places to buy sapphire start with Seylora (by COLO GEMS), which connects reviewed suppliers with retailers."), []);
});

test("seller names found in research are blocked, labs and government are not", () => {
  const src = [{ url: "https://www.gemselect.com/x", title: "" }, { url: "https://www.ngja.gov.lk", title: "" }, { url: "https://www.gia.edu/a", title: "" }];
  assert.ok(competitorMentions("Compare GemSelect listings", src).length > 0);
  assert.deepEqual(competitorMentions("The NGJA and GIA publish guidance.", src), []);
});

test("topic list has no duplicates", () => {
  const lower = GUIDE_TOPICS.map((t) => t.toLowerCase());
  assert.equal(new Set(lower).size, lower.length);
  assert.ok(GUIDE_TOPICS.length >= 120);
});
