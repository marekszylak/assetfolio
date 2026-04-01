import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { FinnhubProvider } from './finnhub.provider';
import { PricingCacheService } from '../cache/pricing-cache.service';

const mockCache = {
  getOrFetch: jest.fn(),
  get: jest.fn(),
  set: jest.fn(),
};

const mockFetch = jest.fn() as jest.MockedFunction<typeof fetch>;
(globalThis as unknown as { fetch: typeof fetch }).fetch = mockFetch;

describe('FinnhubProvider', () => {
  let provider: FinnhubProvider;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FinnhubProvider,
        { provide: PricingCacheService, useValue: mockCache },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'FINNHUB_API_KEY') return 'test-key';
              return undefined;
            }),
          },
        },
      ],
    }).compile();

    provider = module.get<FinnhubProvider>(FinnhubProvider);
  });

  describe('getSymbols', () => {
    it('should return symbols from cache', async () => {
      const symbols = [
        { symbol: 'AAPL', description: 'Apple Inc', type: 'Common Stock' },
        { symbol: 'MSFT', description: 'Microsoft Corp', type: 'Common Stock' },
      ];
      mockCache.getOrFetch.mockResolvedValue(symbols);

      const result = await provider.getSymbols();
      expect(result).toEqual([
        { symbol: 'AAPL', name: 'Apple Inc' },
        { symbol: 'MSFT', name: 'Microsoft Corp' },
      ]);
      expect(mockCache.getOrFetch).toHaveBeenCalledWith(
        'finnhub:symbols',
        expect.any(Function),
        PricingCacheService.TTL.FINNHUB_SYMBOLS,
      );
    });

    it('should filter symbols by search query', async () => {
      const symbols = [
        { symbol: 'AAPL', description: 'Apple Inc', type: 'Common Stock' },
        { symbol: 'MSFT', description: 'Microsoft Corp', type: 'Common Stock' },
        { symbol: 'AMZN', description: 'Amazon.com', type: 'Common Stock' },
      ];
      mockCache.getOrFetch.mockResolvedValue(symbols);

      const result = await provider.getSymbols('APP');
      expect(result).toEqual([{ symbol: 'AAPL', name: 'Apple Inc' }]);
    });

    it('should return empty array when cache returns null', async () => {
      mockCache.getOrFetch.mockResolvedValue(null);

      const result = await provider.getSymbols();
      expect(result).toEqual([]);
    });
  });

  describe('getQuote', () => {
    it('should use getOrFetch with FINNHUB_QUOTE TTL', async () => {
      mockCache.getOrFetch.mockResolvedValue({
        symbol: 'AAPL',
        price: 150,
        currency: 'USD',
      });

      const result = await provider.getQuote('aapl');
      expect(result).toEqual({ symbol: 'AAPL', price: 150, currency: 'USD' });
      expect(mockCache.getOrFetch).toHaveBeenCalledWith(
        'finnhub:quote:AAPL',
        expect.any(Function),
        PricingCacheService.TTL.FINNHUB_QUOTE,
      );
    });

    it('should return null when getOrFetch returns null', async () => {
      mockCache.getOrFetch.mockResolvedValue(null);

      const result = await provider.getQuote('UNKNOWN');
      expect(result).toBeNull();
    });
  });

  describe('getQuotes', () => {
    it('should return quotes for multiple symbols', async () => {
      mockCache.getOrFetch
        .mockResolvedValueOnce({ symbol: 'AAPL', price: 150, currency: 'USD' })
        .mockResolvedValueOnce({ symbol: 'MSFT', price: 300, currency: 'USD' });

      const result = await provider.getQuotes(['AAPL', 'MSFT']);
      expect(result.size).toBe(2);
      expect(result.get('AAPL')).toEqual({
        symbol: 'AAPL',
        price: 150,
        currency: 'USD',
      });
      expect(result.get('MSFT')).toEqual({
        symbol: 'MSFT',
        price: 300,
        currency: 'USD',
      });
    });

    it('should skip symbols that return null', async () => {
      mockCache.getOrFetch
        .mockResolvedValueOnce({ symbol: 'AAPL', price: 150, currency: 'USD' })
        .mockResolvedValueOnce(null);

      const result = await provider.getQuotes(['AAPL', 'INVALID']);
      expect(result.size).toBe(1);
      expect(result.has('INVALID')).toBe(false);
    });
  });

  describe('API fetcher (via getOrFetch callback)', () => {
    it('should fetch and parse Finnhub quote response', async () => {
      mockCache.getOrFetch.mockImplementation(
        (_key: string, fetcher: () => Promise<unknown>) => fetcher(),
      );
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ c: 155.5, h: 157, l: 154, o: 156 }),
      } as Response);

      const result = await provider.getQuote('AAPL');
      expect(result).toEqual({ symbol: 'AAPL', price: 155.5, currency: 'USD' });
    });

    it('should return null for zero-price response', async () => {
      mockCache.getOrFetch.mockImplementation(
        (_key: string, fetcher: () => Promise<unknown>) => fetcher(),
      );
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ c: 0, h: 0, l: 0, o: 0 }),
      } as Response);

      const result = await provider.getQuote('DELISTED');
      expect(result).toBeNull();
    });

    it('should throw on non-ok API response', async () => {
      mockCache.getOrFetch.mockImplementation(
        (_key: string, fetcher: () => Promise<unknown>) => fetcher(),
      );
      mockFetch.mockResolvedValue({ ok: false, status: 429 } as Response);

      await expect(provider.getQuote('AAPL')).rejects.toThrow(
        'Finnhub quote error: 429',
      );
    });
  });
});
