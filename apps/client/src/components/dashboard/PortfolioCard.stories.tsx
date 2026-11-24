import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { demoPortfolios } from '@/stories/fixtures';
import { PortfolioCard } from './PortfolioCard';

const meta = {
  title: 'Dashboard/PortfolioCard',
  component: PortfolioCard,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  args: {
    portfolio: demoPortfolios[0],
    onManage: fn(),
    onDelete: fn(),
  },
  decorators: [(Story) => <div style={{ maxWidth: 520 }}><Story /></div>],
} satisfies Meta<typeof PortfolioCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithAssets: Story = {};

export const Empty: Story = {
  args: { portfolio: { ...demoPortfolios[0], name: 'New portfolio', assets: [] } },
};

export const LongName: Story = {
  args: { portfolio: { ...demoPortfolios[1], name: 'Retirement account (IKE) – conservative allocation 2040' } },
};

export const DeleteDoesNotOpen: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /Delete portfolio/ }));
    await expect(args.onDelete).toHaveBeenCalledWith('p1');
    await expect(args.onManage).not.toHaveBeenCalled();
  },
};
