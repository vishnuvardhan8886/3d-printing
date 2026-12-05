/**
 * VIFORGE 3D — Production Sliding-Window Rate Limiter
 * Guards sensitive endpoints against brute-force attacks, scrapers, and abuse.
 */

interface RateLimitRecord {
  timestamps: number[];
}

const memoryStore = new Map<string, RateLimitRecord>();

// Periodic garbage collection every 5 minutes
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    memoryStore.forEach((record, key) => {
      record.timestamps = record.timestamps.filter((t: number) => now - t < 3600000); // 1 hour
      if (record.timestamps.length === 0) {
        memoryStore.delete(key);
      }
    });
  }, 300000);
}

export interface RateLimitOptions {
  windowMs: number; // e.g. 15 * 60 * 1000 for 15 mins
  maxRequests: number; // e.g. 5 attempts
}

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetMs: number;
}

export function checkRateLimit(key: string, options: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const windowStart = now - options.windowMs;

  let record = memoryStore.get(key);
  if (!record) {
    record = { timestamps: [] };
    memoryStore.set(key, record);
  }

  // Filter out timestamps outside current sliding window
  record.timestamps = record.timestamps.filter((t) => t > windowStart);

  if (record.timestamps.length >= options.maxRequests) {
    const oldest = record.timestamps[0];
    const resetMs = oldest + options.windowMs - now;
    return {
      allowed: false,
      limit: options.maxRequests,
      remaining: 0,
      resetMs: Math.max(0, resetMs),
    };
  }

  record.timestamps.push(now);
  return {
    allowed: true,
    limit: options.maxRequests,
    remaining: options.maxRequests - record.timestamps.length,
    resetMs: options.windowMs,
  };
}

export function resetRateLimit(key: string) {
  memoryStore.delete(key);
}
