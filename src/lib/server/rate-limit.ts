/**
 * In-memory sliding-window rate limiter.
 *
 * Scope: one server instance. On serverless hosts each instance keeps its
 * own counts, so this is a best-effort brake on abuse rather than a global
 * guarantee. Memory is bounded by `maxKeys` (least-recently-used keys are
 * evicted first).
 */

export interface RateLimitPolicy {
  readonly limit: number;
  readonly windowMs: number;
  readonly maxKeys: number;
}

export type RateLimitDecision =
  | { readonly allowed: true; readonly remaining: number }
  | { readonly allowed: false; readonly retryAfterMs: number };

export interface RateLimiter {
  consume(key: string, nowMs: number): RateLimitDecision;
}

export class SlidingWindowRateLimiter implements RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly policy: RateLimitPolicy) {
    if (policy.limit < 1 || policy.windowMs <= 0 || policy.maxKeys < 1) {
      throw new Error("Invalid rate limit policy");
    }
  }

  consume(key: string, nowMs: number): RateLimitDecision {
    const windowStart = nowMs - this.policy.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((t) => t > windowStart);

    // Re-insert so Map iteration order tracks recency (LRU eviction below).
    this.hits.delete(key);

    if (recent.length >= this.policy.limit) {
      this.hits.set(key, recent);
      const oldest = recent[0] ?? nowMs;
      return { allowed: false, retryAfterMs: Math.max(0, oldest + this.policy.windowMs - nowMs) };
    }

    recent.push(nowMs);
    this.hits.set(key, recent);
    this.evictOverflow();
    return { allowed: true, remaining: this.policy.limit - recent.length };
  }

  get size(): number {
    return this.hits.size;
  }

  private evictOverflow(): void {
    while (this.hits.size > this.policy.maxKeys) {
      const oldestKey = this.hits.keys().next().value;
      if (oldestKey === undefined) return;
      this.hits.delete(oldestKey);
    }
  }
}
