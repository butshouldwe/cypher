import type { Meta, StoryObj } from '@storybook/react';
import { Lens } from './lens';

const meta = {
  title: 'Expressive/Interaction/Lens',
  component: Lens,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Lens>;
export default meta;
type Story = StoryObj<typeof meta>;

function Schematic() {
  return (
    <div className="grid h-72 w-full max-w-[30rem] grid-cols-3 gap-3 bg-canvas p-6">
      {['ingest', 'reason', 'verify', 'route', 'act', 'log'].map((node) => (
        <div
          key={node}
          className="flex items-center justify-center rounded-plate border border-line-strong bg-paper font-mono text-[0.65rem] tracking-[0.12em] text-ink-soft uppercase"
        >
          {node}
        </div>
      ))}
      <p className="col-span-3 self-end text-[0.6rem] leading-relaxed text-ink-faint">
        FIG 3.1. The loop, annotated in six-point type that begs for a loupe. Hover to inspect the
        fine print the way an architect would: closely, and on the record.
      </p>
    </div>
  );
}

/** Hover: the loupe magnifies whatever sits under the pointer, in place. */
export const OverSchematic: Story = {
  args: { children: <Schematic /> },
  render: () => (
    <Lens>
      <Schematic />
    </Lens>
  ),
};

/** Tighter loupe, stronger glass. */
export const StrongGlass: Story = {
  args: { children: <Schematic /> },
  render: () => (
    <Lens zoom={2.6} size={120}>
      <Schematic />
    </Lens>
  ),
};

/** Positional tool, not an animation: reduced motion only drops the fade. */
export const ReducedMotion: Story = {
  args: { children: <Schematic /> },
  render: () => (
    <Lens>
      <Schematic />
    </Lens>
  ),
};

// No Snapshot story: a magnifier that follows the pointer — a static frame would lie.
