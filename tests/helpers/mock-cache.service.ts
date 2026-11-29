import type { CacheService } from "../../src/application/cache/cache.service.js";

export class MockCacheService implements CacheService {
  private readonly store = new Map<string, unknown>();

  async get<T>(key: string): Promise<T | null> {
    const value = this.store.get(key);

    return value === undefined ? null : (value as T);
  }

  async set<T>(key: string, value: T, _ttlSeconds: number): Promise<void> {
    this.store.set(key, value);
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  async deleteByPattern(pattern: string): Promise<void> {
    const prefix = pattern.replace(/\*$/, "");

    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
      }
    }
  }
}
