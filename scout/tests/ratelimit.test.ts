import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { rateLimit, resetRateLimits } from "../src/lib/ratelimit";

beforeEach(() => resetRateLimits());

test("allows up to capacity, then blocks", () => {
  const opts = { capacity: 2, refillPerSec: 1 };
  const t0 = 1_000_000;
  assert.equal(rateLimit("k", opts, t0).ok, true);
  assert.equal(rateLimit("k", opts, t0).ok, true);
  const blocked = rateLimit("k", opts, t0);
  assert.equal(blocked.ok, false);
  assert.ok(blocked.retryAfterSec >= 1);
});

test("refills over time", () => {
  const opts = { capacity: 2, refillPerSec: 1 };
  const t0 = 1_000_000;
  rateLimit("k", opts, t0);
  rateLimit("k", opts, t0);
  assert.equal(rateLimit("k", opts, t0).ok, false);
  assert.equal(rateLimit("k", opts, t0 + 1500).ok, true); // 1.5 tokens back
});

test("keys are isolated from each other", () => {
  const opts = { capacity: 1, refillPerSec: 1 };
  const t0 = 1_000_000;
  assert.equal(rateLimit("a", opts, t0).ok, true);
  assert.equal(rateLimit("a", opts, t0).ok, false);
  assert.equal(rateLimit("b", opts, t0).ok, true);
});
