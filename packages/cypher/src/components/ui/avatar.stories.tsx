import type { Meta, StoryObj } from '@storybook/react';
import { PropMatrix } from '@/stories/snapshot';
import { Avatar } from './avatar';

const meta = {
  title: 'Primitives/Avatar',
  component: Avatar,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Avatar>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Avatar size="sm" fallback="SD" />
      <Avatar size="md" fallback="BW" />
      <Avatar size="lg" fallback="?" />
    </div>
  ),
};

export const WithImage: Story = {
  args: {
    src: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"%3E%3Crect width="64" height="64" fill="%232352c8"/%3E%3Ctext x="32" y="44" font-size="36" font-family="Georgia" font-style="italic" text-anchor="middle" fill="white"%3E%3F%3C/text%3E%3C/svg%3E',
    alt: 'butshouldwe',
    fallback: 'BW',
  },
};

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <PropMatrix
      cols={{ size: ['sm', 'md', 'lg'] }}
      render={(props) => <Avatar {...props} fallback="?" />}
    />
  ),
};
