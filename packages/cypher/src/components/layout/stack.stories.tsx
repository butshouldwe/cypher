import type { Meta, StoryObj } from '@storybook/react';
import { Box } from './box';
import { Stack } from './stack';

const meta = {
  parameters: { chromatic: { disableSnapshot: true } },
  title: 'Layout/Stack',
  component: Stack,
  tags: ['autodocs'],
} satisfies Meta<typeof Stack>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Gaps: Story = {
  render: () => (
    <div className="flex gap-10">
      {(['tight', 'base', 'loose'] as const).map((gap) => (
        <Stack key={gap} gap={gap} className="w-32">
          <Box surface="raised" bordered padding="tight">
            {gap}
          </Box>
          <Box surface="raised" bordered padding="tight">
            rhythm
          </Box>
          <Box surface="raised" bordered padding="tight">
            tokens
          </Box>
        </Stack>
      ))}
    </div>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...Gaps,
  parameters: { chromatic: { disableSnapshot: false } },
};
