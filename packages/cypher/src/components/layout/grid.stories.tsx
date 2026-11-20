import type { Meta, StoryObj } from '@storybook/react';
import { Box } from './box';
import { Grid } from './grid';

const meta = {
  parameters: { chromatic: { disableSnapshot: true } },
  title: 'Layout/Grid',
  component: Grid,
  tags: ['autodocs'],
} satisfies Meta<typeof Grid>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AutoFit: Story = {
  render: () => (
    <Grid className="w-full min-w-[40rem]">
      {Array.from({ length: 5 }).map((_, i) => (
        <Box key={i} surface="raised" bordered padding="base">
          cell {i + 1}
        </Box>
      ))}
    </Grid>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...AutoFit,
  parameters: { chromatic: { disableSnapshot: false } },
};
