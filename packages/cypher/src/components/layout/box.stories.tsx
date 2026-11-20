import type { Meta, StoryObj } from '@storybook/react';
import { Box } from './box';

const meta = {
  parameters: { chromatic: { disableSnapshot: true } },
  title: 'Layout/Box',
  component: Box,
  tags: ['autodocs'],
} satisfies Meta<typeof Box>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Surfaces: Story = {
  render: () => (
    <div className="flex flex-wrap gap-4">
      <Box surface="canvas" bordered padding="base">
        canvas
      </Box>
      <Box surface="paper" bordered padding="base">
        paper
      </Box>
      <Box surface="raised" bordered padding="base">
        raised
      </Box>
      <Box surface="pressed" bordered padding="base">
        pressed
      </Box>
    </div>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...Surfaces,
  parameters: { chromatic: { disableSnapshot: false } },
};
