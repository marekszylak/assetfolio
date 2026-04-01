import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { GoldApiProvider } from './goldapi.provider';
import { PricingCacheService } from '../cache/pricing-cache.service';

const mockCache = {
  getOrFetch: jest.fn(),
  get: jest.fn(),
  set: jest.fn(),
};

const mockFetch = jest.fn() as jest.MockedFunction<typeof fetch>;
(globalThis as unknown as { fetch: typeof fetch }).fetch = mockFetch;

describe('GoldApiProvider', () => {
  let provider: GoldApiProvider;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GoldApiProvider,
        { provide: PricingCacheService, useValue: mockCache },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'GOLDAPI_KEY') return 'test-gold-key';
              return undefined;
            }),
          },
        },
      ],
    }).compile();

    provider = module.get<GoldApiProvider>(GoldApiProvider);
  });

  describe('getSymbols', () => {
    it('should return all 4 metals without search', async () => {
      const result = await provider.getSymbols();
      expect(result).toHaveLength(4);
      expect(result.map((m) => m.symbol)).toEqual(['XAU', 'XAG', 'XPT', 'XPD']);
    });

    it('should filter by symbol', async () => {
      const result = await provider.getSymbols('XAU');
      expect(result).toHaveLength(1);
      expect(result[0].symbol).toBe('XAU');
    });

    it('should filter by name (case-insensitive)', async () => {
      const result = await provider.getSymbols('gold');
      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('Gold');
    });

    it('should return empty for unmatched search', async () => {
      const result = await provider.getSymbols('BITCOIN');
      expect(result).toHaveLength(0);
    });
  });

  describe('getQuote', () => {
    it('should use getOrFetch with GOLDAPI_QUOTE TTL', async () => {
      mockCache.getOrFetch.mockResolvedValue({
        symbol: 'XAU',
        price: 1950,
        currency: 'USD',
      });

      const result = await provider.getQuote('XAU');
      expect(result).toEqual({ symbol: 'XAU', price: 1950, currency: 'USD' });
      expect(mockCache.getOrFetch).toHaveBeenCalledWith(
        'goldapi:quote:XAU',
        expect.any(Function),
        PricingCacheService.TTL.GOLDAPI_QUOTE,
      );
    });

    it('should return null for unsupported metal symbol', async () => {
      const result = await provider.getQuote('COPPER');
      expect(result).toBeNull();
      expect(mockCache.getOrFetch).not.toHaveBeenCalled();
    });

    it('should be case-insensitive', async () => {
      mockCache.getOrFetch.mockResolvedValue({
        symbol: 'XAG',
        price: 24,
        currency: 'USD',
      });

      const result = await provider.getQuote('xag');
      expect(result).toEqual({ symbol: 'XAG', price: 24, currency: 'USD' });
    });
  });

  describe('getQuotes', () => {
    it('should return quotes for multiple metals', async () => {
      mockCache.getOrFetch
        .mockResolvedValueOnce({ symbol: 'XAU', price: 1950, currency: 'USD' })
        .mockResolvedValueOnce({ symbol: 'XAG', price: 24, currency: 'USD' });

      const result = await provider.getQuotes(['XAU', 'XAG']);
      expect(result.size).toBe(2);
      expect(result.get('XAU')!.price).toBe(1950);
      expect(result.get('XAG')!.price).toBe(24);
    });

    it('should return empty map when API key is missing', async () => {
      const module: TestingModule = await Test.createTestingModule({
        providers: [
          GoldApiProvider,
          { provide: PricingCacheService, useValue: mockCache },
          {
            provide: ConfigService,
            useValue: {
              get: jest.fn(() => undefined),
            },
          },
        ],
      }).compile();

      const noKeyProvider = module.get<GoldApiProvider>(GoldApiProvider);
      const result = await noKeyProvider.getQuotes(['XAU']);
      expect(result.size).toBe(0);
    });
  });

  describe('API fetcher (via getOrFetch callback)', () => {
    it('should fetch and parse GoldAPI response', async () => {
      mockCache.getOrFetch.mockImplementation(
        (_key: string, fetcher: () => Promise<unknown>) => fetcher(),
      );
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ price: 2050.25, currency: 'USD' }),
      } as Response);

      const result = await provider.getQuote('XAU');
      expect(result).toEqual({
        symbol: 'XAU',
        price: 2050.25,
        currency: 'USD',
      });
      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(mockFetch.mock.calls[0]?.[0]).toBe(
        'https://www.goldapi.io/api/XAU/USD',
      );
      const init = mockFetch.mock.calls[0]?.[1];
      expect(init?.headers).toMatchObject({
        'x-access-token': 'test-gold-key',
      });
    });

    it('should return null on API error', async () => {
      mockCache.getOrFetch.mockImplementation(
        (_key: string, fetcher: () => Promise<unknown>) => fetcher(),
      );
      mockFetch.mockResolvedValue({ ok: false, status: 403 } as Response);

      const result = await provider.getQuote('XAU');
      expect(result).toBeNull();
    });
  });
});
