import { test } from "node:test";
import assert from "node:assert/strict";
import Decimal from "decimal.js";
import { applyMarkup, DEFAULT_MARKUP_PCT } from "../src/lib/pricing";

test("35% markup on supplier price, half-up to cents", () => {
  assert.equal(applyMarkup(1000, DEFAULT_MARKUP_PCT).toFixed(2), "1350.00");
  assert.equal(applyMarkup("3400.00", DEFAULT_MARKUP_PCT).toFixed(2), "4590.00");
  assert.equal(applyMarkup("0.01", DEFAULT_MARKUP_PCT).toFixed(2), "0.01");
  assert.equal(applyMarkup("1234.57", new Decimal("32.5")).toFixed(2), "1635.81"); // 1635.80525 -> half up
});

test("markup is on cost, not margin: 35% markup ≈ 25.93% gross margin", () => {
  const sell = applyMarkup(1000, DEFAULT_MARKUP_PCT);
  const margin = sell.minus(1000).div(sell).mul(100);
  assert.equal(margin.toFixed(2), "25.93");
});
