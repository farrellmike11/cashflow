// In-memory token-bucket rate limiter. Single-process local-first app, so a
// Map is the right tool; swap for Redis if Scout ever runs multi-instance.

type Bucket = { tokens: number; updatedAt: number };

export type RateLimitOptions = {
  capacity: number; // burst size
  refillPerSec: number; // sustained rate
};

export type RateLimitResult = { ok: boolean; retryAfterSec: number };

const MAX_BUCKETS = 5000;

const globalForRl = globalThis as unknown as {
  __scoutRateBuckets?: Map<string, Bucket>;
};

function buckets(): Map<string, Bucket> {
  return (globalForRl.__scoutRateBuckets ??= new Map());
}

export function rateLimit(
  key: string,
  opts: RateLimitOptions = { capacity: 30, refillPerSec: 2 },
  now: number = Date.now()
): RateLimitResult {
  const map = buckets();
  if (map.size > MAX_BUCKETS && !map.has(key)) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }

  const bucket = map.get(key) ?? { tokens: opts.capacity, updatedAt: now };
  const elapsedSec = Math.max(0, (now - bucket.updatedAt) / 1000);
  const tokens = Math.min(
    opts.capacity,
    bucket.tokens + elapsedSec * opts.refillPerSec
  );

  if (tokens < 1) {
    map.set(key, { tokens, updatedAt: now });
    return { ok: false, retryAfterSec: Math.ceil((1 - tokens) / opts.refillPerSec) };
  }

  map.set(key, { tokens: tokens - 1, updatedAt: now });
  return { ok: true, retryAfterSec: 0 };
}

/** Test helper — clears all buckets. */
export function resetRateLimits(): void {
  buckets().clear();
}
