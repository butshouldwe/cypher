import type { Meta, StoryObj } from '@storybook/react';
import { Box } from './box';
import { Flex } from './flex';
import { Spacer } from './spacer';

const meta = {
  parameters: { chromatic: { disableSnapshot: true } },
  title: 'Layout/Spacer',
  component: Spacer,
  tags: ['autodocs'],
} satisfies Meta<typeof Spacer>;
export default meta;
type Story = StoryObj<typeof meta>;

export const FlexPush: Story = {
  render: () => (
    <Flex className="w-96" gap="tight">
      <Box surface="raised" bordered padding="tight">
        left
      </Box>
      <Spacer />
      <Box surface="raised" bordered padding="tight">
        pushed right
      </Box>
    </Flex>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...FlexPush,
  parameters: { chromatic: { disableSnapshot: false } },
};
