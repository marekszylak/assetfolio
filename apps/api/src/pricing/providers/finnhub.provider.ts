import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  PriceProvider,
  SymbolInfo,
  QuoteResult,
} from '../interfaces/price-provider.interface';
import { PricingCacheService } from '../cache/pricing-cache.service';
import { RateLimiter } from '../utils/rate-limiter';

const BASE_URL = 'https://finnhub.io/api/v1';

interface FinnhubSymbol {
  symbol: string;
  description: string;
  type: string;
}

/**
 * Finnhub provider for stock prices.
 * Free tier: 60 req/min. No batch quote endpoint.
 */
@Injectable()
export class FinnhubProvider implements PriceProvider {
  private readonly logger = new Logger(FinnhubProvider.name);
  private readonly apiKey: string;
  private readonly limiter = new RateLimiter(50, 60_000, 5);

  constructor(
    private readonly cache: PricingCacheService,
    config: ConfigService,
  ) {
    this.apiKey = config.get<string>('FINNHUB_API_KEY') ?? '';
    if (!this.apiKey) {
      this.logger.warn(
        'FINNHUB_API_KEY is not set – stock pricing will not work',
      );
    }
  }

  private async fetchSymbolsFromApi(): Promise<FinnhubSymbol[]> {
    if (!this.apiKey) return [];
    const res = await fetch(
      `${BASE_URL}/stock/symbol?exchange=US&token=${this.apiKey}`,
    );
    if (!res.ok) throw new Error(`Finnhub symbols error: ${res.status}`);
    const data = (await res.json()) as FinnhubSymbol[];
    return data.filter(
      (s) => s.type === 'Common Stock' && !s.symbol.includes('.'),
    );
  }

  private async fetchSymbolList(): Promise<FinnhubSymbol[]> {
    return (
      (await this.cache.getOrFetch<FinnhubSymbol[]>(
        'finnhub:symbols',
        () => this.fetchSymbolsFromApi(),
        PricingCacheService.TTL.FINNHUB_SYMBOLS,
      )) ?? []
    );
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

  private async fetchQuoteFromApi(symbol: string): Promise<QuoteResult | null> {
    if (!this.apiKey) return null;
    return this.limiter.schedule(async () => {
      const res = await fetch(
        `${BASE_URL}/quote?symbol=${symbol}&token=${this.apiKey}`,
      );
      if (!res.ok) throw new Error(`Finnhub quote error: ${res.status}`);
      const data = (await res.json()) as {
        c: number;
        h: number;
        l: number;
        o: number;
      };
      if (!data.c || data.c === 0) return null;
      return { symbol, price: data.c, currency: 'USD' };
    });
  }

  async getQuote(symbol: string): Promise<QuoteResult | null> {
    const upper = symbol.toUpperCase();
    return this.cache.getOrFetch<QuoteResult>(
      `finnhub:quote:${upper}`,
      () => this.fetchQuoteFromApi(upper),
      PricingCacheService.TTL.FINNHUB_QUOTE,
    );
  }

  async getQuotes(symbols: string[]): Promise<Map<string, QuoteResult>> {
    const result = new Map<string, QuoteResult>();
    const promises = symbols.map(async (sym) => {
      const quote = await this.getQuote(sym);
      if (quote) result.set(quote.symbol, quote);
    });
    await Promise.all(promises);
    return result;
  }
}
