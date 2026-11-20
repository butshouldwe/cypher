import type { Meta, StoryObj } from '@storybook/react';
import { GradientField } from '../expressive/gradient-field';
import { SwipeStage } from './swipe-stage';

const meta = {
  title: 'Stretch/Swipe Stage',
  component: SwipeStage,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof SwipeStage>;
export default meta;
type Story = StoryObj<typeof meta>;

function Stage({ index, title, body }: { index: string; title: string; body: string }) {
  return (
    <div className="relative flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
      <span className="font-mono text-[0.65rem] tracking-[0.16em] text-ink-muted uppercase">
        {index}
      </span>
      <h2 className="max-w-[var(--cy-measure)] font-display text-[length:var(--cy-type-headline-size)] leading-[var(--cy-type-headline-leading)] text-ink">
        {title}
      </h2>
      <p className="max-w-md text-[length:var(--cy-type-annotation-size)] text-ink-muted">{body}</p>
    </div>
  );
}

/** Flick, wheel, arrows, PageUp/Down, Home/End, or the dot rail. */
export const FourStages: Story = {
  render: () => (
    <SwipeStage label="The argument">
      <Stage
        index="01: claim"
        title="Every capability is a question"
        body="Not can we. Should we. Swipe on."
      />
      <div className="relative h-full">
        <GradientField intensity="whisper" />
        <Stage
          index="02: evidence"
          title="The ledger holds what we found"
          body="Benchmarks, dissents, dates. All of it."
        />
      </div>
      <Stage
        index="03: dissent"
        title="Two voices disagreed"
        body="Their objections ride along, unedited."
      />
      <Stage
        index="04: verdict"
        title="Accepted, with conditions"
        body="And the conditions are enforceable."
      />
    </SwipeStage>
  ),
};

/** Reduced motion: identical navigation, instant landings. */
export const ReducedMotion: Story = {
  render: () => (
    <SwipeStage label="Stages">
      <Stage
        index="01"
        title="No smooth scrolling here"
        body="scroll-auto + behavior:auto under prefers-reduced-motion."
      />
      <Stage
        index="02"
        title="Still fully navigable"
        body="Keyboard, dots, flicks. All of it works."
      />
    </SwipeStage>
  ),
};

// No Snapshot story: a swipe-gesture stage driven by interaction — a static frame would lie.
