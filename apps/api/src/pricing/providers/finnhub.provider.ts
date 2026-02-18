import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { PriceProvider, SymbolInfo, QuoteResult } from '../interfaces/price-provider.interface';
import { PricingCacheService } from '../cache/pricing-cache.service';

const BASE_URL = 'https://finnhub.io/api/v1';

interface FinnhubSymbol {
  symbol: string;
  description: string;
  type: string;
}

/**
 * Finnhub provider for stock prices.
 * Requires a free API key (register at finnhub.io). 60 req/min on free tier.
 */
@Injectable()
export class FinnhubProvider implements PriceProvider {
  private readonly logger = new Logger(FinnhubProvider.name);
  private readonly apiKey: string;

  constructor(
    private readonly cache: PricingCacheService,
    config: ConfigService,
  ) {
    this.apiKey = config.get<string>('FINNHUB_API_KEY') ?? '';
    if (!this.apiKey) {
      this.logger.warn('FINNHUB_API_KEY is not set – stock pricing will not work');
    }
  }

  /**
   * Fetch US stock symbols from Finnhub.
   * Cached for 1 hour. Returns common stocks only.
   */
  private async fetchSymbolList(): Promise<FinnhubSymbol[]> {
    const cacheKey = 'finnhub:symbols';
    const cached = this.cache.get<FinnhubSymbol[]>(cacheKey);
    if (cached) return cached;

    if (!this.apiKey) return [];

    try {
      const res = await fetch(
        `${BASE_URL}/stock/symbol?exchange=US&token=${this.apiKey}`,
      );
      if (!res.ok) throw new Error(`Finnhub symbols error: ${res.status}`);
      const data = (await res.json()) as FinnhubSymbol[];
      // Keep only common stocks (type "Common Stock") to avoid noise
      const stocks = data.filter(
        (s) => s.type === 'Common Stock' && !s.symbol.includes('.'),
      );
      this.cache.set(cacheKey, stocks, PricingCacheService.SYMBOLS_TTL);
      return stocks;
    } catch (err) {
      this.logger.error('Failed to fetch Finnhub symbols', err);
      return [];
    }
  }

  async getSymbols(search?: string): Promise<SymbolInfo[]> {
    const stocks = await this.fetchSymbolList();
    const mapped = stocks.map((s) => ({
      symbol: s.symbol,
      name: s.description,
    }));
    if (!search) return mapped.slice(0, 100);
    const q = search.toUpperCase();
    return mapped
      .filter((s) => s.symbol.includes(q) || s.name.toUpperCase().includes(q))
      .slice(0, 50);
  }

  async getQuote(symbol: string): Promise<QuoteResult | null> {
    const upper = symbol.toUpperCase();
    const cacheKey = `finnhub:quote:${upper}`;
    const cached = this.cache.get<QuoteResult>(cacheKey);
    if (cached) return cached;

    if (!this.apiKey) return null;

    try {
      const res = await fetch(
        `${BASE_URL}/quote?symbol=${upper}&token=${this.apiKey}`,
      );
      if (!res.ok) throw new Error(`Finnhub quote error: ${res.status}`);
      const data = (await res.json()) as { c: number; h: number; l: number; o: number };

      if (!data.c || data.c === 0) return null;

      const quote: QuoteResult = { symbol: upper, price: data.c, currency: 'USD' };
      this.cache.set(cacheKey, quote, PricingCacheService.QUOTE_TTL);
      return quote;
    } catch (err) {
      this.logger.error(`Failed to fetch Finnhub quote for ${upper}`, err);
      return null;
    }
  }

  async getQuotes(symbols: string[]): Promise<Map<string, QuoteResult>> {
    const result = new Map<string, QuoteResult>();
    // Finnhub free tier doesn't have a batch quote endpoint, so fetch individually
    const promises = symbols.map(async (sym) => {
      const quote = await this.getQuote(sym);
      if (quote) result.set(quote.symbol, quote);
    });
    await Promise.all(promises);
    return result;
  }
}
