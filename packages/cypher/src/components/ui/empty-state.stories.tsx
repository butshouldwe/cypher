import type { Meta, StoryObj } from '@storybook/react';
import { EmptyState } from './empty-state';
import { Link } from './link';

const meta = {
  title: 'Feedback/Empty State',
  component: EmptyState,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof EmptyState>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    className: 'w-full max-w-[34rem]',
    status: 'Status — composing',
    title: 'The first question is being written.',
    description: 'butshouldwe opens with a question worth the name — not a launch announcement.',
    actions: (
      <>
        <Link href="#" tone="mono">
          RSS →
        </Link>
        <Link href="#" tone="mono">
          llms.txt →
        </Link>
      </>
    ),
  },
};

export const NoGhost: Story = {
  args: {
    className: 'w-full max-w-[34rem]',
    ghost: false,
    title: 'No matching records.',
    description: 'Loosen a filter or search a broader corner.',
  },
};

// Static composite: the representative story is the whole snapshot surface.
export const Snapshot: Story = {
  ...Default,
  parameters: { chromatic: { disableSnapshot: false } },
};
