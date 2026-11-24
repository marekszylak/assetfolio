import { makeAsset, makePortfolio } from '@/test/fixtures';
import {
  buildValuationRows,
  collectQuoteRequests,
  formatAmount,
  percentOf,
  quoteKey,
  type QuoteMap,
} from '../portfolioValuation';

const quotes: QuoteMap = {
  'STOCK:AAPL': { symbol: 'AAPL', price: 200, currency: 'USD' },
  'CRYPTO:BTC': { symbol: 'BTC', price: 50_000, currency: 'USD' },
};

describe('quoteKey', () => {
  it('normalises the symbol to upper case', () => {
    expect(quoteKey('CRYPTO', 'btc')).toBe('CRYPTO:BTC');
  });
});

describe('collectQuoteRequests', () => {
  it('de-duplicates the same instrument held in many portfolios', () => {
    const portfolios = [
      makePortfolio({ id: 'p1', assets: [makeAsset({ id: 'a1', symbol: 'aapl' })] }),
      makePortfolio({
        id: 'p2',
        assets: [makeAsset({ id: 'a2', symbol: 'AAPL' }), makeAsset({ id: 'a3', type: 'CRYPTO', symbol: 'BTC' })],
      }),
    ];

    expect(collectQuoteRequests(portfolios)).toEqual([
      { type: 'STOCK', symbol: 'AAPL' },
      { type: 'CRYPTO', symbol: 'BTC' },
    ]);
  });

  it('returns an empty list for portfolios without assets', () => {
    expect(collectQuoteRequests([makePortfolio({ assets: [] })])).toEqual([]);
  });
});

describe('buildValuationRows', () => {
  const portfolios = [
    makePortfolio({
      id: 'p1',
      name: 'Main',
      assets: [
        makeAsset({ id: 'a1', symbol: 'AAPL', amount: '10' }), // 2 000
        makeAsset({ id: 'a2', type: 'CRYPTO', symbol: 'BTC', amount: '0.06' }), // 3 000
      ],
    }),
    makePortfolio({ id: 'p2', name: 'Kids', assets: [makeAsset({ id: 'a3', symbol: 'AAPL', amount: '25' })] }), // 5 000
  ];

  it('computes value, portfolio share and total share for every asset', () => {
    const rows = buildValuationRows(portfolios, quotes);

    expect(rows).toHaveLength(3);
    const btc = rows.find((r) => r.assetId === 'a2')!;
    expect(btc.value).toBeCloseTo(3000);
    expect(btc.portfolioPercent).toBeCloseTo(60);
    expect(btc.totalPercent).toBeCloseTo(30);

    const kids = rows.find((r) => r.assetId === 'a3')!;
    expect(kids.portfolioPercent).toBeCloseTo(100);
    expect(kids.totalPercent).toBeCloseTo(50);
  });

  it('applies the exchange rate to price and value', () => {
    const [aapl] = buildValuationRows([portfolios[0]], quotes, 4);
    expect(aapl.price).toBe(800);
    expect(aapl.value).toBe(8000);
  });

  it('values assets without a quote at zero instead of throwing', () => {
    const rows = buildValuationRows([makePortfolio({ assets: [makeAsset({ symbol: 'UNKNOWN' })] })], quotes);
    expect(rows[0]).toMatchObject({ price: 0, value: 0, portfolioPercent: 0, totalPercent: 0 });
  });
});

describe('percentOf', () => {
  it('guards against division by zero', () => {
    expect(percentOf(5, 0)).toBe(0);
    expect(percentOf(1, 4)).toBe(25);
  });
});

describe('formatAmount', () => {
  it.each([
    [10, '10'],
    [100, '100'],
    [1.5, '1.5'],
    [0.123456, '0.1235'],
    [0, '0'],
  ])('formats %p as %p', (input, expected) => {
    expect(formatAmount(input)).toBe(expected);
  });
});
