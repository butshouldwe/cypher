import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../ui/button';
import { Cluster } from './cluster';
import { Text } from '../ui/text';

const meta = {
  parameters: { chromatic: { disableSnapshot: true } },
  title: 'Layout/Cluster',
  component: Cluster,
  tags: ['autodocs'],
} satisfies Meta<typeof Cluster>;
export default meta;
type Story = StoryObj<typeof meta>;

export const HeaderRow: Story = {
  render: () => (
    <Cluster className="w-[36rem]">
      <Text variant="headline">The decision log</Text>
      <Button intent="secondary" size="sm">
        theme: core ⇄
      </Button>
    </Cluster>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...HeaderRow,
  parameters: { chromatic: { disableSnapshot: false } },
};
