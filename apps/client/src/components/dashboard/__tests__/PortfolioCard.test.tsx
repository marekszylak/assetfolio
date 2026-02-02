import { render, screen } from '@testing-library/react';
import { PortfolioCard } from '../PortfolioCard';
import type { Portfolio } from '@/store/apiSlice';

const mockPortfolio: Portfolio = {
  id: 'p1',
  name: 'Test Portfolio',
  userId: 'u1',
  createdAt: '2025-01-01T00:00:00Z',
  updatedAt: '2025-01-01T00:00:00Z',
  assets: [
    {
      id: 'a1',
      portfolioId: 'p1',
      type: 'STOCK',
      symbol: 'AAPL',
      amount: '10',
      currency: 'USD',
      createdAt: '2025-01-01T00:00:00Z',
      updatedAt: '2025-01-01T00:00:00Z',
    },
  ],
};

describe('PortfolioCard', () => {
  it('renders portfolio name and asset count', () => {
    const onManage = jest.fn();
    const onDelete = jest.fn();

    render(
      <PortfolioCard portfolio={mockPortfolio} onManage={onManage} onDelete={onDelete} />
    );

    expect(screen.getByText('Test Portfolio')).toBeInTheDocument();
    expect(screen.getByText('1 asset(s)')).toBeInTheDocument();
    expect(screen.getByText('Manage')).toBeInTheDocument();
  });
});
