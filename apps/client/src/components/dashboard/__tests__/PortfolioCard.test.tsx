import userEvent from '@testing-library/user-event';
import { renderWithProviders, screen } from '@/test/render';
import { makeAsset, makePortfolio } from '@/test/fixtures';
import { PortfolioCard } from '../PortfolioCard';

describe('PortfolioCard', () => {
  const portfolio = makePortfolio({
    name: 'Test Portfolio',
    assets: [
      makeAsset({ id: 'a1', type: 'STOCK', symbol: 'AAPL' }),
      makeAsset({ id: 'a2', type: 'CRYPTO', symbol: 'BTC' }),
    ],
  });

  it('renders portfolio name and asset count', () => {
    renderWithProviders(<PortfolioCard portfolio={portfolio} onManage={jest.fn()} onDelete={jest.fn()} />);

    expect(screen.getByText('Test Portfolio')).toBeInTheDocument();
    expect(screen.getByText('2 asset(s)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Manage' })).toBeInTheDocument();
  });

  it('calls onManage with the portfolio when "Manage" is clicked', async () => {
    const onManage = jest.fn();
    renderWithProviders(<PortfolioCard portfolio={portfolio} onManage={onManage} onDelete={jest.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Manage' }));

    expect(onManage).toHaveBeenCalledTimes(1);
    expect(onManage).toHaveBeenCalledWith(portfolio);
  });

  it('calls onDelete without opening the portfolio', async () => {
    const onManage = jest.fn();
    const onDelete = jest.fn();
    renderWithProviders(<PortfolioCard portfolio={portfolio} onManage={onManage} onDelete={onDelete} />);

    const buttons = screen.getAllByRole('button');
    await userEvent.click(buttons[buttons.length - 1]);

    expect(onDelete).toHaveBeenCalledWith('p1');
    expect(onManage).not.toHaveBeenCalled();
  });
});
