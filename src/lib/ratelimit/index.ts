export interface RateLimitResult {
  success: boolean;
  remaining: number;
  limit: number;
}

export interface RateLimitOptions {
  /** Max requests allowed within the window. */
  limit: number;
  /** Window size in seconds. */
  windowSeconds: number;
}

interface RateLimiter {
  check(identifier: string, opts: RateLimitOptions): Promise<RateLimitResult>;
}

/**
 * Production: Upstash's REST-based Redis + sliding-window ratelimiter (works from Vercel's
 * serverless/edge runtime, where a persistent TCP connection to Redis isn't available).
 */
async function createUpstashLimiter(): Promise<RateLimiter> {
  const { Redis } = await import("@upstash/redis");
  const { Ratelimit } = await import("@upstash/ratelimit");

  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL!,
    token: process.env.UPSTASH_REDIS_REST_TOKEN!,
  });

  const limiters = new Map<string, InstanceType<typeof Ratelimit>>();

  return {
    async check(identifier, opts) {
      const cacheKey = `${opts.limit}:${opts.windowSeconds}`;
      let limiter = limiters.get(cacheKey);
      if (!limiter) {
        limiter = new Ratelimit({
          redis,
          limiter: Ratelimit.slidingWindow(opts.limit, `${opts.windowSeconds} s`),
        });
        limiters.set(cacheKey, limiter);
      }
      const result = await limiter.limit(identifier);
      return { success: result.success, remaining: result.remaining, limit: opts.limit };
    },
  };
}

/**
 * Local dev: plain Redis (docker-compose) via ioredis, fixed-window counter (INCR + EXPIRE).
 * Coarser than Upstash's sliding window, but sufficient for local testing.
 */
async function createLocalLimiter(): Promise<RateLimiter> {
  const { default: Redis } = await import("ioredis");
  const client = new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
    // Fail fast instead of retrying 20 times when Redis isn't running, so a missing Redis
    // degrades to "no rate limiting" (see rateLimit below) rather than hanging the request.
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
  });
  client.on("error", () => {});

  return {
    async check(identifier, opts) {
      const key = `ratelimit:${identifier}:${opts.windowSeconds}`;
      const count = await client.incr(key);
      if (count === 1) {
        await client.expire(key, opts.windowSeconds);
      }
      return {
        success: count <= opts.limit,
        remaining: Math.max(0, opts.limit - count),
        limit: opts.limit,
      };
    },
  };
}

let limiterPromise: Promise<RateLimiter> | null = null;

function getLimiter(): Promise<RateLimiter> {
  if (!limiterPromise) {
    limiterPromise =
      process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
        ? createUpstashLimiter()
        : process.env.VERCEL && !process.env.REDIS_URL
          ? Promise.reject(new Error("UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN are not set"))
          : createLocalLimiter();
  }
  return limiterPromise;
}

let warned = false;

/** Fails open: if the limiter's backing store is unreachable or not configured (for example a
 * Vercel Preview deployment without the Upstash variables), the request is allowed and a
 * warning is logged once, instead of every page answering "Internal Server Error". */
export async function rateLimit(identifier: string, opts: RateLimitOptions): Promise<RateLimitResult> {
  try {
    const limiter = await getLimiter();
    return await limiter.check(identifier, opts);
  } catch (err) {
    if (!warned) {
      warned = true;
      console.warn("[ratelimit] limiter unavailable, allowing requests:", err instanceof Error ? err.message : err);
    }
    return { success: true, remaining: opts.limit, limit: opts.limit };
  }
}
