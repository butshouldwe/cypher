import type { Meta, StoryObj } from '@storybook/react';
import { BatteryMeter } from './battery-meter';

const meta = {
  title: 'Expressive/Gauges/Battery Meter',
  component: BatteryMeter,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof BatteryMeter>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Fill rides --live-battery-level; the bolt fades in while charging. This is
 * also the honest-absence demo: the Battery Status API is Chromium-only and
 * shrinking, so most browsers viewing this story render Unavailable below,
 * not this one.
 */
export const Default: Story = { render: () => <BatteryMeter /> };

export const Labeled: Story = { render: () => <BatteryMeter label="host" /> };

/**
 * Battery Status API absent — the state most browsers actually render today.
 * A dashed reserve and a ghost `?` (the EmptyState grammar, at instrument
 * scale), never a fabricated full-and-unplugged reading, and an accessible
 * name that says "unknown" rather than implying a real one.
 */
export const Unavailable: Story = { render: () => <BatteryMeter label="host" /> };

// No Snapshot story: a live battery readout (level + charging) — a static frame would lie.
