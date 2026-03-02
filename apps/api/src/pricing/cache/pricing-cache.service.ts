import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../../redis/redis.service';

interface CacheEnvelope<T> {
  d: T;
  /** Unix timestamp (seconds) when the entry becomes stale */
  s: number;
}

/**
 * TTL configuration: `soft` = serve as fresh, `hard` = Redis auto-expiry.
 * Between soft and hard the entry is "stale" — returned immediately
 * while a background refresh is triggered (stale-while-revalidate).
 */
export interface CacheTtl {
  /** Seconds until the entry is considered stale */
  soft: number;
  /** Seconds until Redis deletes the entry entirely */
  hard: number;
}

@Injectable()
export class PricingCacheService {
  private readonly logger = new Logger(PricingCacheService.name);
  private readonly refreshing = new Set<string>();

  static readonly TTL = {
    FINNHUB_QUOTE:     { soft: 15 * 60,       hard: 30 * 60 }       as CacheTtl,
    FINNHUB_SYMBOLS:   { soft: 24 * 3600,     hard: 48 * 3600 }     as CacheTtl,
    COINGECKO_QUOTE:   { soft: 10 * 60,       hard: 20 * 60 }       as CacheTtl,
    COINGECKO_SYMBOLS: { soft: 12 * 3600,     hard: 24 * 3600 }     as CacheTtl,
    EXCHANGE_RATE:     { soft: 24 * 3600,     hard: 48 * 3600 }     as CacheTtl,
    GOLDAPI_QUOTE:     { soft: 48 * 3600,     hard: 7 * 24 * 3600 } as CacheTtl,
  } as const;

  constructor(private readonly redis: RedisService) {}

  /**
   * Primary API — fetch-through cache with stale-while-revalidate.
   *
   * 1. Fresh hit  → return cached data
   * 2. Stale hit  → return cached data + background refresh
   * 3. Miss       → call fetcher, cache result, return
   */
  async getOrFetch<T>(
    key: string,
    fetcher: () => Promise<T | null>,
    ttl: CacheTtl,
  ): Promise<T | null> {
    const cached = await this.getRaw<T>(key);

    if (cached !== null) {
      if (cached.stale) {
        this.refreshInBackground(key, fetcher, ttl);
      }
      return cached.data;
    }

    const data = await fetcher();
    if (data !== null && data !== undefined) {
      await this.set(key, data, ttl);
    }
    return data;
  }

  async get<T>(key: string): Promise<T | null> {
    const result = await this.getRaw<T>(key);
    return result?.data ?? null;
  }

  async set<T>(key: string, data: T, ttl: CacheTtl): Promise<void> {
    const now = Math.floor(Date.now() / 1000);
    const envelope: CacheEnvelope<T> = {
      d: data,
      s: now + ttl.soft,
    };
    await this.redis.set(key, envelope, ttl.hard);
  }

  private async getRaw<T>(key: string): Promise<{ data: T; stale: boolean } | null> {
    const envelope = await this.redis.get<CacheEnvelope<T>>(key);
    if (!envelope) return null;

    const now = Math.floor(Date.now() / 1000);
    return {
      data: envelope.d,
      stale: now > envelope.s,
    };
  }

  private refreshInBackground<T>(
    key: string,
    fetcher: () => Promise<T | null>,
    ttl: CacheTtl,
  ): void {
    if (this.refreshing.has(key)) return;
    this.refreshing.add(key);

    const cleanup = () => this.refreshing.delete(key);
    const timeout = setTimeout(cleanup, 30_000);

    fetcher()
      .then(async (data) => {
        if (data !== null && data !== undefined) {
          await this.set(key, data, ttl);
          this.logger.debug(`SWR refresh complete for ${key}`);
        }
      })
      .catch((err) => {
        this.logger.warn(`SWR refresh failed for ${key}`, err);
      })
      .finally(() => {
        clearTimeout(timeout);
        cleanup();
      });
  }
}
