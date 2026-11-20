import type { Meta, StoryObj } from '@storybook/react';
import { Divided } from './divided';
import { Text } from '../ui/text';

const meta = {
  parameters: { chromatic: { disableSnapshot: true } },
  title: 'Layout/Divided',
  component: Divided,
  tags: ['autodocs'],
} satisfies Meta<typeof Divided>;
export default meta;
type Story = StoryObj<typeof meta>;

export const LedgerRows: Story = {
  render: () => (
    <Divided bookends="full" className="w-96">
      {['Frame the question', 'Map the system', 'Pressure test'].map((row) => (
        <div key={row} className="py-3">
          <Text variant="title">{row}</Text>
        </div>
      ))}
    </Divided>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...LedgerRows,
  parameters: { chromatic: { disableSnapshot: false } },
};
