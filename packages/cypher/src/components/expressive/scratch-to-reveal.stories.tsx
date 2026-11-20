import type { Meta, StoryObj } from '@storybook/react';
import { ScratchToReveal } from './scratch-to-reveal';

const meta = {
  title: 'Expressive/Interaction/Scratch To Reveal',
  component: ScratchToReveal,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof ScratchToReveal>;
export default meta;
type Story = StoryObj<typeof meta>;

function Verdict() {
  return (
    <div className="flex h-44 w-80 flex-col items-center justify-center gap-2 bg-paper-raised">
      <span className="font-mono text-[0.6rem] tracking-[0.16em] text-ink-muted uppercase">
        Verdict
      </span>
      <span className="font-display text-3xl text-affirm">Accepted</span>
      <span className="text-[length:var(--cy-type-annotation-size)] text-ink-muted">
        with two dissents on the record
      </span>
    </div>
  );
}

/** Scratch the foil (or press Reveal — keyboards get the same verdict). */
export const TheVerdict: Story = {
  args: { children: <Verdict /> },
  render: () => (
    <ScratchToReveal onReveal={() => console.info('revealed')}>
      <Verdict />
    </ScratchToReveal>
  ),
};

/** A stingier threshold: concede only after most of the foil is gone. */
export const StubbornFoil: Story = {
  args: { children: <Verdict /> },
  render: () => (
    <ScratchToReveal threshold={0.7} brushSize={18} coverLabel="Earn it">
      <Verdict />
    </ScratchToReveal>
  ),
};

/** Reduced motion: the foil is skipped and the verdict shows directly. */
export const ReducedMotion: Story = {
  args: { children: <Verdict /> },
  render: () => (
    <ScratchToReveal>
      <Verdict />
    </ScratchToReveal>
  ),
};

// No Snapshot story: an interactive scratch-off gesture — a static frame would lie.
