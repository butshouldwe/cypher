import type { Meta, StoryObj } from '@storybook/react';
import { Box } from './box';
import { Container } from './container';

const meta = {
  title: 'Layout/Container',
  component: Container,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof Container>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Widths: Story = {
  render: () => (
    <div className="flex flex-col gap-6 py-6">
      <Container>
        <Box surface="raised" bordered padding="base">
          page frame
        </Box>
      </Container>
      <Container width="prose">
        <Box surface="raised" bordered padding="base">
          prose frame
        </Box>
      </Container>
    </div>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...Widths,
  parameters: { chromatic: { disableSnapshot: false } },
};
