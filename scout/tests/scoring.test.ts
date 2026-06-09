import assert from "node:assert/strict";
import { test } from "node:test";
import {
  SEGMENT1_RUBRIC,
  SEGMENT2_RUBRIC,
} from "../src/lib/scoring/rubrics";
import {
  scoreForSegment,
  scoreSegment1,
  scoreSegment2,
} from "../src/lib/scoring/score";

test("rubric weights sum to 100 for both segments", () => {
  const sum = (r: readonly { weight: number }[]) =>
    r.reduce((a, c) => a + c.weight, 0);
  assert.equal(sum(SEGMENT1_RUBRIC), 100);
  assert.equal(sum(SEGMENT2_RUBRIC), 100);
});

test("segment 1: known signals produce expected total and subscores", () => {
  const result = scoreSegment1({
    license_status: 1,
    tenure: 0.5,
    designations: 0.5,
    geography: 1,
    clean_record: 1,
  });
  // 25 + 10 + 10 + 15 + 20
  assert.equal(result.total, 80);
  assert.equal(result.version, "s1-v1");
  assert.equal(result.subscores["license_status"], 25);
  assert.equal(result.subscores["tenure"], 10);
});

test("segment 2: known signals produce expected total", () => {
  const result = scoreSegment2({
    quota_role: 1,
    tenure: 1,
    progression: 1,
    adjacent_license: 1,
    active_seeker: 1,
  });
  assert.equal(result.total, 100);
  assert.equal(result.version, "s2-v1");
});

test("missing signals default to zero", () => {
  const result = scoreSegment1({ license_status: 1 });
  assert.equal(result.total, 25);
  assert.equal(result.subscores["designations"], 0);
});

test("out-of-range signals are clamped to 0..1", () => {
  const result = scoreSegment1({ license_status: 5, tenure: -3 });
  assert.equal(result.subscores["license_status"], 25);
  assert.equal(result.subscores["tenure"], 0);
});

test("EEOC guard: non-allowlisted signal keys throw", () => {
  assert.throws(() => scoreSegment1({ age: 0.5 }), /allowlist/);
  assert.throws(() => scoreSegment1({ zip_code: 1 }), /allowlist/);
  assert.throws(() => scoreSegment2({ alma_mater: 1 }), /allowlist/);
  // Segment rubrics are never shared: seg2 keys must not score in seg1.
  assert.throws(() => scoreSegment1({ quota_role: 1 }), /allowlist/);
});

test("scoreForSegment dispatches to the right rubric", () => {
  assert.equal(scoreForSegment(1, {}).version, "s1-v1");
  assert.equal(scoreForSegment(2, {}).version, "s2-v1");
});
