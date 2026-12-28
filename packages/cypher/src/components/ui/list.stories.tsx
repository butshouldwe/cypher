import type { Meta, StoryObj } from '@storybook/react';
import { PropMatrix } from '@/stories/snapshot';
import { List } from './list';

const meta = {
  title: 'Content/List',
  component: List,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  args: { items: [] },
} satisfies Meta<typeof List>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Markers: Story = {
  render: () => (
    <div className="flex w-[26rem] max-w-[calc(100vw-2rem)] flex-col gap-8">
      <List items={['Frame the question', 'Map the system', 'Pressure test']} />
      <List marker="number" items={['Parse the brief', 'Name the risks', 'Decide']} />
      <List marker="check" items={['Sources verified', 'Counterargument heard']} />
      <List marker="flag" items={['Benchmark mismatch', 'No rollback plan']} />
    </div>
  ),
};

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: true } },
  render: () => (
    <PropMatrix
      cols={{ marker: ['dash', 'number', 'check', 'flag'] }}
      render={(props) => <List {...props} items={['Frame', 'Map', 'Test']} />}
    />
  ),
};
