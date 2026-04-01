import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type {
  PriceProvider,
  SymbolInfo,
  QuoteResult,
} from '../interfaces/price-provider.interface';
import { PricingCacheService } from '../cache/pricing-cache.service';

const BASE_URL = 'https://www.goldapi.io/api';

const METALS: SymbolInfo[] = [
  { symbol: 'XAU', name: 'Gold' },
  { symbol: 'XAG', name: 'Silver' },
  { symbol: 'XPT', name: 'Platinum' },
  { symbol: 'XPD', name: 'Palladium' },
];

/**
 * GoldAPI.io provider for precious metals prices.
 * Free tier: 100 requests/month — cache aggressively (48h soft / 7d hard).
 */
@Injectable()
export class GoldApiProvider implements PriceProvider {
  private readonly logger = new Logger(GoldApiProvider.name);
  private readonly apiKey: string | undefined;

  constructor(
    private readonly cache: PricingCacheService,
    config: ConfigService,
  ) {
    this.apiKey = config.get<string>('GOLDAPI_KEY');
    if (!this.apiKey) {
      this.logger.warn(
        'GOLDAPI_KEY is not set. Metals prices will not be available. Get a free key at https://www.goldapi.io',
      );
    }
  }

  getSymbols(search?: string): Promise<SymbolInfo[]> {
    if (!search) return Promise.resolve(METALS);
    const q = search.toUpperCase();
    return Promise.resolve(
      METALS.filter(
        (m) => m.symbol.includes(q) || m.name.toUpperCase().includes(q),
      ),
    );
  }

  private async fetchQuoteFromApi(symbol: string): Promise<QuoteResult | null> {
    if (!this.apiKey) return null;
    const res = await fetch(`${BASE_URL}/${symbol}/USD`, {
      headers: {
        'x-access-token': this.apiKey,
        'Content-Type': 'application/json',
      },
    });
    if (!res.ok) {
      this.logger.error(`GoldAPI error for ${symbol}: ${res.status}`);
      return null;
    }
    const data = (await res.json()) as { price: number; currency: string };
    return { symbol, price: data.price, currency: 'USD' };
  }

  async getQuote(symbol: string): Promise<QuoteResult | null> {
    const upper = symbol.toUpperCase();
    if (!METALS.some((m) => m.symbol === upper)) return null;

    return this.cache.getOrFetch<QuoteResult>(
      `goldapi:quote:${upper}`,
      () => this.fetchQuoteFromApi(upper),
      PricingCacheService.TTL.GOLDAPI_QUOTE,
    );
  }

  async getQuotes(symbols: string[]): Promise<Map<string, QuoteResult>> {
    const result = new Map<string, QuoteResult>();
    if (!this.apiKey) return result;

    for (const sym of symbols) {
      const quote = await this.getQuote(sym);
      if (quote) result.set(quote.symbol, quote);
    }

    return result;
  }
}
