import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

type RateLimitResult =
  | { allowed: true; retryAfterSeconds: 0; unavailable?: false }
  | { allowed: false; retryAfterSeconds: number; unavailable?: false }
  | { allowed: false; retryAfterSeconds: 0; unavailable: true };

const limiters = new Map<string, Ratelimit>();
let redis: Redis | undefined;

function getRedis() {
  if (redis) return redis;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Upstash Redis is not configured.");

  redis = new Redis({ url, token });
  return redis;
}

function getLimiter(limit: number, windowMs: number) {
  const key = `${limit}:${windowMs}`;
  const existing = limiters.get(key);
  if (existing) return existing;

  const window: `${number} h` | `${number} m` = windowMs % 3_600_000 === 0
    ? `${windowMs / 3_600_000} h`
    : `${windowMs / 60_000} m`;
  const limiter = new Ratelimit({
    redis: getRedis(),
    limiter: Ratelimit.slidingWindow(limit, window),
    prefix: `unimate:rate-limit:${key}`,
  });
  limiters.set(key, limiter);
  return limiter;
}

export async function consumeRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  try {
    const result = await getLimiter(limit, windowMs).limit(key);
    return result.success
      ? { allowed: true, retryAfterSeconds: 0 }
      : {
          allowed: false,
          retryAfterSeconds: Math.max(1, Math.ceil((result.reset - Date.now()) / 1000)),
        };
  } catch {
    // Fail closed without logging connection details, identifiers, or credentials.
    console.error("Rate limiting service is unavailable.");
    return { allowed: false, retryAfterSeconds: 0, unavailable: true };
  }
}
