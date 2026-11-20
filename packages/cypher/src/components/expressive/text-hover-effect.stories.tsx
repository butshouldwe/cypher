import type { Meta, StoryObj } from '@storybook/react';
import { TextHoverEffect } from './text-hover-effect';

const meta = {
  title: 'Expressive/Interaction/Text Hover Effect',
  component: TextHoverEffect,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof TextHoverEffect>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Outline text that floods with accent ink around the pointer — a clip-path
 * circle riding --th-x/--th-y — and floods fully on keyboard focus. The
 * outline copy is the real, readable text; the fill is presentation. Reduced
 * motion drops the flood transition: hover and focus still fill, instantly.
 */
export const Default: Story = {
  args: { text: 'prove it?' },
  render: () => (
    <TextHoverEffect
      text="prove it?"
      className="text-[clamp(3rem,8vw,6rem)] font-[var(--cy-type-display-weight)] tracking-[var(--cy-type-display-tracking)]"
    />
  ),
};

/** A tighter radius keeps the reveal to a reading-lamp pool around the pointer. */
export const TightRadius: Story = {
  args: { text: 'closer, then' },
  render: () => <TextHoverEffect text="closer, then" radius={48} className="text-6xl" />,
};

/** Tab to it: keyboard focus floods the whole word — no pointer required. */
export const KeyboardFlood: Story = {
  args: { text: 'still ours to answer' },
  render: () => <TextHoverEffect text="still ours to answer" className="text-5xl" />,
};

// No Snapshot story: a pointer-tracked ink flood — a static frame would lie.
