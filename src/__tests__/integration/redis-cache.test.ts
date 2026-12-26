import { NextRequest } from "next/server";
import {
  CACHE_KEYS,
  DEFAULT_CACHE_TTL_SECONDS,
  invalidateInventoryCaches,
  invalidateSalesAndInventoryCaches,
  setRedisClientForTests,
  withCache,
  type RedisLike,
} from "@/server/redis";

class InMemoryRedisMock implements RedisLike {
  store = new Map<string, { value: unknown; ttl?: number }>();
  getCalls = 0;
  setCalls = 0;
  delCalls = 0;

  async get<T>(key: string): Promise<T | null> {
    this.getCalls++;
    const entry = this.store.get(key);
    return entry ? (entry.value as T) : null;
  }

  async set(key: string, value: unknown, opts?: { ex: number }): Promise<string> {
    this.setCalls++;
    this.store.set(key, { value, ttl: opts?.ex });
    return "OK";
  }

  async del(...keys: string[]): Promise<number> {
    this.delCalls++;
    let removed = 0;
    for (const k of keys) {
      if (this.store.delete(k)) removed++;
    }
    return removed;
  }
}

jest.mock("@/server/services/itemService", () => {
  let dbVersion = 1;
  let items = [
    { id: 1, name: "Common Nail 2 inch", qtyInBaseUnit: 30, lowStockThreshold: 10, pricePerBaseUnit: 460, isActive: true, units: [] },
    { id: 2, name: "Claw Hammer", qtyInBaseUnit: 3, lowStockThreshold: 5, pricePerBaseUnit: 850, isActive: true, units: [] },
  ];
  return {
    listItems: jest.fn(async () => items.map((i) => ({ ...i, _dbVersion: dbVersion }))),
    listLowStockItems: jest.fn(async () =>
      items.filter((i) => i.isActive && i.qtyInBaseUnit <= i.lowStockThreshold).map((i) => ({ ...i, _dbVersion: dbVersion }))
    ),
    createItem: jest.fn(async (input: { name: string; pricePerBaseUnit: number; lowStockThreshold: number; initialQtyInBaseUnit?: number }) => {
      dbVersion++;
      const created = {
        id: items.length + 1,
        name: input.name,
        qtyInBaseUnit: input.initialQtyInBaseUnit ?? 0,
        lowStockThreshold: input.lowStockThreshold,
        pricePerBaseUnit: input.pricePerBaseUnit,
        isActive: true,
        units: [],
      };
      items = [...items, created];
      return created;
    }),
    updateItem: jest.fn(async (id: number, patch: Record<string, unknown>) => {
      dbVersion++;
      items = items.map((i) => (i.id === id ? { ...i, ...patch } : i));
      return items.find((i) => i.id === id);
    }),
    deactivateItem: jest.fn(async (id: number) => {
      dbVersion++;
      items = items.map((i) => (i.id === id ? { ...i, isActive: false } : i));
      return items.find((i) => i.id === id);
    }),
  };
});

jest.mock("@/server/auth", () => ({
  requireAuth: jest.fn(() => null),
}));

import { GET as getItems, POST as createItemRoute } from "@/app/api/items/route";
import { PATCH as patchItemRoute } from "@/app/api/items/[id]/route";
import * as itemService from "@/server/services/itemService";

describe("Redis cache-aside helper and API routes", () => {
  afterEach(() => {
    setRedisClientForTests(undefined);
    jest.clearAllMocks();
  });

  test("1. MISS -> HIT -> invalidate -> fresh MISS lifecycle with 60s TTL", async () => {
    const redis = new InMemoryRedisMock();
    setRedisClientForTests(redis);

    let dbCount = 0;
    let price = 460;
    const fetcher = async () => {
      dbCount++;
      return [{ id: 1, name: "Common Nail", price }];
    };

    // First call: MISS (queries DB, populates Redis with 60s TTL)
    const first = await withCache(CACHE_KEYS.ITEMS_LIST, fetcher);
    expect(first.cache).toBe("MISS");
    expect(first.data[0].price).toBe(460);
    expect(dbCount).toBe(1);
    expect(redis.store.get(CACHE_KEYS.ITEMS_LIST)?.ttl).toBe(DEFAULT_CACHE_TTL_SECONDS);

    // Second call: HIT (served from Redis without calling DB)
    const second = await withCache(CACHE_KEYS.ITEMS_LIST, fetcher);
    expect(second.cache).toBe("HIT");
    expect(second.data[0].price).toBe(460);
    expect(dbCount).toBe(1);

    // Update underlying data + invalidate cache
    price = 520;
    await invalidateInventoryCaches("item_updated");
    expect(redis.store.has(CACHE_KEYS.ITEMS_LIST)).toBe(false);

    // Next call: MISS and fetches fresh updated price from DB
    const third = await withCache(CACHE_KEYS.ITEMS_LIST, fetcher);
    expect(third.cache).toBe("MISS");
    expect(third.data[0].price).toBe(520);
    expect(dbCount).toBe(2);
  });

  test("2. GET /api/items and GET /api/items?lowStock=true return X-Cache HIT/MISS and invalidate on POST/PATCH", async () => {
    const redis = new InMemoryRedisMock();
    setRedisClientForTests(redis);

    // First GET /api/items -> MISS
    const r1 = await getItems(new NextRequest("http://localhost:3000/api/items"));
    expect(r1.status).toBe(200);
    expect(r1.headers.get("X-Cache")).toBe("MISS");
    expect(r1.headers.get("X-Cache-Key")).toBe(CACHE_KEYS.ITEMS_LIST);
    expect(itemService.listItems).toHaveBeenCalledTimes(1);

    // Repeated GET /api/items -> HIT (DB not queried again)
    const r2 = await getItems(new NextRequest("http://localhost:3000/api/items"));
    expect(r2.headers.get("X-Cache")).toBe("HIT");
    expect(itemService.listItems).toHaveBeenCalledTimes(1);

    // Low-stock endpoint: first MISS, then HIT
    const low1 = await getItems(new NextRequest("http://localhost:3000/api/items?lowStock=true"));
    expect(low1.headers.get("X-Cache")).toBe("MISS");
    expect(low1.headers.get("X-Cache-Key")).toBe(CACHE_KEYS.ITEMS_LOW_STOCK);
    const low2 = await getItems(new NextRequest("http://localhost:3000/api/items?lowStock=true"));
    expect(low2.headers.get("X-Cache")).toBe("HIT");
    expect(itemService.listLowStockItems).toHaveBeenCalledTimes(1);

    // PATCH item updates price -> invalidates both items list & low-stock cache
    const patchRes = await patchItemRoute(
      new NextRequest("http://localhost:3000/api/items/1", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pricePerBaseUnit: 495 }),
      })
    );
    expect(patchRes.status).toBe(200);

    // Next GET /api/items -> MISS with fresh price 495
    const r3 = await getItems(new NextRequest("http://localhost:3000/api/items"));
    expect(r3.headers.get("X-Cache")).toBe("MISS");
    const itemsAfterPatch = await r3.json();
    expect(itemsAfterPatch.find((i: { id: number }) => i.id === 1).pricePerBaseUnit).toBe(495);

    // POST new low-stock item -> invalidates cache again
    const postRes = await createItemRoute(
      new NextRequest("http://localhost:3000/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "New Low Stock Bolt",
          categoryId: 1,
          baseUnitName: "Piece",
          pricePerBaseUnit: 25,
          lowStockThreshold: 10,
          initialQtyInBaseUnit: 2,
        }),
      })
    );
    expect(postRes.status).toBe(201);

    const low3 = await getItems(new NextRequest("http://localhost:3000/api/items?lowStock=true"));
    expect(low3.headers.get("X-Cache")).toBe("MISS");
    const lowItemsAfterPost = await low3.json();
    expect(lowItemsAfterPost.some((i: { name: string }) => i.name === "New Low Stock Bolt")).toBe(true);
  });

  test("3. Sales/inventory invalidation clears all inventory, dashboard, and report keys", async () => {
    const redis = new InMemoryRedisMock();
    setRedisClientForTests(redis);

    for (const key of Object.values(CACHE_KEYS)) {
      await redis.set(key, { cached: true }, { ex: 60 });
    }
    expect(redis.store.size).toBe(Object.values(CACHE_KEYS).length);

    await invalidateSalesAndInventoryCaches("sale_created");
    expect(redis.store.size).toBe(0);
  });

  test("4. Graceful BYPASS fallback when Redis credentials are missing", async () => {
    setRedisClientForTests(null);

    const r1 = await getItems(new NextRequest("http://localhost:3000/api/items"));
    expect(r1.status).toBe(200);
    expect(r1.headers.get("X-Cache")).toBe("BYPASS");
    expect(itemService.listItems).toHaveBeenCalledTimes(1);
  });

  test("5. Graceful fallback to SQLite when Redis throws a network error", async () => {
    const brokenRedis: RedisLike = {
      get: async () => {
        throw new Error("ECONNREFUSED Upstash unreachable");
      },
      set: async () => {
        throw new Error("ECONNREFUSED Upstash unreachable");
      },
      del: async () => {
        throw new Error("ECONNREFUSED Upstash unreachable");
      },
    };
    setRedisClientForTests(brokenRedis);

    const r1 = await getItems(new NextRequest("http://localhost:3000/api/items"));
    expect(r1.status).toBe(200);
    expect(r1.headers.get("X-Cache")).toBe("BYPASS");
    await expect(invalidateInventoryCaches("test_outage")).resolves.toBeUndefined();
  });
});
