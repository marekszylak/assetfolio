import type { Asset } from '@/store/apiSlice';
import type { AssetEntry, ChartDatum } from '@/components/dashboard/chartConstants';
import { quoteKey, type ValuationRow } from './portfolioValuation';

/**
 * Groups valuation rows by instrument (type + symbol) so the same asset held
 * in several portfolios is drawn as a single slice / bar.
 * Rows without a positive value are dropped – they cannot be drawn.
 */
export function aggregateChartData(
  rows: ValuationRow[],
  assetsById: Map<string, Asset>,
): ChartDatum[] {
  const grouped = new Map<string, ChartDatum>();

  for (const row of rows) {
    const asset = assetsById.get(row.assetId);
    const entry: AssetEntry = {
      portfolioId: row.portfolioId,
      assetId: row.assetId,
      portfolioName: row.portfolioName,
      amount: row.amount,
      date: asset?.purchaseDate ?? '',
      description: asset?.description,
      portfolioPercent: row.portfolioPercent,
    };

    const key = quoteKey(row.type, row.symbol);
    const existing = grouped.get(key);
    if (existing) {
      existing.amount += row.amount;
      existing.value += row.value;
      existing.entries.push(entry);
    } else {
      grouped.set(key, {
        label: row.symbol,
        value: row.value,
        type: row.type,
        symbol: row.symbol,
        amount: row.amount,
        price: row.price,
        entries: [entry],
      });
    }
  }

  return Array.from(grouped.values()).filter((d) => d.value > 0);
}
