import type { AssetType, Portfolio, QuoteResult } from '@/store/apiSlice';

export type QuoteMap = Record<string, QuoteResult>;

export interface QuoteRequest {
  type: AssetType;
  symbol: string;
}

export interface ValuationRow {
  portfolioId: string;
  portfolioName: string;
  assetId: string;
  type: AssetType;
  symbol: string;
  amount: number;
  /** Unit price converted to the display currency. */
  price: number;
  value: number;
  /** Share of the asset within its own portfolio (0–100). */
  portfolioPercent: number;
  /** Share of the asset across all given portfolios (0–100). */
  totalPercent: number;
}

/** Cache key used by the pricing API for a single quote. */
export function quoteKey(type: AssetType, symbol: string): string {
  return `${type}:${symbol.toUpperCase()}`;
}

/** De-duplicated list of quotes needed to value the given portfolios. */
export function collectQuoteRequests(portfolios: Portfolio[]): QuoteRequest[] {
  const unique = new Map<string, QuoteRequest>();
  for (const p of portfolios) {
    for (const a of p.assets) {
      const symbol = a.symbol.toUpperCase();
      unique.set(quoteKey(a.type, symbol), { type: a.type, symbol });
    }
  }
  return Array.from(unique.values());
}

/**
 * Values every asset in the given portfolios.
 * Prices are in USD from the API and are multiplied by `exchangeRate`
 * to get the display currency. Missing quotes are valued at 0.
 */
export function buildValuationRows(
  portfolios: Portfolio[],
  quotes: QuoteMap,
  exchangeRate = 1,
): ValuationRow[] {
  const rows: ValuationRow[] = [];
  const portfolioTotals = new Map<string, number>();

  for (const p of portfolios) {
    let portfolioTotal = 0;
    for (const a of p.assets) {
      const symbol = a.symbol.toUpperCase();
      const amount = Number(a.amount);
      const price = (quotes[quoteKey(a.type, symbol)]?.price ?? 0) * exchangeRate;
      const value = amount * price;
      portfolioTotal += value;
      rows.push({
        portfolioId: p.id,
        portfolioName: p.name,
        assetId: a.id,
        type: a.type,
        symbol,
        amount,
        price,
        value,
        portfolioPercent: 0,
        totalPercent: 0,
      });
    }
    portfolioTotals.set(p.id, portfolioTotal);
  }

  const grandTotal = sumValues(rows);
  for (const row of rows) {
    const portfolioTotal = portfolioTotals.get(row.portfolioId) ?? 0;
    row.portfolioPercent = percentOf(row.value, portfolioTotal);
    row.totalPercent = percentOf(row.value, grandTotal);
  }
  return rows;
}

export function sumValues(rows: { value: number }[]): number {
  return rows.reduce((sum, r) => sum + r.value, 0);
}

export function percentOf(part: number, whole: number): number {
  return whole > 0 ? (part / whole) * 100 : 0;
}

/** Trims trailing zeros: 1.50000000 -> "1.5", 10 -> "10". */
export function formatAmount(amount: number, maxDecimals = 4): string {
  return amount.toFixed(maxDecimals).replace(/\.?0+$/, '');
}
