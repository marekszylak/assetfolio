import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { renderWithProviders, screen, within } from '@/test/render';
import { makeAsset } from '@/test/fixtures';
import { AssetTable } from '../AssetTable';

describe('AssetTable', () => {
  const assets = [
    makeAsset({ id: 'a1', symbol: 'AAPL', amount: '10', description: 'Core holding' }),
    makeAsset({ id: 'a2', type: 'METAL', symbol: 'XAU', amount: '2' }),
  ];

  it('renders one row per asset with a labelled table', () => {
    renderWithProviders(<AssetTable assets={assets} portfolioId="p1" onEdit={jest.fn()} onDelete={jest.fn()} />);

    const table = screen.getByRole('table', { name: 'Assets in portfolio' });
    // header row + 2 data rows
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(within(table).getByText('Core holding')).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', { name: 'Actions' })).toBeInTheDocument();
  });

  it('exposes edit / delete buttons with the asset in their accessible name', async () => {
    const onEdit = jest.fn();
    const onDelete = jest.fn();
    renderWithProviders(<AssetTable assets={assets} portfolioId="p1" onEdit={onEdit} onDelete={onDelete} />);

    await userEvent.click(screen.getByRole('button', { name: 'Edit: XAU' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete: AAPL' }));

    expect(onEdit).toHaveBeenCalledWith(assets[1]);
    expect(onDelete).toHaveBeenCalledWith('p1', 'a1');
  });

  it('shows an empty state', () => {
    renderWithProviders(<AssetTable assets={[]} portfolioId="p1" onEdit={jest.fn()} onDelete={jest.fn()} />);
    expect(screen.getByText('No assets yet. Add your first one above.')).toBeInTheDocument();
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = renderWithProviders(
      <AssetTable assets={assets} portfolioId="p1" onEdit={jest.fn()} onDelete={jest.fn()} />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
