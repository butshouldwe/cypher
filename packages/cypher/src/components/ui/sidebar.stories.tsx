import type { Meta, StoryObj } from '@storybook/react';
import { AppShell } from './sidebar';
import { Text } from './text';

const nav = [
  {
    group: 'Records',
    items: [
      { id: 'ledger', label: 'The ledger', href: '#', active: true },
      { id: 'adr', label: 'Decision log', href: '#' },
    ],
  },
  {
    group: 'Lab',
    items: [
      { id: 'skills', label: 'Skills registry', href: '#' },
      { id: 'evals', label: 'Eval runs', href: '#' },
    ],
  },
];

const meta = {
  title: 'Complex/App Shell',
  component: AppShell,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    header: (
      <Text variant="title" className="text-[1rem]">
        butshouldwe<span className="text-accent italic">?</span>
      </Text>
    ),
    mobileTitle: 'The ledger',
    nav,
    footer: (
      <Text variant="meta" className="px-2">
        signed in as reader
      </Text>
    ),
    children: (
      <main className="p-8">
        <Text variant="headline">Main region</Text>
        <Text variant="body" className="mt-3 max-w-[52ch]">
          Collapse the rail with the button; below the lg breakpoint the nav becomes a drawer behind
          the ☰ control, and choosing an item closes it.
        </Text>
      </main>
    ),
  },
};

// The app shell renders static (rail expanded, first item active).
export const Snapshot: Story = {
  ...Default,
  parameters: { chromatic: { disableSnapshot: false } },
};
