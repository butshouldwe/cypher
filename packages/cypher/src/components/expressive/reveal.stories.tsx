import type { Meta, StoryObj } from '@storybook/react';
import { Reveal, TextReveal } from './reveal';

const meta = {
  title: 'Expressive/Motion/Reveal',
  component: Reveal,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'padded' },
  tags: ['autodocs'],
} satisfies Meta<typeof Reveal>;
export default meta;
type Story = StoryObj<typeof meta>;

function Exhibit({ title, body }: { title: string; body: string }) {
  return (
    <div className="max-w-md rounded-surface border border-line bg-paper p-6">
      <h3 className="font-display text-[length:var(--cy-type-title-size)] text-ink">{title}</h3>
      <p className="mt-2 text-[length:var(--cy-type-annotation-size)] text-ink-muted">{body}</p>
    </div>
  );
}

/** Scroll each into view. Box wipes, blur focuses, rise settles. */
export const ThreeEffects: Story = {
  render: () => (
    <div className="flex flex-col gap-[40vh] py-[30vh]">
      <Reveal effect="box">
        <Exhibit title="Box" body="An accent panel wipes off the finding, left to right." />
      </Reveal>
      <Reveal effect="blur">
        <Exhibit title="Blur" body="The evidence comes into focus as you reach it." />
      </Reveal>
      <Reveal effect="rise">
        <Exhibit title="Rise" body="The card settles up into place. Nothing showy." />
      </Reveal>
    </div>
  ),
};

/** Word-by-word assembly; the full sentence stays readable to a screen reader. */
export const Sentence: Story = {
  render: () => (
    <div className="py-[20vh]">
      <TextReveal
        text="Evidence beats vibes, and the ledger remembers both."
        className="max-w-[var(--cy-measure)] font-display text-[length:var(--cy-type-headline-size)] leading-[var(--cy-type-headline-leading)] text-ink"
      />
    </div>
  ),
};

/** delay + once=false: replays every time it enters. */
export const Replaying: Story = {
  render: () => (
    <div className="py-[20vh]">
      <Reveal effect="rise" once={false} delay={120}>
        <Exhibit title="Replaying" body="Scroll away and back — it performs again (once=false)." />
      </Reveal>
    </div>
  ),
};

/** Reduced motion: everything is simply present and readable. */
export const ReducedMotion: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <Reveal effect="box">
        <Exhibit
          title="Reduced motion"
          body="Hidden states are overridden; the wipe panel never renders."
        />
      </Reveal>
      <TextReveal text="The sentence is just present." className="text-ink" />
    </div>
  ),
};

// No Snapshot story: scroll-triggered entrance animations (hidden until in view) — a static frame would lie.
