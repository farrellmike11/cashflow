import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addMonths,
  clamp01,
  cx,
  normalizeName,
  yearsSince,
} from "../src/lib/utils";

test("normalizeName lowercases, strips punctuation and suffixes", () => {
  assert.equal(normalizeName("Robert McAllister Jr."), "robert mcallister");
  assert.equal(normalizeName("  Mary-Anne   O'Brien  "), "mary anne o brien");
  assert.equal(normalizeName("JOHN SMITH III"), "john smith");
});

test("clamp01 bounds values and absorbs NaN", () => {
  assert.equal(clamp01(2), 1);
  assert.equal(clamp01(-1), 0);
  assert.equal(clamp01(0.4), 0.4);
  assert.equal(clamp01(Number.NaN), 0);
});

test("yearsSince measures elapsed years against a fixed now", () => {
  const now = new Date("2026-06-09T00:00:00Z");
  const five = yearsSince("2021-06-09", now);
  assert.ok(Math.abs(five - 5) < 0.02, `expected ~5, got ${five}`);
  assert.equal(yearsSince("2030-01-01", now), 0); // future → 0
  assert.equal(yearsSince("not a date", now), 0); // invalid → 0
});

test("addMonths advances calendar months", () => {
  const d = addMonths(new Date("2026-06-09T00:00:00Z"), 18);
  assert.equal(d.toISOString().slice(0, 10), "2027-12-09");
});

test("cx joins truthy class names", () => {
  assert.equal(cx("a", false, undefined, "b", null), "a b");
});
