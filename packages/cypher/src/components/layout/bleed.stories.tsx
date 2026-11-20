import type { Meta, StoryObj } from '@storybook/react';
import { Bleed } from './bleed';
import { Box } from './box';
import { Container } from './container';

const meta = {
  title: 'Layout/Bleed',
  component: Bleed,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof Bleed>;
export default meta;
type Story = StoryObj<typeof meta>;

export const InlineBleed: Story = {
  render: () => (
    <Container className="py-8">
      <Box surface="raised" bordered padding="base">
        inside the gutters
      </Box>
      <Bleed className="my-4">
        <Box surface="pressed" padding="base">
          full bleed to the page edge
        </Box>
      </Bleed>
      <Box surface="raised" bordered padding="base">
        back inside
      </Box>
    </Container>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...InlineBleed,
  parameters: { chromatic: { disableSnapshot: false } },
};
