import type { Meta, StoryObj } from '@storybook/react';
import { HoverCard } from './hover-card';
import { Link } from './link';
import { Text } from './text';

const meta = {
  title: 'Overlays/Hover Card',
  component: HoverCard,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
  args: { children: null, content: null },
} satisfies Meta<typeof HoverCard>;
export default meta;
type Story = StoryObj<typeof meta>;

export const CitationPreview: Story = {
  render: () => (
    <Text variant="body" className="p-10">
      The argument builds on{' '}
      <HoverCard
        content={
          <>
            <Text variant="label" tone="accent">
              Note 042 · accepted
            </Text>
            <Text variant="body" className="mt-2 text-[0.9rem]">
              Cache frequently requested catalog entries. Keep product records in the database.
            </Text>
          </>
        }
      >
        <Link href="#">an earlier decision</Link>
      </HoverCard>
      .
    </Text>
  ),
};

// No Snapshot story: the card appears on hover and animates in — an
// interaction- and animation-gated overlay.
