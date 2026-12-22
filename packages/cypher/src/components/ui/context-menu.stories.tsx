import type { Meta, StoryObj } from '@storybook/react';
import { expect, fireEvent, userEvent, waitFor, within } from 'storybook/test';
import { ContextMenu } from './context-menu';
import { Text } from './text';

const meta = {
  title: 'Overlays/Context Menu',
  component: ContextMenu,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof ContextMenu>;
export default meta;
type Story = StoryObj<typeof meta>;

export const OnASurface: Story = {
  args: {
    items: [
      { label: 'Annotate', shortcut: '⌘A' },
      { label: 'Copy link' },
      { type: 'separator' },
      { label: 'Flag it' },
    ],
    children: (
      <div className="grid h-40 w-80 place-items-center rounded-surface border border-dashed border-line-strong">
        <Text variant="meta">right-click or long-press this plate</Text>
      </div>
    ),
  },
  play: async ({ canvasElement, step }) => {
    const body = within(document.body);
    const plate = within(canvasElement).getByText(/right-click or long-press/i);
    await step('contextmenu (right-click / long-press) opens the menu', async () => {
      fireEvent.contextMenu(plate);
      const annotate = await body.findByRole('menuitem', { name: /^Annotate/ });
      await waitFor(() => expect(annotate).toBeVisible());
    });
    await step('arrow keys rove the menu', async () => {
      await userEvent.keyboard('{ArrowDown}');
      await waitFor(() =>
        expect(body.getByRole('menuitem', { name: /^Annotate/ })).toHaveAttribute(
          'data-highlighted',
        ),
      );
    });
    await step('Escape dismisses and restores the page', async () => {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(body.queryByRole('menu')).not.toBeInTheDocument());
    });
  },
};

/**
 * A fuller menu: group label, submenus, a disabled row, shortcuts. Demonstrates
 * submenu reachability under a right-click / long-press surface, and hands the
 * shared menu grammar a long list to clamp and scroll on a phone.
 */
export const RowActions: Story = {
  args: {
    items: [
      { type: 'label', label: 'Ledger entry' },
      { label: 'Open', shortcut: '⌘O' },
      { label: 'Rename', shortcut: '⌘R' },
      { type: 'separator' },
      {
        label: 'Share',
        items: [{ label: 'Copy link' }, { label: 'Invite a reader' }],
      },
      {
        label: 'Move to',
        items: [{ label: 'Inbox' }, { label: 'Archive' }, { label: 'The ledger' }],
      },
      { type: 'separator' },
      { label: 'Export', disabled: true },
      { label: 'Retract', shortcut: '⌫' },
    ],
    children: (
      <div className="grid h-40 w-80 place-items-center rounded-surface border border-dashed border-line-strong">
        <Text variant="meta">right-click or long-press this row</Text>
      </div>
    ),
  },
};

// No Snapshot story: the menu is interaction-gated and portals on open, so only
// the static target plate would ever paint in a snapshot. Interaction is covered
// by the play function above and by context-menu.test.tsx.
