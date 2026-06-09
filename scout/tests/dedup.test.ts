import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dedupe,
  dedupKeysFor,
  normalizeLinkedInUrl,
} from "../src/lib/dedup";

const base = {
  normalizedName: "john smith",
  city: "Tampa",
  state: "FL",
  crdNumber: undefined,
  nmlsId: undefined,
  npn: undefined,
  flLicenseNumbers: [] as string[],
  profileUrl: undefined,
};

test("strong identifiers produce strong keys", () => {
  const keys = dedupKeysFor({
    ...base,
    npn: "123",
    crdNumber: "456",
    flLicenseNumbers: ["W1", "W2"],
  });
  assert.deepEqual(keys, ["npn:123", "crd:456", "fl:W1", "fl:W2"]);
});

test("name+geo fallback only when no strong id exists", () => {
  const fallback = dedupKeysFor(base);
  assert.deepEqual(fallback, ["ng:john smith|tampa|fl"]);

  const strong = dedupKeysFor({ ...base, npn: "999" });
  assert.ok(!strong.some((k) => k.startsWith("ng:")));
});

test("linkedin profile URL becomes a strong key", () => {
  const keys = dedupKeysFor({
    ...base,
    profileUrl: "https://www.LinkedIn.com/in/John-Smith/?utm=x",
  });
  assert.deepEqual(keys, ["li:https://linkedin.com/in/john-smith"]);
});

test("normalizeLinkedInUrl strips www, query, trailing slash, case", () => {
  assert.equal(
    normalizeLinkedInUrl("https://www.linkedin.com/in/Jane-Doe/?src=rec#x"),
    "https://linkedin.com/in/jane-doe"
  );
  assert.equal(
    normalizeLinkedInUrl("linkedin.com/in/jane-doe"),
    "https://linkedin.com/in/jane-doe"
  );
});

test("dedupe merges records sharing a strong id", () => {
  const a = { ...base, npn: "111", normalizedName: "john smith" };
  const b = { ...base, npn: "111", normalizedName: "jonathan smith" };
  const { unique, duplicates } = dedupe([a, b]);
  assert.equal(unique.length, 1);
  assert.equal(duplicates.length, 1);
  assert.equal(duplicates[0]?.matchedKey, "npn:111");
});

test("dedupe does NOT merge same name+geo when strong ids differ", () => {
  const a = { ...base, npn: "111" };
  const b = { ...base, npn: "222" };
  const { unique } = dedupe([a, b]);
  assert.equal(unique.length, 2);
});

test("dedupe merges on name+geo fallback when neither has ids", () => {
  const { unique } = dedupe([{ ...base }, { ...base }]);
  assert.equal(unique.length, 1);
});
