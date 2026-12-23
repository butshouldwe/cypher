import type { Meta, StoryObj } from '@storybook/react';
import { expect, waitFor, within } from 'storybook/test';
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

// R3: a sticky bar can intercept pointer presses on an otherwise visible drawer.
export const MobileMenuOpen: Story = {
  ...Default,
  globals: { viewport: { value: 'mobile1', isRotated: false } },
  play: async ({ canvas, canvasElement, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open navigation' }));
    const doc = canvasElement.ownerDocument;
    const drawer = within(await within(doc.body).findByRole('dialog'));
    const title = drawer.getByRole('heading', { name: 'The ledger' });
    const close = drawer.getByRole('button', { name: /close/i });

    function hitCenter(target: HTMLElement) {
      const { x, y, width, height } = target.getBoundingClientRect();
      return target.contains(doc.elementFromPoint(x + width / 2, y + height / 2));
    }

    await waitFor(() =>
      expect({ title: hitCenter(title), close: hitCenter(close) }).toEqual({
        title: true,
        close: true,
      }),
    );
  },
};
