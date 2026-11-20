import type { Meta, StoryObj } from '@storybook/react';
import { VelocityText } from './velocity-text';

const meta = {
  title: 'Expressive/Motion/Velocity Text',
  component: VelocityText,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof VelocityText>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The headline leans into your scroll and settles upright when you stop:
 * prop-for-that's scroll-velocity source decays --live-scroll-velocity toward
 * zero on its own, and the skew is one clamped CSS calc gated by --cy-motion —
 * reduced motion never leans. Flick the page hard to see it tilt.
 */
export const LeansWithScroll: Story = {
  args: { text: 'momentum, on the record' },
  render: () => (
    <div className="bg-canvas">
      <div className="sticky top-0 z-10 border-b border-line bg-canvas/95 px-6 py-5">
        <VelocityText
          text="momentum, on the record"
          className="font-display text-[clamp(1.6rem,4vw,2.6rem)] text-ink"
        />
      </div>
      <div className="mx-auto flex max-w-[var(--cy-measure)] flex-col gap-[var(--cy-stack-loose)] px-6 py-16">
        {Array.from({ length: 10 }, (_, i) => (
          <p
            key={i}
            className="m-0 text-[length:var(--cy-type-body-size)] leading-[var(--cy-type-body-leading)] text-ink-soft"
          >
            Scroll fast and the headline above leans with you; stop and it stands back up. The
            source decays the velocity var on its own — the component holds no state and never
            re-renders, entry {i + 1} of the runway.
          </p>
        ))}
      </div>
    </div>
  ),
};

/** maxSkew caps the lean — 4 degrees reads as a nod instead of a lunge. */
export const SubtleLean: Story = {
  args: { text: 'barely moved' },
  render: () => (
    <div className="bg-canvas px-6 py-16 text-center">
      <VelocityText text="barely moved" maxSkew={4} className="font-display text-4xl text-ink" />
      <div className="h-[150vh]" />
    </div>
  ),
};

// No Snapshot story: skew rides live scroll velocity — a static frame would lie.
