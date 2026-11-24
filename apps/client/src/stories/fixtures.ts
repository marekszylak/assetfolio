import type { Portfolio } from '@/store/apiSlice';
import type { ChartDatum } from '@/components/dashboard/chartConstants';
import { aggregateChartData } from '@/lib/chartData';
import { buildValuationRows, type QuoteMap } from '@/lib/portfolioValuation';
import { makeAsset, makePortfolio } from '@/test/fixtures';

export const demoPortfolios: Portfolio[] = [
  makePortfolio({
    id: 'p1',
    name: 'Long-term growth',
    assets: [
      makeAsset({ id: 'a1', portfolioId: 'p1', type: 'STOCK', symbol: 'AAPL', amount: '12', description: 'Core holding' }),
      makeAsset({ id: 'a2', portfolioId: 'p1', type: 'STOCK', symbol: 'MSFT', amount: '8' }),
      makeAsset({ id: 'a3', portfolioId: 'p1', type: 'CRYPTO', symbol: 'BTC', amount: '0.15' }),
      makeAsset({ id: 'a4', portfolioId: 'p1', type: 'METAL', symbol: 'XAU', amount: '1.5' }),
    ],
  }),
  makePortfolio({
    id: 'p2',
    name: 'Emergency fund',
    assets: [
      makeAsset({ id: 'a5', portfolioId: 'p2', type: 'CASH', symbol: 'EUR', amount: '5000' }),
      makeAsset({ id: 'a6', portfolioId: 'p2', type: 'CRYPTO', symbol: 'ETH', amount: '1.2' }),
    ],
  }),
];

export const demoQuotes: QuoteMap = {
  'STOCK:AAPL': { symbol: 'AAPL', price: 228.5, currency: 'USD' },
  'STOCK:MSFT': { symbol: 'MSFT', price: 431.2, currency: 'USD' },
  'CRYPTO:BTC': { symbol: 'BTC', price: 67_400, currency: 'USD' },
  'CRYPTO:ETH': { symbol: 'ETH', price: 3_150, currency: 'USD' },
  'METAL:XAU': { symbol: 'XAU', price: 2_380, currency: 'USD' },
  'CASH:EUR': { symbol: 'EUR', price: 1.08, currency: 'USD' },
};

export function demoChartData(): ChartDatum[] {
  const assetsById = new Map(demoPortfolios.flatMap((p) => p.assets.map((a) => [a.id, a] as const)));
  return aggregateChartData(buildValuationRows(demoPortfolios, demoQuotes), assetsById);
}
