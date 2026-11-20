import type { Meta, StoryObj } from '@storybook/react';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { DatePicker } from './date-picker';
import { Label } from './label';

const meta = {
  title: 'Complex/Date Picker',
  component: DatePicker,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof DatePicker>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Single: Story = {
  render: () => (
    <div className="flex w-72 flex-col gap-2 pb-80">
      <Label htmlFor="published">Published on</Label>
      <DatePicker id="published" defaultValue={new Date(2026, 2, 22)} />
    </div>
  ),
};

export const Range: Story = {
  render: () => (
    <div className="w-80 pb-80">
      <DatePicker mode="range" aria-label="Review window" placeholder="Review window…" />
    </div>
  ),
};

export const PicksADate: Story = {
  render: () => (
    <div className="w-72 pb-80">
      <DatePicker aria-label="Published on" defaultValue={new Date(2026, 2, 22)} />
    </div>
  ),
  play: async ({ canvasElement, step }) => {
    const trigger = within(canvasElement).getByRole('button', { name: 'Published on' });
    await step('trigger opens the named calendar dialog', async () => {
      await userEvent.click(trigger);
      // The calendar portals to <body>, so query the dialog via screen.
      await expect(
        await screen.findByRole('dialog', { name: 'Choose a date' }),
      ).toBeInTheDocument();
    });
    await step('picking a day commits it and closes the popover', async () => {
      await userEvent.click(await screen.findByRole('button', { name: /March 15, 2026/ }));
      await expect(trigger).toHaveTextContent('Mar 15, 2026');
      // Base UI animates the close, so wait for the dialog to leave the DOM.
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    });
  },
};

// No Snapshot story: the calendar is a popover opened from the trigger (and the
// month grid itself is covered by Calendar's own Snapshot).
