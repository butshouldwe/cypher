import type { Meta, StoryObj } from '@storybook/react';
import { TracingBeam } from './tracing-beam';
import { ContainerScroll } from './container-scroll';

/** @summary Trace reading progress in the margin or reveal a panel as the reader scrolls. */
const meta = {
  title: 'Expressive/Motion/Scroll Story',
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: { description: { component: '' } },
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj;

const PARAGRAPHS = [
  'The claim arrives first, confident and unexamined. We write it down anyway — the ledger forgives nothing and forgets nothing.',
  'Evidence accumulates slowly. A benchmark here, a counterexample there. The margin line below is drawing itself at the pace you read.',
  'Somewhere in the middle the question changes shape. Not "can we" — that was never really the question — but the one this whole site is named after.',
  'By the time you reach the verdict, the trail behind you is complete: every step inked, every doubt on the record.',
];

/** The margin line draws with your reading position (scroll to see it). */
export const TracingBeamEssay: Story = {
  render: () => (
    <div className="mx-auto max-w-[var(--cy-measure)] py-24">
      <TracingBeam>
        <div className="flex flex-col gap-[var(--cy-stack-loose)]">
          {PARAGRAPHS.concat(PARAGRAPHS).map((text, i) => (
            <p
              key={i}
              className="text-[length:var(--cy-type-body-size)] leading-[var(--cy-type-body-leading)] text-ink-soft"
            >
              {text}
            </p>
          ))}
        </div>
      </TracingBeam>
    </div>
  ),
};

/** The plate stands up as you scroll into it. */
export const ContainerScrollPlate: Story = {
  render: () => (
    <div className="py-[60vh]">
      <ContainerScroll
        header={
          <h2 className="font-display text-[length:var(--cy-type-headline-size)] text-ink">
            The dashboard earns its keep
          </h2>
        }
      >
        <div className="grid h-72 place-items-center bg-canvas font-mono text-sm text-ink-muted">
          [ the product, standing up under scrutiny ]
        </div>
      </ContainerScroll>
      <div className="h-[60vh]" />
    </div>
  ),
};

/** Reduced motion / no scroll-timeline support: the settled end state. */
export const ReducedMotion: Story = {
  render: () => (
    <TracingBeam className="max-w-[var(--cy-measure)]">
      <p className="text-ink-soft">
        Under prefers-reduced-motion (or engines without animation-timeline) the line is simply
        complete — the trail exists, it just doesn't perform.
      </p>
    </TracingBeam>
  ),
};

// No Snapshot story: a scroll-driven progress beam — a static frame would lie.
