import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { PriceProvider, SymbolInfo, QuoteResult } from '../interfaces/price-provider.interface';
import { PricingCacheService } from '../cache/pricing-cache.service';

const BASE_URL = 'https://www.goldapi.io/api';

/** Supported precious metals with their GoldAPI symbols. */
const METALS: SymbolInfo[] = [
  { symbol: 'XAU', name: 'Gold' },
  { symbol: 'XAG', name: 'Silver' },
  { symbol: 'XPT', name: 'Platinum' },
  { symbol: 'XPD', name: 'Palladium' },
];

/** Aggressive cache TTL for metals — free tier has 100 req/month. */
const METAL_QUOTE_TTL = 30 * 60 * 1000; // 30 minutes

/**
 * GoldAPI.io provider for precious metals prices.
 * Free tier: 100 requests/month.
 * If GOLDAPI_KEY is not set, the provider logs a warning and returns no prices.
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

  async getSymbols(search?: string): Promise<SymbolInfo[]> {
    if (!search) return METALS;
    const q = search.toUpperCase();
    return METALS.filter(
      (m) => m.symbol.includes(q) || m.name.toUpperCase().includes(q),
    );
  }

  async getQuote(symbol: string): Promise<QuoteResult | null> {
    const quotes = await this.getQuotes([symbol]);
    return quotes.get(symbol.toUpperCase()) ?? null;
  }

  async getQuotes(symbols: string[]): Promise<Map<string, QuoteResult>> {
    const result = new Map<string, QuoteResult>();

    if (!this.apiKey) return result;

    for (const sym of symbols) {
      const upper = sym.toUpperCase();
      if (!METALS.some((m) => m.symbol === upper)) continue;

      // Check cache first
      const cacheKey = `goldapi:quote:${upper}`;
      const cached = this.cache.get<QuoteResult>(cacheKey);
      if (cached) {
        result.set(upper, cached);
        continue;
      }

      // Fetch from API (one request per metal — GoldAPI doesn't support batch)
      try {
        const res = await fetch(`${BASE_URL}/${upper}/USD`, {
          headers: {
            'x-access-token': this.apiKey,
            'Content-Type': 'application/json',
          },
        });

        if (!res.ok) {
          this.logger.error(`GoldAPI error for ${upper}: ${res.status}`);
          continue;
        }

        const data = (await res.json()) as { price: number; currency: string };
        const quote: QuoteResult = {
          symbol: upper,
          price: data.price,
          currency: 'USD',
        };

        this.cache.set(cacheKey, quote, METAL_QUOTE_TTL);
        result.set(upper, quote);
      } catch (err) {
        this.logger.error(`Failed to fetch GoldAPI price for ${upper}`, err);
      }
    }

    return result;
  }
}
