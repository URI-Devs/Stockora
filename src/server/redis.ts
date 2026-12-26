import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";

export const DEFAULT_CACHE_TTL_SECONDS = (() => {
  const parsed = Number(process.env.REDIS_CACHE_TTL_SECONDS);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 60;
})();

export const CACHE_KEYS = {
  ITEMS_LIST: "stockora:items:list",
  ITEMS_LOW_STOCK: "stockora:items:low-stock",
  DASHBOARD_STATS: "stockora:dashboard:stats",
  REPORT_STOCK: "stockora:reports:stock",
  REPORT_SALES: "stockora:reports:sales",
  REPORT_UDHAAR: "stockora:reports:udhaar",
  REPORT_PROFIT: "stockora:reports:profit",
} as const;

export type CacheStatus = "HIT" | "MISS" | "BYPASS";

export interface CacheResult<T> {
  data: T;
  cache: CacheStatus;
  key: string;
  ttlSeconds: number;
  durationMs: number;
}

export interface RedisLike {
  get: <T>(key: string) => Promise<T | null>;
  set: (key: string, value: unknown, opts?: { ex: number }) => Promise<unknown>;
  del: (...keys: string[]) => Promise<number>;
}

const globalForRedis = globalThis as unknown as {
  upstashRedis?: RedisLike | null;
  upstashRedisKey?: string;
};

let overrideClient: RedisLike | null | undefined = undefined;

/** Test helper to inject a mock/in-memory Redis client or reset to env-based client. */
export function setRedisClientForTests(client: RedisLike | null | undefined): void {
  overrideClient = client;
}

export function isRedisConfigured(): boolean {
  if (overrideClient !== undefined) return overrideClient !== null;
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  return Boolean(url && token);
}

export function getRedisClient(): RedisLike | null {
  if (overrideClient !== undefined) return overrideClient;

  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;

  const signature = `${url}|${token.length}`;
  if (globalForRedis.upstashRedis && globalForRedis.upstashRedisKey === signature) {
    return globalForRedis.upstashRedis;
  }

  const client = new Redis({ url, token });
  globalForRedis.upstashRedis = client;
  globalForRedis.upstashRedisKey = signature;
  return client;
}

/**
 * Cache-aside wrapper backed by Upstash Redis with automatic graceful fallback
 * to the primary SQLite/Prisma fetcher if Redis credentials are missing or unavailable.
 */
export async function withCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlSeconds: number = DEFAULT_CACHE_TTL_SECONDS
): Promise<CacheResult<T>> {
  const start = Date.now();
  const client = getRedisClient();

  if (!client) {
    const data = await fetcher();
    const durationMs = Date.now() - start;
    console.info(`[Redis BYPASS] ${key} (not configured, db=${durationMs}ms)`);
    return { data, cache: "BYPASS", key, ttlSeconds, durationMs };
  }

  try {
    const cached = await client.get<T>(key);
    if (cached !== null && cached !== undefined) {
      const durationMs = Date.now() - start;
      console.info(`[Redis CACHE HIT] ${key} (${durationMs}ms)`);
      return { data: cached, cache: "HIT", key, ttlSeconds, durationMs };
    }
  } catch (error) {
    console.warn(
      `[Redis FALLBACK] GET ${key} failed (${error instanceof Error ? error.message : String(error)}); querying SQLite directly`
    );
    const data = await fetcher();
    const durationMs = Date.now() - start;
    return { data, cache: "BYPASS", key, ttlSeconds, durationMs };
  }

  // Cache MISS — fetch authoritative data from SQLite/Prisma, then populate Redis
  const dbStart = Date.now();
  const data = await fetcher();
  const dbMs = Date.now() - dbStart;

  try {
    await client.set(key, data, { ex: ttlSeconds });
    console.info(`[Redis CACHE MISS] ${key} -> cached for ${ttlSeconds}s (db=${dbMs}ms)`);
  } catch (error) {
    console.warn(
      `[Redis FALLBACK] SET ${key} failed (${error instanceof Error ? error.message : String(error)})`
    );
  }

  return { data, cache: "MISS", key, ttlSeconds, durationMs: Date.now() - start };
}

/**
 * Deletes one or more cache keys. Never throws so mutations in SQLite are never
 * blocked if Redis is temporarily unavailable.
 */
export async function invalidateCacheKeys(keys: readonly string[], reason: string): Promise<void> {
  if (keys.length === 0) return;
  const client = getRedisClient();
  if (!client) return;

  try {
    await client.del(...keys);
    console.info(`[Redis CACHE INVALIDATED] (${reason}) keys=[${keys.join(", ")}]`);
  } catch (error) {
    console.warn(
      `[Redis FALLBACK] DEL failed during ${reason} (${error instanceof Error ? error.message : String(error)})`
    );
  }
}

export const invalidateInventoryCaches = (reason: string) =>
  invalidateCacheKeys(
    [
      CACHE_KEYS.ITEMS_LIST,
      CACHE_KEYS.ITEMS_LOW_STOCK,
      CACHE_KEYS.DASHBOARD_STATS,
      CACHE_KEYS.REPORT_STOCK,
    ],
    reason
  );

export const invalidateSalesAndInventoryCaches = (reason: string) =>
  invalidateCacheKeys(
    [
      CACHE_KEYS.ITEMS_LIST,
      CACHE_KEYS.ITEMS_LOW_STOCK,
      CACHE_KEYS.DASHBOARD_STATS,
      CACHE_KEYS.REPORT_STOCK,
      CACHE_KEYS.REPORT_SALES,
      CACHE_KEYS.REPORT_UDHAAR,
      CACHE_KEYS.REPORT_PROFIT,
    ],
    reason
  );

export const invalidateKhataAndDashboardCaches = (reason: string) =>
  invalidateCacheKeys([CACHE_KEYS.DASHBOARD_STATS, CACHE_KEYS.REPORT_UDHAAR], reason);

export function jsonWithCacheHeaders<T>(result: CacheResult<T>, status = 200): NextResponse {
  return NextResponse.json(result.data, {
    status,
    headers: {
      "X-Cache": result.cache,
      "X-Cache-Key": result.key,
      "X-Cache-TTL": String(result.ttlSeconds),
    },
  });
}
