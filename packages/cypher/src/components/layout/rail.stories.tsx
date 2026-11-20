import type { Meta, StoryObj } from '@storybook/react';
import { Rail } from './rail';
import { Text } from '../ui/text';

const meta = {
  parameters: { chromatic: { disableSnapshot: true } },
  title: 'Layout/Rail',
  component: Rail,
  tags: ['autodocs'],
} satisfies Meta<typeof Rail>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AnnotatorRail: Story = {
  render: () => (
    <div className="grid w-[36rem] grid-cols-[1fr_12rem] gap-8">
      <div className="h-64 rounded-surface border border-dashed border-line-strong p-4">
        <Text variant="body">content column</Text>
      </div>
      <Rail>
        <Text variant="annotation" className="-rotate-1 block">
          the ledger is young — subscribe and watch the argument develop.
        </Text>
      </Rail>
    </div>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...AnnotatorRail,
  parameters: { chromatic: { disableSnapshot: false } },
};
