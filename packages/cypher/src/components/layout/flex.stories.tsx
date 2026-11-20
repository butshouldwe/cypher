import type { Meta, StoryObj } from '@storybook/react';
import { Box } from './box';
import { Flex } from './flex';

const meta = {
  parameters: { chromatic: { disableSnapshot: true } },
  title: 'Layout/Flex',
  component: Flex,
  tags: ['autodocs'],
} satisfies Meta<typeof Flex>;
export default meta;
type Story = StoryObj<typeof meta>;

export const JustifyBetween: Story = {
  render: () => (
    <Flex justify="between" align="center" className="w-96">
      <Box surface="raised" bordered padding="tight">
        start
      </Box>
      <Box surface="raised" bordered padding="tight">
        end
      </Box>
    </Flex>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...JustifyBetween,
  parameters: { chromatic: { disableSnapshot: false } },
};
