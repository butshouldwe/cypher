import type { Meta, StoryObj } from '@storybook/react';
import { NetworkBadge } from './network-badge';

const meta = {
  title: 'Feedback/Network Badge',
  component: NetworkBadge,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof NetworkBadge>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Four signal bars lit by --live-net-type (slow-2g lights one, 4g all four),
 * a save-data flag dot, and the whole badge dims when the connection drops —
 * every reaction a CSS calc, zero re-renders. The Network Information API is
 * Chromium-only, so most browsers viewing this story render Unavailable
 * below, not this one; the online dim (a separate, near-universal API)
 * stays real either way.
 */
export const Default: Story = { render: () => <NetworkBadge /> };

/** The label lands in both the visible badge and the accessible name. */
export const Labeled: Story = { render: () => <NetworkBadge label="api uplink" /> };

/**
 * Network Information API absent — the state most browsers actually render
 * today. The connection-derived bars and save-data dot become a dashed
 * swatch and a ghost `?`, never a fabricated full-strength reading; the
 * accessible name calls out "connection detail unknown" specifically,
 * because the online/offline dim next to it is still a real signal.
 */
export const Unavailable: Story = { render: () => <NetworkBadge label="api uplink" /> };

// No Snapshot story: a live connection readout (net type, save-data, online) — a static frame would lie.
