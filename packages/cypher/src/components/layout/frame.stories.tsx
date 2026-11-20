import type { Meta, StoryObj } from '@storybook/react';
import { Frame } from './frame';
import { Text } from '../ui/text';

const meta = {
  parameters: { chromatic: { disableSnapshot: true } },
  title: 'Layout/Frame',
  component: Frame,
  tags: ['autodocs'],
} satisfies Meta<typeof Frame>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Plate: Story = {
  render: () => (
    <Frame
      figure="Fig. 03"
      caption="how a claim earns a yes"
      corner="Plate 003"
      className="max-w-lg"
    >
      <Text variant="body">
        The plate chrome frames diagrams, charts, and artifacts — Cypher's signature figure
        treatment, now a primitive.
      </Text>
    </Frame>
  ),
};

export const Bare: Story = {
  render: () => (
    <Frame className="max-w-lg">
      <Text variant="body">No caption — just the plate surface.</Text>
    </Frame>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...Plate,
  parameters: { chromatic: { disableSnapshot: false } },
};
