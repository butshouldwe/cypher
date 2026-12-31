// TODO(token): allow 12px — specimen and fixture values have no semantic token equivalent.
import { useState, type CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { springPresets, springStyle, type SpringPreset } from '@/lib/spring';

/**
 * @summary Tune CSS springs and respect reduced motion with MotionProvider for Motion animations.
 * @example
 * import { MotionProvider } from '@butshouldwe/cypher';
 * <MotionProvider><App /></MotionProvider>
 */
const meta = {
  title: 'Expressive/Motion/Spring',
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: { description: { component: '' } },
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj;

function SpringPlate({ preset }: { preset: SpringPreset }) {
  const [across, setAcross] = useState(false);
  return (
    <button
      type="button"
      onClick={() => setAcross((value) => !value)}
      className="flex w-72 cursor-pointer flex-col gap-3 rounded-surface border border-line bg-paper p-4 text-left"
    >
      <span className="font-mono text-[0.65rem] tracking-[0.14em] text-ink-muted uppercase">
        {preset} · click
      </span>
      <span
        style={springStyle(preset) as CSSProperties}
        className={[
          'block size-6 rounded-control bg-accent',
          'transition-transform duration-[var(--cy-spring-dur)] ease-[var(--cy-spring-ease)]',
          'motion-reduce:transition-none',
          across ? 'translate-x-56' : 'translate-x-0',
        ].join(' ')}
      />
    </button>
  );
}

/** The three intent presets — same distance, different physics. */
export const Presets: Story = {
  render: () => (
    <div className="flex flex-col gap-4 p-8">
      {(Object.keys(springPresets) as SpringPreset[]).map((preset) => (
        <SpringPlate key={preset} preset={preset} />
      ))}
    </div>
  ),
};

/** Custom physics: heavier mass, thrown with initial velocity. */
export const Custom: Story = {
  render: () => {
    const style = springStyle({ stiffness: 140, damping: 14, mass: 1.4, velocity: 8 });
    return (
      <div
        style={style as CSSProperties}
        className="size-10 rounded-surface bg-accent transition-transform duration-[var(--cy-spring-dur)] ease-[var(--cy-spring-ease)] hover:translate-y-[-12px] motion-reduce:transition-none"
      />
    );
  },
};

/** Reduced motion: the transition is cut; state changes land instantly. */
export const ReducedMotion: Story = {
  render: () => <SpringPlate preset="standard" />,
  parameters: {
    docs: {
      description: {
        story: 'With prefers-reduced-motion, motion-reduce:transition-none drops the tween.',
      },
    },
  },
};

// No Snapshot story: spring physics played on interaction — a static frame would lie.
