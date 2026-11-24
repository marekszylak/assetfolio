import { makeAsset, makePortfolio } from '@/test/fixtures';
import { aggregateChartData } from '../chartData';
import { buildValuationRows } from '../portfolioValuation';

describe('aggregateChartData', () => {
  const portfolios = [
    makePortfolio({ id: 'p1', name: 'Main', assets: [makeAsset({ id: 'a1', symbol: 'AAPL', amount: '1' })] }),
    makePortfolio({
      id: 'p2',
      name: 'IKE',
      assets: [
        makeAsset({ id: 'a2', symbol: 'AAPL', amount: '3', description: 'Retirement' }),
        makeAsset({ id: 'a3', type: 'CASH', symbol: 'EUR', amount: '0' }),
      ],
    }),
  ];
  const assetsById = new Map(portfolios.flatMap((p) => p.assets.map((a) => [a.id, a] as const)));
  const quotes = {
    'STOCK:AAPL': { symbol: 'AAPL', price: 100, currency: 'USD' },
    'CASH:EUR': { symbol: 'EUR', price: 1.1, currency: 'USD' },
  };

  it('merges the same instrument from different portfolios into one datum', () => {
    const data = aggregateChartData(buildValuationRows(portfolios, quotes), assetsById);

    expect(data).toHaveLength(1);
    expect(data[0]).toMatchObject({ symbol: 'AAPL', amount: 4, value: 400, price: 100 });
    expect(data[0].entries.map((e) => e.portfolioName)).toEqual(['Main', 'IKE']);
    expect(data[0].entries[1].description).toBe('Retirement');
  });

  it('drops zero-value positions because they cannot be drawn', () => {
    const data = aggregateChartData(buildValuationRows(portfolios, quotes), assetsById);
    expect(data.find((d) => d.symbol === 'EUR')).toBeUndefined();
  });
});
