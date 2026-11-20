import type { Meta, StoryObj } from '@storybook/react';
import { CpuPressure } from './cpu-pressure';

const meta = {
  title: 'Expressive/Gauges/CPU Pressure',
  component: CpuPressure,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof CpuPressure>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Steps fill with the Compute Pressure tier; the tint jumps to flag at
 * serious/critical via an equality style query. Chromium-only and
 * secure-context-gated, so most browsers viewing this story render
 * Unavailable below, not this one.
 */
export const Default: Story = { render: () => <CpuPressure /> };

export const Labeled: Story = { render: () => <CpuPressure label="worker" /> };

/**
 * Compute Pressure API absent — the state most browsers actually render
 * today. A dashed step and a ghost `?`, never a fabricated "nominal"
 * reading nobody took, and an accessible name that says "unknown" rather
 * than the calm-and-fine reading a rested gauge would otherwise imply.
 */
export const Unavailable: Story = { render: () => <CpuPressure label="worker" /> };

// No Snapshot story: a live compute-pressure readout — a static frame would lie.
