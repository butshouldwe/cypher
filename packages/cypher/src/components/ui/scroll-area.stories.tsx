import type { Meta, StoryObj } from '@storybook/react';
import { ScrollArea } from './scroll-area';
import { Text } from './text';

const meta = {
  title: 'Layout/Scroll Area',
  component: ScrollArea,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof ScrollArea>;
export default meta;
type Story = StoryObj<typeof meta>;

export const LongContent: Story = {
  render: () => (
    <ScrollArea className="h-48 w-80 rounded-surface border border-line bg-paper-raised p-4">
      {Array.from({ length: 12 }).map((_, i) => (
        <Text key={i} variant="body" className="mb-3 text-[0.95rem]">
          Entry {String(i + 1).padStart(3, '0')} — every claim argues for its place before it ships.
        </Text>
      ))}
    </ScrollArea>
  ),
};

export const Snapshot: Story = {
  ...LongContent,
  parameters: { chromatic: { disableSnapshot: false } },
};
