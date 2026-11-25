import type { Asset, Portfolio } from '@/store/apiSlice';

export function makeAsset(overrides: Partial<Asset> = {}): Asset {
  return {
    id: 'a1',
    portfolioId: 'p1',
    type: 'STOCK',
    symbol: 'AAPL',
    amount: '10',
    purchaseDate: '2025-01-15T00:00:00.000Z',
    description: null,
    createdAt: '2025-01-15T00:00:00.000Z',
    updatedAt: '2025-01-15T00:00:00.000Z',
    ...overrides,
  };
}

export function makePortfolio(overrides: Partial<Portfolio> = {}): Portfolio {
  return {
    id: 'p1',
    name: 'Long term',
    userId: 'u1',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    assets: [makeAsset()],
    ...overrides,
  };
}
