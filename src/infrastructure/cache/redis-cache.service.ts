import type { CacheService } from "../../application/cache/cache.service.js";
import { redisClient } from "./redis.client.js";

export class RedisCacheService implements CacheService {
  async get<T>(key: string): Promise<T | null> {
    const value = await redisClient.get(key);

    if (value === null) {
      return null;
    }

    return JSON.parse(value) as T;
  }

  async set<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
    if (!Number.isInteger(ttlSeconds) || ttlSeconds <= 0) {
      throw new Error("TTL must be a positive integer");
    }

    await redisClient.set(key, JSON.stringify(value), {
      EX: ttlSeconds,
    });
  }

  async delete(key: string): Promise<void> {
    await redisClient.del(key);
  }

  async deleteByPattern(pattern: string): Promise<void> {
    const keys: string[] = [];

    for await (const batch of redisClient.scanIterator({
      MATCH: pattern,
      COUNT: 100,
    })) {
      keys.push(...batch);
    }

    if (keys.length > 0) {
      await redisClient.del(keys);
    }
  }
}
