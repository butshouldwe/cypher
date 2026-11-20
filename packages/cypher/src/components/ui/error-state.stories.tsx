import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './button';
import { ErrorState } from './error-state';
import { Link } from './link';

const meta = {
  title: 'Feedback/Error State',
  component: ErrorState,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof ErrorState>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    className: 'w-full max-w-[34rem]',
    flag: 'ledger unreachable',
    title: 'The writing exists. This connection doesn’t.',
    description: 'The content layer failed to load. The essays themselves are fine.',
    actions: (
      <>
        <Button intent="secondary" size="md">
          Reload
        </Button>
        <Link href="#" tone="mono">
          Open the ledger →
        </Link>
      </>
    ),
  },
};

// Static composite: the representative story is the whole snapshot surface.
export const Snapshot: Story = {
  ...Default,
  parameters: { chromatic: { disableSnapshot: false } },
};
