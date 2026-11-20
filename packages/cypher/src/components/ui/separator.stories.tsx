import type { Meta, StoryObj } from '@storybook/react';
import { Gallery, Specimen } from '@/stories/snapshot';
import { Separator } from './separator';
import { Text } from './text';

const meta = {
  title: 'Primitives/Separator',
  component: Separator,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Separator>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Rules: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-4">
      <Text variant="body">Above the hairline</Text>
      <Separator />
      <Text variant="body">Between rules</Text>
      <Separator weight="strong" />
      <div className="flex h-8 items-center gap-4">
        <Text as="span" variant="meta">
          left
        </Text>
        <Separator orientation="vertical" />
        <Text as="span" variant="meta">
          right
        </Text>
      </div>
    </div>
  ),
};

// Gallery, not a matrix: horizontal rules need width, vertical rules need height.
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={2}>
      <Specimen label="horizontal · hairline">
        <div className="w-40">
          <Separator />
        </div>
      </Specimen>
      <Specimen label="horizontal · strong">
        <div className="w-40">
          <Separator weight="strong" />
        </div>
      </Specimen>
      <Specimen label="vertical · hairline">
        <div className="h-16">
          <Separator orientation="vertical" />
        </div>
      </Specimen>
      <Specimen label="vertical · strong">
        <div className="h-16">
          <Separator orientation="vertical" weight="strong" />
        </div>
      </Specimen>
    </Gallery>
  ),
};
