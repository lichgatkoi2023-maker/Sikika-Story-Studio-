/**
 * In-memory attempt throttling for credential checks.
 *
 * Wrong passwords and wrong newsroom codes are counted per bucket. The first
 * few attempts are free so a genuine typo is not punished; after that the
 * caller is held back for a delay that doubles each time, up to a cap. The
 * counters live in process memory only — they hold no secret, and a restart
 * clears them.
 */

type Bucket = {
  failures: number;
  blockedUntil: number;
  lastFailureAt: number;
};

const globalRef = globalThis as unknown as {
  __sikikaRateLimits: Map<string, Bucket> | undefined;
};

const FREE_ATTEMPTS = 3;
const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 30_000;
const RESET_AFTER_MS = 15 * 60 * 1000;

function buckets(): Map<string, Bucket> {
  if (!globalRef.__sikikaRateLimits) {
    globalRef.__sikikaRateLimits = new Map();
  }
  return globalRef.__sikikaRateLimits;
}

export type RateLimitStatus = { allowed: boolean; retryAfterMs: number };

export function rateLimitStatus(bucket: string): RateLimitStatus {
  const now = Date.now();
  const entry = buckets().get(bucket);
  if (!entry) return { allowed: true, retryAfterMs: 0 };
  if (now - entry.lastFailureAt > RESET_AFTER_MS) {
    buckets().delete(bucket);
    return { allowed: true, retryAfterMs: 0 };
  }
  if (entry.blockedUntil > now) {
    return { allowed: false, retryAfterMs: entry.blockedUntil - now };
  }
  return { allowed: true, retryAfterMs: 0 };
}

export function recordFailure(bucket: string): { retryAfterMs: number } {
  const now = Date.now();
  const entry = buckets().get(bucket) ?? {
    failures: 0,
    blockedUntil: 0,
    lastFailureAt: now,
  };
  entry.failures += 1;
  entry.lastFailureAt = now;
  const over = entry.failures - FREE_ATTEMPTS;
  const delay =
    over <= 0 ? 0 : Math.min(BASE_DELAY_MS * 2 ** (over - 1), MAX_DELAY_MS);
  entry.blockedUntil = now + delay;
  buckets().set(bucket, entry);
  return { retryAfterMs: delay };
}

export function recordSuccess(bucket: string): void {
  buckets().delete(bucket);
}

/** Whole seconds a caller should wait, rounded up, minimum 1. */
export function retryAfterSeconds(retryAfterMs: number): number {
  return Math.max(1, Math.ceil(retryAfterMs / 1000));
}
