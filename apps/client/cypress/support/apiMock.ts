/**
 * Stateful, in-memory stub of the Assetfolio REST API.
 *
 * Mutations change the in-memory store, so subsequent GETs (and RTK Query refetches after
 * cache invalidation) see the same data a real backend would return. Every route is aliased
 * so specs can `cy.wait('@createPortfolio')` and assert on request bodies.
 */

type AssetType = 'STOCK' | 'CRYPTO' | 'CASH' | 'METAL';

export interface MockAsset {
  id: string;
  portfolioId: string;
  type: AssetType;
  symbol: string;
  amount: string;
  purchaseDate: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MockPortfolio {
  id: string;
  name: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  assets: MockAsset[];
}

export interface MockDb {
  portfolios: MockPortfolio[];
}

export const PRICES: Record<string, number> = {
  'STOCK:AAPL': 200,
  'STOCK:MSFT': 400,
  'CRYPTO:BTC': 50_000,
  'CRYPTO:ETH': 3_000,
  'CASH:EUR': 1.1,
  'METAL:XAU': 2_000,
};

const SYMBOLS: Record<AssetType, { symbol: string; name: string }[]> = {
  STOCK: [
    { symbol: 'AAPL', name: 'Apple Inc.' },
    { symbol: 'MSFT', name: 'Microsoft Corp.' },
  ],
  CRYPTO: [
    { symbol: 'BTC', name: 'Bitcoin' },
    { symbol: 'ETH', name: 'Ethereum' },
  ],
  CASH: [{ symbol: 'EUR', name: 'Euro' }],
  METAL: [{ symbol: 'XAU', name: 'Gold' }],
};

let seq = 0;
const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${++seq}`;
const now = () => new Date().toISOString();

export function asset(partial: Partial<MockAsset> & Pick<MockAsset, 'portfolioId' | 'type' | 'symbol' | 'amount'>): MockAsset {
  return {
    id: nextId('asset'),
    purchaseDate: '2025-03-01T00:00:00.000Z',
    description: null,
    createdAt: now(),
    updatedAt: now(),
    ...partial,
  };
}

export function portfolio(partial: Partial<MockPortfolio> & Pick<MockPortfolio, 'name'>): MockPortfolio {
  const id = partial.id ?? nextId('portfolio');
  return {
    userId: 'user-e2e',
    createdAt: now(),
    updatedAt: now(),
    assets: [],
    ...partial,
    id,
  };
}

/** Two portfolios with a few assets – enough to render the chart and the table. */
export function seedDb(): MockDb {
  const growth = portfolio({ id: 'p-growth', name: 'Long-term growth' });
  growth.assets = [
    asset({ id: 'a-aapl', portfolioId: growth.id, type: 'STOCK', symbol: 'AAPL', amount: '10', description: 'Core holding' }),
    asset({ id: 'a-btc', portfolioId: growth.id, type: 'CRYPTO', symbol: 'BTC', amount: '0.1' }),
  ];
  const cash = portfolio({ id: 'p-cash', name: 'Emergency fund' });
  cash.assets = [asset({ id: 'a-eur', portfolioId: cash.id, type: 'CASH', symbol: 'EUR', amount: '1000' })];
  return { portfolios: [growth, cash] };
}

export function mockApi(db: MockDb) {
  const api: string = Cypress.env('apiUrl');
  const findPortfolio = (id: string) => db.portfolios.find((p) => p.id === id);
  const idFromUrl = (url: string, index: number) => new URL(url).pathname.split('/').filter(Boolean)[index];

  cy.intercept('GET', `${api}/portfolios`, (req) => req.reply(db.portfolios)).as('getPortfolios');

  cy.intercept('POST', `${api}/portfolios`, (req) => {
    const created = portfolio({ name: req.body.name });
    db.portfolios.unshift(created);
    req.reply(201, created);
  }).as('createPortfolio');

  cy.intercept('DELETE', `${api}/portfolios/*`, (req) => {
    const id = idFromUrl(req.url, 1);
    const removed = findPortfolio(id);
    db.portfolios = db.portfolios.filter((p) => p.id !== id);
    req.reply(removed ? 200 : 404, removed ?? { message: 'Portfolio not found' });
  }).as('deletePortfolio');

  cy.intercept('POST', `${api}/portfolios/*/assets`, (req) => {
    const target = findPortfolio(idFromUrl(req.url, 1));
    if (!target) return req.reply(404, { message: 'Portfolio not found' });
    const created = asset({
      portfolioId: target.id,
      type: req.body.type,
      symbol: req.body.symbol,
      amount: String(req.body.amount),
      purchaseDate: req.body.purchaseDate ? new Date(req.body.purchaseDate).toISOString() : now(),
      description: req.body.description ?? null,
    });
    target.assets.push(created);
    req.reply(201, created);
  }).as('addAsset');

  cy.intercept('PATCH', `${api}/portfolios/*/assets/*`, (req) => {
    const target = findPortfolio(idFromUrl(req.url, 1));
    const existing = target?.assets.find((a) => a.id === idFromUrl(req.url, 3));
    if (!existing) return req.reply(404, { message: 'Asset not found' });
    Object.assign(existing, {
      ...req.body,
      amount: req.body.amount !== undefined ? String(req.body.amount) : existing.amount,
      updatedAt: now(),
    });
    req.reply(200, existing);
  }).as('updateAsset');

  cy.intercept('DELETE', `${api}/portfolios/*/assets/*`, (req) => {
    const target = findPortfolio(idFromUrl(req.url, 1));
    const assetId = idFromUrl(req.url, 3);
    const existing = target?.assets.find((a) => a.id === assetId);
    if (!target || !existing) return req.reply(404, { message: 'Asset not found' });
    target.assets = target.assets.filter((a) => a.id !== assetId);
    req.reply(200, existing);
  }).as('deleteAsset');

  cy.intercept('GET', `${api}/pricing/symbols*`, (req) => {
    const url = new URL(req.url);
    const type = url.searchParams.get('type') as AssetType;
    const search = (url.searchParams.get('search') ?? '').toUpperCase();
    req.reply((SYMBOLS[type] ?? []).filter((s) => s.symbol.includes(search) || s.name.toUpperCase().includes(search)));
  }).as('searchSymbols');

  cy.intercept('POST', `${api}/pricing/quotes`, (req) => {
    const quotes: Record<string, { symbol: string; price: number; currency: string }> = {};
    for (const { type, symbol } of req.body.assets as { type: AssetType; symbol: string }[]) {
      const key = `${type}:${symbol}`;
      if (PRICES[key] !== undefined) quotes[key] = { symbol, price: PRICES[key], currency: 'USD' };
    }
    req.reply(quotes);
  }).as('getQuotes');

  cy.intercept('GET', `${api}/pricing/exchange-rate*`, (req) => {
    const url = new URL(req.url);
    const to = url.searchParams.get('to');
    const rates: Record<string, number> = { EUR: 0.9, PLN: 4 };
    req.reply({ from: 'USD', to, rate: rates[to ?? ''] ?? 1 });
  }).as('getExchangeRate');

  cy.intercept('DELETE', `${api}/auth/account`, { deleted: true }).as('deleteAccount');
}
