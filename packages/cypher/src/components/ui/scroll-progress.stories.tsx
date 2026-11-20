import type { Meta, StoryObj } from '@storybook/react';
import { ScrollProgress } from './scroll-progress';

const meta = {
  title: 'Navigation/Scroll Progress',
  component: ScrollProgress,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof ScrollProgress>;
export default meta;
type Story = StoryObj<typeof meta>;

const PARAGRAPHS = [
  'A claim is cheap. The moment it is written down, though, it starts to accrue obligations: a source, a counterexample survived, a reader who can retrace the steps.',
  'The hairline at the top of this page is the only honest progress bar we know how to draw — it measures nothing but how much of the record you have actually crossed.',
  'It rides the CSS scroll(root) timeline. No scroll listeners, no rAF loop, no state. The compositor moves it; the page never re-renders.',
  'Because it reflects scroll position — state the reader owns — it stays live under prefers-reduced-motion. Engines without scroll timelines hide it entirely rather than show a lying full bar.',
];

/** The accent hairline pinned to the viewport top tracks your position through the page — scroll to see it draw. */
export const Default: Story = {
  render: () => (
    <div className="bg-canvas">
      <ScrollProgress />
      <article className="mx-auto flex max-w-[var(--cy-measure)] flex-col gap-[var(--cy-stack-loose)] px-6 py-24">
        <h1 className="font-display text-[length:var(--cy-type-headline-size)] text-ink">
          How far through the argument are you?
        </h1>
        {PARAGRAPHS.concat(PARAGRAPHS).map((text, i) => (
          <p
            key={i}
            className="m-0 text-[length:var(--cy-type-body-size)] leading-[var(--cy-type-body-leading)] text-ink-soft"
          >
            {text}
          </p>
        ))}
      </article>
    </div>
  ),
};

// No Snapshot story: a scroll-position readout riding scroll(root) — a static frame would lie.
