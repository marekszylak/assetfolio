import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, userEvent, within } from 'storybook/test';
import { demoChartData } from '@/stories/fixtures';
import { PieChartView } from './PieChartView';
import { BarChartView } from './BarChartView';

const formatDate = (d: string | Date) => new Date(d).toLocaleDateString('en-GB');

const meta = {
  title: 'Dashboard/Charts',
  component: PieChartView,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'D3 allocation charts. Every slice / bar is focusable, has an accessible name with value and share, and can be activated with Enter or Space.',
      },
    },
  },
  args: {
    data: demoChartData(),
    currencySymbol: '$',
    isDark: false,
    formatDate,
    onAssetClick: fn(),
  },
} satisfies Meta<typeof PieChartView>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Pie: Story = {};

export const Bar: Story = {
  render: (args) => (
    <div style={{ width: 560 }}>
      <BarChartView {...args} />
    </div>
  ),
};

export const KeyboardActivation: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const slices = await canvas.findAllByRole('button');
    slices[0].focus();
    await userEvent.keyboard('{Enter}');
    await expect(args.onAssetClick).toHaveBeenCalledTimes(1);
  },
};
