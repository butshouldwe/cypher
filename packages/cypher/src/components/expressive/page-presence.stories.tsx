import type { Meta, StoryObj } from '@storybook/react';
import { PagePresence } from './page-presence';

const meta = {
  title: 'Expressive/Ambient/Page Presence',
  component: PagePresence,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof PagePresence>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Click into another window or tab and watch it settle. --live-page-focused drives the rest; it eases back on return. */
export const Default: Story = {
  render: () => (
    <PagePresence className="max-w-sm rounded-surface border border-line bg-paper p-6 shadow-rest">
      <p className="font-mono text-[0.62rem] tracking-[0.14em] text-ink-muted uppercase">
        Ambient panel
      </p>
      <p className="mt-2 font-display text-xl text-ink">The interface rests when you look away.</p>
      <p className="mt-2 text-[length:var(--cy-type-annotation-size)] text-ink-muted">
        Focus another window: this dims and desaturates over one live var, no re-render.
      </p>
    </PagePresence>
  ),
};

// No Snapshot story: content keyed to page focus (environment state) — a static frame would lie.
