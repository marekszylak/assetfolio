import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { demoPortfolios } from '@/stories/fixtures';
import { PortfolioList } from './PortfolioList';

const meta = {
  title: 'Dashboard/PortfolioList',
  component: PortfolioList,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  args: {
    portfolios: demoPortfolios,
    onCreateClick: fn(),
    onManage: fn(),
    onDelete: fn(),
  },
} satisfies Meta<typeof PortfolioList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const EmptyState: Story = {
  args: { portfolios: [] },
};

export const ApiError: Story = {
  args: { error: { status: 500 } },
};
