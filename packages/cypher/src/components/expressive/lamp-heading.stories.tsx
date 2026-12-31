import type { Meta, StoryObj } from '@storybook/react';
import { LampHeading } from './lamp-heading';
import { TextHoverEffect } from './text-hover-effect';

/** @summary Spotlight a section heading or fill a wordmark as the pointer moves over it. */
const meta = {
  title: 'Expressive/Showcase/Lamp & Wordmark',
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: { description: { component: '' } },
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj;

/** One dramatic section header — best on the dark themes. */
export const Lamp: Story = {
  render: () => (
    <div className="w-[42rem] bg-canvas py-16">
      <LampHeading eyebrow="Section 04" level={2}>
        The operations room comes online
      </LampHeading>
    </div>
  ),
};

/** The wordmark: outline text; ink floods around the pointer, fully on focus. */
export const Wordmark: Story = {
  render: () => (
    <TextHoverEffect
      text="butshouldwe?"
      className="text-[clamp(3rem,8vw,6rem)] font-[var(--cy-type-display-weight)] tracking-[var(--cy-type-display-tracking)]"
    />
  ),
};

/** Reduced motion: the lamp holds steady; the flood is instant, not animated. */
export const ReducedMotion: Story = {
  render: () => (
    <div className="flex flex-col items-center gap-12 py-8">
      <LampHeading level={3}>Steady light</LampHeading>
      <TextHoverEffect text="still ours" className="text-5xl" />
    </div>
  ),
};

// No Snapshot story: a lamp glow that breathes (infinite opacity loop) — a static frame would lie.
