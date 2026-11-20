import type { Meta, StoryObj } from '@storybook/react';
import { FluidCursor } from './fluid-cursor';

/*
 * FluidCursor — GPU fluid sim following the pointer, dyed from the theme
 * accent. Move the mouse over the frame. Disabled under reduced motion.
 */
const meta = {
  title: 'Expressive/Interaction/Fluid Cursor',
  component: FluidCursor,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
} satisfies Meta<typeof FluidCursor>;
export default meta;
type Story = StoryObj<typeof meta>;

export const AccentDyed: Story = {
  render: (args) => (
    <div className="relative grid h-svh place-items-center bg-canvas">
      <FluidCursor {...args} className="absolute inset-0 -z-0" />
      <div className="pointer-events-none relative z-10 text-center">
        <p className="font-mono text-[0.62rem] font-medium tracking-[0.16em] text-accent uppercase">
          Expressive · WebGL
        </p>
        <h1 className="mt-2 [font-family:var(--cy-logo-font)] text-[clamp(2.5rem,8vw,5rem)] text-ink">
          move to disturb<span className="text-accent italic">.</span>
        </h1>
        <p className="mt-3 font-body text-ink-muted">
          The fluid is dyed from <code>--cy-accent</code>. Switch themes and it re-tints.
        </p>
      </div>
    </div>
  ),
};

export const Spectrum: Story = {
  args: { colorSource: 'spectrum' },
  render: AccentDyed.render!, // AccentDyed always defines render, above
};

// No Snapshot story: a fluid-simulation canvas that tracks the pointer — a static frame would lie.
