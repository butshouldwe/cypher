import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';
import { cn } from '@/lib/cn';
import { Gallery, Specimen } from '@/stories/snapshot';
import { Switch } from './switch';
import { Text } from './text';

const meta = {
  title: 'Primitives/Switch',
  component: Switch,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Switch>;
export default meta;
type Story = StoryObj<typeof meta>;

// Base UI wires aria-labelledby to a wrapping <label>, so the visible Text is
// the accessible name; no aria-label is needed when a label is present.
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-3.5">
      <label className="flex cursor-pointer items-center gap-3">
        <Switch />
        <Text as="span" variant="body" className="text-[0.95rem]">
          Off
        </Text>
      </label>
      <label className="flex cursor-pointer items-center gap-3">
        <Switch defaultChecked />
        <Text as="span" variant="body" className="text-[0.95rem]">
          On
        </Text>
      </label>
      <label className="flex items-center gap-3">
        <Switch disabled />
        <Text as="span" variant="body" className="text-[0.95rem] opacity-45">
          Disabled
        </Text>
      </label>
    </div>
  ),
};

// The mobile-first pattern: each row is a full-width label at the 44px target
// floor (--cy-target-min), so the whole row is the tap surface, not just the
// small control. Tapping anywhere on a row flips its switch.
export const SettingsList: Story = {
  name: 'In a settings list',
  render: () => (
    <div className="w-72 overflow-hidden rounded-plate border border-line bg-paper">
      {[
        { id: 'motion', label: 'Reduce motion', on: true },
        { id: 'digest', label: 'Weekly digest', on: false },
        { id: 'profile', label: 'Public profile', on: false },
      ].map((row, i) => (
        <label
          key={row.id}
          className={cn(
            'flex min-h-[var(--cy-target-min)] cursor-pointer items-center justify-between gap-4 px-4',
            i > 0 && 'border-t border-line',
          )}
        >
          <Text as="span" variant="body" className="text-[0.9rem]">
            {row.label}
          </Text>
          <Switch defaultChecked={row.on} />
        </label>
      ))}
    </div>
  ),
};

export const TogglesOnClick: Story = {
  render: () => <Switch aria-label="notifications" />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const control = canvas.getByRole('switch', { name: 'notifications' });
    await step('starts off', () => expect(control).toHaveAttribute('aria-checked', 'false'));
    await step('click turns it on', async () => {
      await userEvent.click(control);
      await expect(control).toHaveAttribute('aria-checked', 'true');
    });
    await step('keyboard toggles it back', async () => {
      control.focus();
      await userEvent.keyboard(' ');
      await expect(control).toHaveAttribute('aria-checked', 'false');
    });
  },
};

export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery cols={3}>
      <Specimen label="off">
        <Switch aria-label="off" />
      </Specimen>
      <Specimen label="on">
        <Switch aria-label="on" defaultChecked />
      </Specimen>
      <Specimen label="disabled">
        <Switch aria-label="disabled" disabled />
      </Specimen>
    </Gallery>
  ),
};
