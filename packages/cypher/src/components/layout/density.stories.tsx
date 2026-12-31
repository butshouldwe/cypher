import type { Meta, StoryObj } from '@storybook/react';
import { Stack } from './stack';

/** @summary Compare data-density settings to tighten vertical spacing without shrinking tap targets. */
const meta = {
  title: 'Layout/Density',
  parameters: {
    chromatic: { disableSnapshot: true },
    layout: 'padded',
    docs: { description: { component: '' } },
  },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj;

function Ledger() {
  return (
    <Stack
      gap="base"
      className="w-64 rounded-surface border border-line bg-paper p-[var(--cy-stack)]"
    >
      {['Question logged', 'Evidence gathered', 'Verdict drafted'].map((row) => (
        <div
          key={row}
          className="rounded-plate border border-line bg-paper-raised px-3 py-[var(--cy-stack-tight)]"
        >
          <span className="text-[length:var(--cy-type-annotation-size)] text-ink-soft">{row}</span>
        </div>
      ))}
    </Stack>
  );
}

/**
 * The same subtree, three density modes. data-density modulates the rhythm
 * tokens (--cy-stack*, --cy-section-block) via --cy-density — no component
 * changes, gutters and tap targets untouched.
 */
export const Modes: Story = {
  render: () => (
    <div className="flex flex-wrap items-start gap-8">
      <div>
        <p className="mb-2 font-mono text-[0.65rem] tracking-[0.14em] text-ink-muted uppercase">
          default
        </p>
        <Ledger />
      </div>
      <div data-density="cozy">
        <p className="mb-2 font-mono text-[0.65rem] tracking-[0.14em] text-ink-muted uppercase">
          data-density=cozy
        </p>
        <Ledger />
      </div>
      <div data-density="compact">
        <p className="mb-2 font-mono text-[0.65rem] tracking-[0.14em] text-ink-muted uppercase">
          data-density=compact
        </p>
        <Ledger />
      </div>
    </div>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...Modes,
  parameters: { chromatic: { disableSnapshot: true } },
};
