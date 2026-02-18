import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { PriceProvider, SymbolInfo, QuoteResult } from '../interfaces/price-provider.interface';
import { PricingCacheService } from '../cache/pricing-cache.service';

const BASE_URL = 'https://api.coingecko.com/api/v3';

interface CoinListItem {
  id: string;
  symbol: string;
  name: string;
}

/**
 * CoinGecko provider for cryptocurrency prices.
 * Uses the free Demo API (optional API key for higher limits).
 */
@Injectable()
export class CoinGeckoProvider implements PriceProvider {
  private readonly logger = new Logger(CoinGeckoProvider.name);
  private readonly apiKey: string | undefined;

  constructor(
    private readonly cache: PricingCacheService,
    config: ConfigService,
  ) {
    this.apiKey = config.get<string>('COINGECKO_API_KEY');
  }

  private get headers(): Record<string, string> {
    const h: Record<string, string> = { Accept: 'application/json' };
    if (this.apiKey) h['x-cg-demo-api-key'] = this.apiKey;
    return h;
  }

  /**
   * Fetch top coins by market cap from CoinGecko.
   * Results are cached for 1 hour.
   */
  private async fetchCoinList(): Promise<CoinListItem[]> {
    const cacheKey = 'coingecko:coins';
    const cached = this.cache.get<CoinListItem[]>(cacheKey);
    if (cached) return cached;

    try {
      const res = await fetch(
        `${BASE_URL}/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=250&page=1`,
        { headers: this.headers },
      );
      if (!res.ok) throw new Error(`CoinGecko API error: ${res.status}`);
      const data = (await res.json()) as { id: string; symbol: string; name: string }[];
      const coins: CoinListItem[] = data.map((c) => ({
        id: c.id,
        symbol: c.symbol.toUpperCase(),
        name: c.name,
      }));
      this.cache.set(cacheKey, coins, PricingCacheService.SYMBOLS_TTL);
      return coins;
    } catch (err) {
      this.logger.error('Failed to fetch CoinGecko coin list', err);
      return [];
    }
  }

  async getSymbols(search?: string): Promise<SymbolInfo[]> {
    const coins = await this.fetchCoinList();
    if (!search) return coins.map((c) => ({ symbol: c.symbol, name: c.name }));
    const q = search.toUpperCase();
    return coins
      .filter((c) => c.symbol.includes(q) || c.name.toUpperCase().includes(q))
      .map((c) => ({ symbol: c.symbol, name: c.name }));
  }

  async getQuote(symbol: string): Promise<QuoteResult | null> {
    const quotes = await this.getQuotes([symbol]);
    return quotes.get(symbol.toUpperCase()) ?? null;
  }

  async getQuotes(symbols: string[]): Promise<Map<string, QuoteResult>> {
    const result = new Map<string, QuoteResult>();
    const coins = await this.fetchCoinList();
    const toFetch: { id: string; symbol: string }[] = [];

    for (const sym of symbols) {
      const upper = sym.toUpperCase();
      const cacheKey = `coingecko:quote:${upper}`;
      const cached = this.cache.get<QuoteResult>(cacheKey);
      if (cached) {
        result.set(upper, cached);
      } else {
        const coin = coins.find((c) => c.symbol === upper);
        if (coin) toFetch.push({ id: coin.id, symbol: upper });
      }
    }

    if (toFetch.length === 0) return result;

    try {
      const ids = toFetch.map((c) => c.id).join(',');
      const res = await fetch(
        `${BASE_URL}/simple/price?ids=${ids}&vs_currencies=usd`,
        { headers: this.headers },
      );
      if (!res.ok) throw new Error(`CoinGecko price error: ${res.status}`);
      const data = (await res.json()) as Record<string, { usd: number }>;

      for (const item of toFetch) {
        const price = data[item.id]?.usd;
        if (price !== undefined) {
          const quote: QuoteResult = { symbol: item.symbol, price, currency: 'USD' };
          this.cache.set(`coingecko:quote:${item.symbol}`, quote, PricingCacheService.QUOTE_TTL);
          result.set(item.symbol, quote);
        }
      }
    } catch (err) {
      this.logger.error('Failed to fetch CoinGecko prices', err);
    }

    return result;
  }
}
