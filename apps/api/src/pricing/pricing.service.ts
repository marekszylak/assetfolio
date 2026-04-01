import { Injectable, BadRequestException } from '@nestjs/common';
import type {
  PriceProvider,
  SymbolInfo,
  QuoteResult,
} from './interfaces/price-provider.interface';
import { CoinGeckoProvider } from './providers/coingecko.provider';
import { ExchangeRateProvider } from './providers/exchange-rate.provider';
import { FinnhubProvider } from './providers/finnhub.provider';
import { GoldApiProvider } from './providers/goldapi.provider';
import { PrismaService } from '../prisma/prisma.service';
import { AssetType } from '../generated/prisma';

@Injectable()
export class PricingService {
  private readonly providers: Record<AssetType, PriceProvider>;

  constructor(
    private readonly coingecko: CoinGeckoProvider,
    private readonly exchangeRate: ExchangeRateProvider,
    private readonly finnhub: FinnhubProvider,
    private readonly goldapi: GoldApiProvider,
    private readonly prisma: PrismaService,
  ) {
    this.providers = {
      [AssetType.STOCK]: this.finnhub,
      [AssetType.CRYPTO]: this.coingecko,
      [AssetType.CASH]: this.exchangeRate,
      [AssetType.METAL]: this.goldapi,
    };
  }

  private getProvider(type: AssetType): PriceProvider {
    return this.providers[type];
  }

  /**
   * Search available symbols for a given asset type.
   */
  async searchSymbols(type: AssetType, search?: string): Promise<SymbolInfo[]> {
    const provider = this.getProvider(type);
    return provider.getSymbols(search);
  }

  /**
   * Validate that a symbol exists for the given asset type.
   */
  async validateSymbol(type: AssetType, symbol: string): Promise<boolean> {
    const upper = symbol.toUpperCase();
    const provider = this.getProvider(type);
    const symbols = await provider.getSymbols(upper);
    return symbols.some((s) => s.symbol === upper);
  }

  /**
   * Get batch quotes for a list of assets.
   */
  async getBatchQuotes(
    assets: { type: AssetType; symbol: string }[],
  ): Promise<Record<string, QuoteResult>> {
    const result: Record<string, QuoteResult> = {};

    // Group assets by type
    const grouped = new Map<AssetType, string[]>();
    for (const asset of assets) {
      const upper = asset.symbol.toUpperCase();
      const list = grouped.get(asset.type) ?? [];
      list.push(upper);
      grouped.set(asset.type, list);
    }

    // Fetch quotes per type
    const promises = Array.from(grouped.entries()).map(
      async ([type, symbols]) => {
        const provider = this.getProvider(type);
        const quotes = await provider.getQuotes(symbols);
        for (const [sym, quote] of quotes) {
          result[`${type}:${sym}`] = quote;
        }
      },
    );

    await Promise.all(promises);
    return result;
  }

  /**
   * Get the exchange rate from one currency to another.
   */
  async getExchangeRate(
    from: string,
    to: string,
  ): Promise<{ from: string; to: string; rate: number }> {
    const rate = await this.exchangeRate.getRate(from, to);
    return { from: from.toUpperCase(), to: to.toUpperCase(), rate };
  }

  /**
   * Calculate total portfolio value in USD.
   */
  async getPortfolioValue(portfolioId: string, userId: string) {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { id: portfolioId },
      include: { assets: true },
    });
    if (!portfolio) throw new BadRequestException('Portfolio not found');
    if (portfolio.userId !== userId) throw new BadRequestException('Forbidden');

    const assetsForQuote = portfolio.assets.map((a) => ({
      type: a.type,
      symbol: a.symbol,
    }));

    const quotes = await this.getBatchQuotes(assetsForQuote);

    const items = portfolio.assets.map((a) => {
      const quote = quotes[`${a.type}:${a.symbol.toUpperCase()}`];
      const amount = Number(a.amount);
      const price = quote?.price ?? 0;
      return {
        id: a.id,
        type: a.type,
        symbol: a.symbol,
        amount,
        price,
        value: amount * price,
        currency: quote?.currency ?? 'USD',
      };
    });

    const totalValue = items.reduce((sum, i) => sum + i.value, 0);

    return { portfolioId, totalValue, currency: 'USD', items };
  }
}
