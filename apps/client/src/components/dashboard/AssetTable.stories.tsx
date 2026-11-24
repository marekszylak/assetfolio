import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';
import { demoPortfolios } from '@/stories/fixtures';
import { AssetTable } from './AssetTable';

const meta = {
  title: 'Dashboard/AssetTable',
  component: AssetTable,
  tags: ['autodocs'],
  parameters: { layout: 'padded' },
  args: {
    assets: demoPortfolios[0].assets,
    portfolioId: demoPortfolios[0].id,
    onEdit: fn(),
    onDelete: fn(),
  },
} satisfies Meta<typeof AssetTable>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = {
  args: { assets: [] },
};
