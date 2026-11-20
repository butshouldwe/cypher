import type { Meta, StoryObj } from '@storybook/react';
import { Box } from './box';
import { Center } from './center';

const meta = {
  parameters: { chromatic: { disableSnapshot: true } },
  title: 'Layout/Center',
  component: Center,
  tags: ['autodocs'],
} satisfies Meta<typeof Center>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Both: Story = {
  render: () => (
    <Center className="h-48 w-96 rounded-surface border border-dashed border-line-strong">
      <Box surface="raised" bordered padding="base">
        centered
      </Box>
    </Center>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...Both,
  parameters: { chromatic: { disableSnapshot: false } },
};
