import type { Meta, StoryObj } from '@storybook/react';
import { PropMatrix } from '@/stories/snapshot';
import { Progress } from './progress';
import { Text } from './text';

const meta = {
  title: 'Primitives/Progress',
  component: Progress,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  args: { value: null },
} satisfies Meta<typeof Progress>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Determinate: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Text as="span" variant="meta">
          strong · 68%
        </Text>
        <Progress value={68} aria-label="Evidence strength" />
      </div>
      <Progress value={100} aria-label="Complete" />
    </div>
  ),
};

export const Indeterminate: Story = {
  render: () => <Progress value={null} aria-label="Working" className="w-80" />,
};

// Determinate fills only — the indeterminate sweep animates, so it never snapshots.
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <PropMatrix
      rows={{ value: [0, 33, 68, 100] }}
      render={(props) => <Progress {...props} aria-label={`${props.value}%`} className="w-64" />}
    />
  ),
};
