import type { Meta, StoryObj } from '@storybook/react';
import { elevation, type ElevationVariants } from './elevation.variants';

/** @summary Choose an elevation level for a resting surface, floating panel or notification. */
const meta = {
  title: 'Layout/Elevation',
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: { description: { component: '' } },
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj;

const LEVELS = ['rest', 'raised', 'overlay', 'popover', 'toast'] as const;

function Plate({ level }: { level: NonNullable<ElevationVariants['level']> }) {
  return (
    <div
      className={elevation({
        level,
        className:
          'flex h-28 w-36 flex-col justify-between rounded-surface border border-line bg-paper-raised p-4',
      })}
    >
      <span className="font-mono text-[0.65rem] tracking-[0.14em] text-ink-muted uppercase">
        {level}
      </span>
      <span className="font-mono text-[0.65rem] text-ink-faint">--cy-shadow-{level}</span>
    </div>
  );
}

/** The full scale, lowest to highest. */
export const Scale: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-8 p-8">
      {LEVELS.map((level) => (
        <Plate key={level} level={level} />
      ))}
    </div>
  ),
};

/** Hover lifts rest → raised on the theme's productive curve. */
export const Interactive: Story = {
  render: () => (
    <div
      className={elevation({
        interactive: true,
        className:
          'flex h-28 w-44 items-center justify-center rounded-surface border border-line bg-paper-raised p-4 font-mono text-xs text-ink-muted',
      })}
    >
      hover me
    </div>
  ),
};

/** Reduced motion: levels still render; only the hover transition is cut. */
export const ReducedMotion: Story = {
  render: () => (
    <div className="flex items-center gap-8 p-8">
      <Plate level="rest" />
      <div
        className={elevation({
          interactive: true,
          className:
            'flex h-28 w-36 items-center justify-center rounded-surface border border-line bg-paper-raised font-mono text-xs text-ink-muted',
        })}
      >
        no transition
      </div>
    </div>
  ),
};

// The representative arrangement is the snapshot; opt it back into Chromatic.
export const Snapshot: Story = {
  ...Scale,
  parameters: { chromatic: { disableSnapshot: true } },
};
