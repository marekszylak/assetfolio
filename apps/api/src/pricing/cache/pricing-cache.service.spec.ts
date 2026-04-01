import { Test, TestingModule } from '@nestjs/testing';
import { PricingCacheService, CacheTtl } from './pricing-cache.service';
import { RedisService } from '../../redis/redis.service';

const mockRedis = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
  isConnected: true,
};

const TTL: CacheTtl = { soft: 60, hard: 300 };

function nowSec(): number {
  return Math.floor(Date.now() / 1000);
}

describe('PricingCacheService', () => {
  let service: PricingCacheService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PricingCacheService,
        { provide: RedisService, useValue: mockRedis },
      ],
    }).compile();

    service = module.get<PricingCacheService>(PricingCacheService);
  });

  describe('get / set', () => {
    it('should return null on cache miss', async () => {
      mockRedis.get.mockResolvedValue(null);
      const result = await service.get('missing');
      expect(result).toBeNull();
    });

    it('should store and retrieve data via Redis', async () => {
      await service.set('key', { price: 100 }, TTL);

      expect(mockRedis.set).toHaveBeenCalledWith(
        'key',
        expect.objectContaining({ d: { price: 100 } }),
        TTL.hard,
      );
    });

    it('should return data from fresh cache entry', async () => {
      mockRedis.get.mockResolvedValue({
        d: { price: 42 },
        s: nowSec() + 60,
      });

      const result = await service.get('key');
      expect(result).toEqual({ price: 42 });
    });

    it('should return data from stale cache entry', async () => {
      mockRedis.get.mockResolvedValue({
        d: { price: 42 },
        s: nowSec() - 10,
      });

      const result = await service.get('key');
      expect(result).toEqual({ price: 42 });
    });
  });

  describe('getOrFetch', () => {
    it('should return fresh cached data without calling fetcher', async () => {
      mockRedis.get.mockResolvedValue({
        d: 'cached-value',
        s: nowSec() + 600,
      });

      const fetcher = jest.fn();
      const result = await service.getOrFetch('key', fetcher, TTL);

      expect(result).toBe('cached-value');
      expect(fetcher).not.toHaveBeenCalled();
    });

    it('should call fetcher on cache miss and store result', async () => {
      mockRedis.get.mockResolvedValue(null);
      const fetcher = jest.fn().mockResolvedValue({ data: 'fresh' });

      const result = await service.getOrFetch('key', fetcher, TTL);

      expect(result).toEqual({ data: 'fresh' });
      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(mockRedis.set).toHaveBeenCalledWith(
        'key',
        expect.objectContaining({ d: { data: 'fresh' } }),
        TTL.hard,
      );
    });

    it('should return null and not cache when fetcher returns null', async () => {
      mockRedis.get.mockResolvedValue(null);
      const fetcher = jest.fn().mockResolvedValue(null);

      const result = await service.getOrFetch('key', fetcher, TTL);

      expect(result).toBeNull();
      expect(mockRedis.set).not.toHaveBeenCalled();
    });

    it('should return stale data and trigger background refresh', async () => {
      mockRedis.get.mockResolvedValue({
        d: 'stale-data',
        s: nowSec() - 10,
      });

      const fetcher = jest.fn().mockResolvedValue('new-data');
      const result = await service.getOrFetch('key', fetcher, TTL);

      expect(result).toBe('stale-data');

      // Background refresh is async — wait for it
      await new Promise((r) => setTimeout(r, 50));

      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(mockRedis.set).toHaveBeenCalledWith(
        'key',
        expect.objectContaining({ d: 'new-data' }),
        TTL.hard,
      );
    });

    it('should not trigger duplicate background refreshes for the same key', async () => {
      mockRedis.get.mockResolvedValue({
        d: 'stale',
        s: nowSec() - 10,
      });

      let resolveFirst: (v: string) => void;
      const fetcher = jest.fn().mockImplementation(
        () =>
          new Promise<string>((r) => {
            resolveFirst = r;
          }),
      );

      // Two concurrent calls for stale data
      const p1 = service.getOrFetch('key', fetcher, TTL);
      const p2 = service.getOrFetch('key', fetcher, TTL);

      expect(await p1).toBe('stale');
      expect(await p2).toBe('stale');

      // Only one background refresh should have been triggered
      expect(fetcher).toHaveBeenCalledTimes(1);

      resolveFirst!('refreshed');
      await new Promise((r) => setTimeout(r, 50));
    });

    it('should handle background refresh failure gracefully', async () => {
      mockRedis.get.mockResolvedValue({
        d: 'stale',
        s: nowSec() - 10,
      });

      const fetcher = jest.fn().mockRejectedValue(new Error('API down'));
      const result = await service.getOrFetch('key', fetcher, TTL);

      expect(result).toBe('stale');

      await new Promise((r) => setTimeout(r, 50));
      expect(mockRedis.set).not.toHaveBeenCalled();
    });
  });

  describe('TTL constants', () => {
    it('should have correct GoldAPI TTL (48h soft / 7d hard)', () => {
      expect(PricingCacheService.TTL.GOLDAPI_QUOTE.soft).toBe(48 * 3600);
      expect(PricingCacheService.TTL.GOLDAPI_QUOTE.hard).toBe(7 * 24 * 3600);
    });

    it('should have correct ExchangeRate TTL (24h soft / 48h hard)', () => {
      expect(PricingCacheService.TTL.EXCHANGE_RATE.soft).toBe(24 * 3600);
      expect(PricingCacheService.TTL.EXCHANGE_RATE.hard).toBe(48 * 3600);
    });

    it('should have soft TTL less than hard TTL for all entries', () => {
      for (const [, ttl] of Object.entries(PricingCacheService.TTL)) {
        expect(ttl.soft).toBeLessThan(ttl.hard);
      }
    });
  });
});
