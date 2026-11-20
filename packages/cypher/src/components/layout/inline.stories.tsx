import type { Meta, StoryObj } from '@storybook/react';
import { Inline } from './inline';
import { Text } from '../ui/text';

const meta = {
  parameters: { chromatic: { disableSnapshot: true } },
  title: 'Layout/Inline',
  component: Inline,
  tags: ['autodocs'],
} satisfies Meta<typeof Inline>;
export default meta;
type Story = StoryObj<typeof meta>;

export const TagRow: Story = {
  render: () => (
    <Inline className="max-w-xs">
      {['llm', 'architecture', 'risk', 'ai', 'design-systems', 'evals'].map((tag) => (
        <Text key={tag} as="span" variant="meta" className="lowercase">
          #{tag}
        </Text>
      ))}
    </Inline>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...TagRow,
  parameters: { chromatic: { disableSnapshot: false } },
};
