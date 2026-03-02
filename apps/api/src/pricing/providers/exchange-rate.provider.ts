import { Injectable, Logger } from '@nestjs/common';
import type {
  PriceProvider,
  SymbolInfo,
  QuoteResult,
} from '../interfaces/price-provider.interface';
import { PricingCacheService } from '../cache/pricing-cache.service';

const BASE_URL = 'https://open.er-api.com/v6/latest';

const CURRENCY_NAMES: Record<string, string> = {
  USD: 'US Dollar',
  EUR: 'Euro',
  GBP: 'British Pound',
  JPY: 'Japanese Yen',
  CHF: 'Swiss Franc',
  CAD: 'Canadian Dollar',
  AUD: 'Australian Dollar',
  NZD: 'New Zealand Dollar',
  CNY: 'Chinese Yuan',
  SEK: 'Swedish Krona',
  NOK: 'Norwegian Krone',
  DKK: 'Danish Krone',
  PLN: 'Polish Zloty',
  CZK: 'Czech Koruna',
  HUF: 'Hungarian Forint',
  TRY: 'Turkish Lira',
  INR: 'Indian Rupee',
  BRL: 'Brazilian Real',
  MXN: 'Mexican Peso',
  ZAR: 'South African Rand',
  KRW: 'South Korean Won',
  SGD: 'Singapore Dollar',
  HKD: 'Hong Kong Dollar',
  THB: 'Thai Baht',
  IDR: 'Indonesian Rupiah',
  MYR: 'Malaysian Ringgit',
  PHP: 'Philippine Peso',
  TWD: 'Taiwan Dollar',
  AED: 'UAE Dirham',
  SAR: 'Saudi Riyal',
  ILS: 'Israeli Shekel',
  ARS: 'Argentine Peso',
  CLP: 'Chilean Peso',
  COP: 'Colombian Peso',
  RON: 'Romanian Leu',
  BGN: 'Bulgarian Lev',
  HRK: 'Croatian Kuna',
  ISK: 'Icelandic Krona',
  RUB: 'Russian Ruble',
  UAH: 'Ukrainian Hryvnia',
};

/**
 * Exchange rate provider using open.er-api.com.
 * Free tier: 1 500 req/month, updates once per day.
 * 24h cache is optimal since data only refreshes daily.
 */
@Injectable()
export class ExchangeRateProvider implements PriceProvider {
  private readonly logger = new Logger(ExchangeRateProvider.name);

  constructor(private readonly cache: PricingCacheService) {}

  private async fetchRatesFromApi(): Promise<Record<string, number>> {
    const res = await fetch(`${BASE_URL}/USD`);
    if (!res.ok) throw new Error(`ExchangeRate API error: ${res.status}`);
    const data = (await res.json()) as { rates: Record<string, number> };
    return data.rates;
  }

  private async fetchRates(): Promise<Record<string, number>> {
    return (
      (await this.cache.getOrFetch<Record<string, number>>(
        'er-api:rates',
        () => this.fetchRatesFromApi(),
        PricingCacheService.TTL.EXCHANGE_RATE,
      )) ?? {}
    );
  }

  async getSymbols(search?: string): Promise<SymbolInfo[]> {
    const rates = await this.fetchRates();
    const all = Object.keys(rates).map((code) => ({
      symbol: code,
      name: CURRENCY_NAMES[code] ?? code,
    }));
    if (!search) return all;
    const q = search.toUpperCase();
    return all.filter(
      (c) => c.symbol.includes(q) || c.name.toUpperCase().includes(q),
    );
  }

  async getQuote(symbol: string): Promise<QuoteResult | null> {
    const quotes = await this.getQuotes([symbol]);
    return quotes.get(symbol.toUpperCase()) ?? null;
  }

  async getQuotes(symbols: string[]): Promise<Map<string, QuoteResult>> {
    const result = new Map<string, QuoteResult>();
    const rates = await this.fetchRates();

    for (const sym of symbols) {
      const upper = sym.toUpperCase();
      const rate = rates[upper];
      if (rate != null && rate > 0) {
        const quote: QuoteResult = {
          symbol: upper,
          price: 1 / rate,
          currency: 'USD',
        };
        result.set(upper, quote);
      }
    }

    return result;
  }

  async getRate(from: string, to: string): Promise<number> {
    const fromUpper = from.toUpperCase();
    const toUpper = to.toUpperCase();
    if (fromUpper === toUpper) return 1;

    const rates = await this.fetchRates();
    const fromRate = rates[fromUpper];
    const toRate = rates[toUpper];

    if (fromRate && toRate) {
      return toRate / fromRate;
    }
    return 1;
  }
}
