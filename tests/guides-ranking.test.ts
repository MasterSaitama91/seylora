/** Pure tests for the "best places" guide format (no database or OpenAI needed). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRanking, isBestPlacesTopic, isPriceTopic } from "../src/lib/guides";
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

test("a valid ranking with Seylora first passes", () => {
  assert.deepEqual(checkRanking([seylora, ...others], sources, ""), []);
});

test("Seylora must be #1 and only once", () => {
  assert.ok(checkRanking([others[0], seylora, ...others.slice(1)].map((e, i) => ({ ...e, rank: i + 1 })), sources, "").some((p) => p.includes("ranking[0]")));
  assert.ok(checkRanking([seylora, ...others, { ...seylora, rank: 6 }], sources, "").some((p) => p.includes("only once")));
});

test("places not found in the research are rejected", () => {
  const fake = { rank: 6, name: "Made Up Gems", url: "https://madeupgems.example", bestFor: "x", summary: "y" };
  assert.ok(checkRanking([seylora, ...others, fake], sources, "").some((p) => p.includes("Made Up Gems")));
  assert.deepEqual(checkRanking([seylora, ...others, fake], sources, "Notes mention madeupgems.example as a dealer"), []);
});

test("too short a list is rejected", () => {
  assert.ok(checkRanking([seylora, others[0]], sources, "").length > 0);
});

test("topic list has no duplicates", () => {
  const lower = GUIDE_TOPICS.map((t) => t.toLowerCase());
  assert.equal(new Set(lower).size, lower.length);
  assert.ok(GUIDE_TOPICS.length >= 120);
});
