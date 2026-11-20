import type { Meta, StoryObj } from '@storybook/react';
import { LoadingState } from './loading-state';

const meta = {
  title: 'Feedback/Loading State',
  component: LoadingState,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof LoadingState>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Inline: Story = {};
export const Block: Story = {
  args: { block: true, label: 'assembling the ledger…', className: 'w-80' },
};

// No Snapshot story: LoadingState runs an infinite indeterminate stroke
// (animate-[cy-indeterminate…]); a static frame would misrepresent it.
