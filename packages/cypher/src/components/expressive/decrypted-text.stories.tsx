// TODO(token): allow 420px, 680px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { DecryptedText } from './decrypted-text';
import { InteractiveGrid } from './interactive-grid';

const meta = {
  title: 'Expressive/Motion/Decrypted Text',
  component: DecryptedText,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
} satisfies Meta<typeof DecryptedText>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Decode: Story = {
  args: { text: 'evidence beats vibes', trigger: 'mount' },
  render: (args) => (
    <div className="text-2xl">
      <DecryptedText {...args} />
    </div>
  ),
};
export const OnHover: Story = {
  args: { text: 'but should we?', trigger: 'hover' },
  render: (args) => (
    <div className="cursor-pointer text-3xl [font-family:var(--cy-logo-font)]">
      <DecryptedText {...args} />
    </div>
  ),
};
export const Grid: StoryObj = {
  render: () => (
    <div className="relative h-[420px] w-[680px] overflow-hidden rounded-surface border border-line bg-canvas">
      <InteractiveGrid />
      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <p className="font-mono text-[0.7rem] tracking-[0.14em] text-ink-muted uppercase">
          move across the ledger
        </p>
      </div>
    </div>
  ),
};

// No Snapshot story: a per-frame character scramble (time-dependent) — a static frame would lie.
