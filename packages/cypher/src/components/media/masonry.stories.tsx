import type { Meta, StoryObj } from '@storybook/react';
import { PLATES } from '@/stories/plates';
import { MediaFrame } from './media-frame';
import { Masonry } from './masonry';

/*
 * §4 — balanced columns that never surrender reading order: a row-flow grid
 * with measured spans, so DOM order = reading order = tab order. Aspect-locked
 * MediaFrames mean heights are known before any media arrives — zero CLS.
 */
const meta = {
  title: 'Media/Masonry',
  component: Masonry,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'padded' },
  tags: ['autodocs'],
} satisfies Meta<typeof Masonry>;
export default meta;
type Story = StoryObj<typeof meta>;

const ASPECTS = ['3 / 4', '16 / 9', '1 / 1', '4 / 5', '3 / 2', '2 / 3', '16 / 9', '1 / 1'] as const;

/** Mixed aspects balance themselves; tab through it: focus walks reading order. */
export const MixedAspects: Story = {
  render: () => (
    <Masonry columnWidth="14rem">
      {ASPECTS.map((aspect, index) => {
        const source = PLATES[index % PLATES.length];
        if (!source) return null;
        return (
          <MediaFrame
            key={index}
            aspect={aspect}
            src={source.src}
            alt={source.caption}
            fig={index + 1}
            caption={`${source.caption} (${aspect})`}
          />
        );
      })}
    </Masonry>
  ),
};

/** Prose cards flow through the same engine: masonry is not only for images. */
export const NotOnlyImages: Story = {
  render: () => (
    <Masonry columnWidth="16rem" gap="1rem">
      {[
        'Evidence beats vibes.',
        'A theme is a world, and worlds have weather, dreams, and physics: the surface reacts, not just the sky.',
        'Clean reps win.',
        'Native scroll-snap is the engine; the clothes are the point. Progress becomes apparatus: etched ticks, phosphor blips, plate numbers.',
        'Ask the question.',
        'DOM order = reading order = tab order.',
      ].map((claim, index) => (
        <blockquote
          key={index}
          className="rounded-plate m-0 border border-line bg-paper-raised p-5 font-body text-[0.95rem] leading-[1.6] text-ink-soft"
        >
          {claim}
        </blockquote>
      ))}
    </Masonry>
  ),
};

// Static drawn frames at fixed aspects — deterministic layout, nothing loads.
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <div className="w-[44rem]">
      <Masonry columnWidth="12rem">
        {(['3 / 4', '1 / 1', '16 / 9', '2 / 3', '3 / 2', '1 / 1'] as const).map((aspect, index) => (
          <MediaFrame key={index} aspect={aspect} fig={index + 1} caption={aspect}>
            <div className="absolute inset-0 grid place-items-center bg-pressed font-mono text-ink-muted">
              {aspect}
            </div>
          </MediaFrame>
        ))}
      </Masonry>
    </div>
  ),
};
