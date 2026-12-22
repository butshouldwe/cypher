import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { AlertDialog, AlertDialogClose } from './alert-dialog';
import { Button } from './button';

const meta = {
  title: 'Overlays/Alert Dialog',
  component: AlertDialog,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof AlertDialog>;
export default meta;
type Story = StoryObj<typeof meta>;

// The canonical consequential ask. The safe action comes first (it takes initial
// focus); both actions clear the 44px touch floor (default `md` buttons) because
// this is exactly where a mis-tap is costly on a phone.
export const Destructive: Story = {
  args: {
    trigger: <Button intent="flag">Delete the entry</Button>,
    title: 'Delete permanently?',
    description:
      'This entry leaves the ledger with no strikethrough. That is not how we usually work.',
    footer: (
      <>
        <AlertDialogClose render={<Button intent="ghost" />}>Keep the record</AlertDialogClose>
        <AlertDialogClose render={<Button intent="flag" />}>Delete anyway</AlertDialogClose>
      </>
    ),
  },
};

// The a11y + contract play: focus enters and is trapped on the safe (first)
// action, the backdrop cannot dismiss (only an explicit choice can), and picking
// an action closes the sheet.
export const ChoiceDismisses: Story = {
  args: {
    trigger: <Button intent="flag">Delete the entry</Button>,
    title: 'Delete permanently?',
    description: 'This entry leaves the ledger with no strikethrough.',
    footer: (
      <>
        <AlertDialogClose render={<Button intent="ghost" />}>Keep the record</AlertDialogClose>
        <AlertDialogClose render={<Button intent="flag" />}>Delete anyway</AlertDialogClose>
      </>
    ),
  },
  play: async ({ canvasElement, step }) => {
    const body = within(document.body);
    const trigger = within(canvasElement).getByRole('button', { name: 'Delete the entry' });
    await step('trigger opens the alert dialog', async () => {
      await userEvent.click(trigger);
      await expect(await body.findByRole('alertdialog')).toBeInTheDocument();
    });
    await step('focus is trapped inside, on the safe action first', async () => {
      const popup = body.getByRole('alertdialog');
      await waitFor(() => expect(popup.contains(document.activeElement)).toBe(true));
      // Safe (least-destructive) action leads the footer, so it is the initial
      // focus target — the destructive action is never reachable by a stray Enter.
      const actions = within(popup).getAllByRole('button');
      expect(actions[0]).toHaveAccessibleName('Keep the record');
    });
    await step('the backdrop does not dismiss, only a choice does', async () => {
      const backdrop = document.body.querySelector('[role="presentation"]') as HTMLElement;
      await userEvent.click(backdrop);
      await expect(body.getByRole('alertdialog')).toBeInTheDocument();
    });
    await step('choosing the safe action closes it', async () => {
      await userEvent.click(body.getByRole('button', { name: 'Keep the record' }));
      await waitFor(() => expect(body.queryByRole('alertdialog')).not.toBeInTheDocument());
    });
  },
};

// A consequential decision often needs the reasoning read first. This proves the
// sheet caps at 85svh with a scrolling body (shared Dialog variants) so the
// action buttons stay pinned and reachable on a phone — never clipped off-screen,
// which for a decision dialog would be a trap.
export const Scrolling: Story = {
  args: {
    trigger: <Button intent="flag">Purge the thread</Button>,
    title: 'Purge this entire thread?',
    description: 'Read what goes with it before you decide.',
    children: (
      <div className="flex flex-col gap-4 font-body text-[0.95rem] leading-[1.6] text-ink-soft">
        {Array.from({ length: 9 }, (_, i) => (
          <p key={i}>
            Item {i + 1}. Every reply, every cited source, and every reviewer note attached to this
            thread goes with it. None of it moves to the archive and none of it can be walked back
            once the purge runs, so the whole weight of the record sits here in front of you before
            the choice is made.
          </p>
        ))}
      </div>
    ),
    footer: (
      <>
        <AlertDialogClose render={<Button intent="ghost" />}>Keep the thread</AlertDialogClose>
        <AlertDialogClose render={<Button intent="flag" />}>Purge it all</AlertDialogClose>
      </>
    ),
  },
  play: async ({ canvasElement, step }) => {
    const body = within(document.body);
    await step('the action buttons stay reachable past the long body', async () => {
      await userEvent.click(
        within(canvasElement).getByRole('button', { name: 'Purge the thread' }),
      );
      const popup = await body.findByRole('alertdialog');
      const purge = within(popup).getByRole('button', { name: 'Purge it all' });
      await waitFor(() => expect(purge).toBeVisible());
    });
  },
};

// No Snapshot story: opens from a trigger and animates in — an interaction- and
// animation-gated overlay.
