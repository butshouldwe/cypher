import { useMemo, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../ui/button';
import { Confetti, type ConfettiHandle } from './confetti';
import { useShake } from './use-shake';

const meta = {
  title: 'Expressive/Showcase/Confetti',
  component: Confetti,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Confetti>;
export default meta;
type Story = StoryObj<typeof meta>;

function CelebrateDemo() {
  const confetti = useRef<ConfettiHandle>(null);
  return (
    <div className="p-12">
      <Confetti ref={confetti} />
      <Button onClick={() => confetti.current?.burst()}>The eval passed</Button>
    </div>
  );
}

/** The honest celebration: click, physics, done. Palette reads the theme. */
export const Celebrate: Story = {
  render: () => <CelebrateDemo />,
};

function SideCannonsDemo() {
  const confetti = useRef<ConfettiHandle>(null);
  const fire = () => {
    confetti.current?.burst({
      origin: { x: 0.06, y: 0.7 },
      angle: -55,
      spread: 40,
      power: 1100,
      count: 90,
    });
    confetti.current?.burst({
      origin: { x: 0.94, y: 0.7 },
      angle: -125,
      spread: 40,
      power: 1100,
      count: 90,
    });
  };
  return (
    <div className="p-12">
      <Confetti ref={confetti} />
      <Button intent="secondary" onClick={fire}>
        Both margins agree
      </Button>
    </div>
  );
}

/** Side cannons — two angled bursts, lower power. */
export const SideCannons: Story = {
  render: () => <SideCannonsDemo />,
};

function FullShowDemo() {
  const confetti = useRef<ConfettiHandle>(null);
  return (
    <div className="p-12">
      <Confetti ref={confetti} />
      <Button onClick={() => confetti.current?.celebrate()}>We shipped the whole thing</Button>
    </div>
  );
}

/**
 * The full choreography via celebrate(): side cannons, a center geyser, two
 * encores, staggered over ~700ms. Depth bands, sideways drift, and the `?`
 * glyph slips are all visible here. Reduced motion: one still scatter.
 */
export const FullShow: Story = {
  render: () => <FullShowDemo />,
};

function SimulateShakeDemo() {
  const confetti = useRef<ConfettiHandle>(null);
  const [shakes, setShakes] = useState(0);
  const syntheticTarget = useMemo(() => new EventTarget(), []);
  useShake({
    target: syntheticTarget,
    onShake: () => {
      setShakes((count) => count + 1);
      confetti.current?.burst({ count: 100, spread: 120 });
    },
  });
  const simulate = () => {
    for (const x of [0, 30]) {
      const event = new Event('devicemotion');
      Object.assign(event, { accelerationIncludingGravity: { x, y: 0, z: 9.8 } });
      syntheticTarget.dispatchEvent(event);
    }
  };
  return (
    <div className="flex flex-col items-center gap-3 p-12">
      <Confetti ref={confetti} />
      <Button onClick={simulate}>Simulate shake</Button>
      <span className="font-mono text-xs text-ink-muted">shakes detected: {shakes}</span>
    </div>
  );
}

/**
 * Shake to celebrate. The hook listens on an injectable EventTarget — here
 * a synthetic one, so "shake" is a button. On a real phone pass nothing
 * (defaults to window); iOS 13+ needs requestPermission() inside the tap.
 */
export const SimulateShake: Story = {
  render: () => <SimulateShakeDemo />,
};

function ReducedMotionDemo() {
  const confetti = useRef<ConfettiHandle>(null);
  return (
    <div className="flex flex-col items-center gap-3 p-12">
      <Confetti ref={confetti} reducedMotion="still" />
      <Button intent="secondary" onClick={() => confetti.current?.burst()}>
        Celebrate (respects prefers-reduced-motion)
      </Button>
      <span className="max-w-xs text-center text-[length:var(--cy-type-annotation-size)] text-ink-muted">
        With reduced motion on, this paints a still scatter for a moment instead of animating.
      </span>
    </div>
  );
}

/**
 * Reduced motion: the same click paints one restrained, motionless scatter
 * that clears itself (reducedMotion="still"), or nothing at all ("none").
 */
export const ReducedMotion: Story = {
  render: () => <ReducedMotionDemo />,
};

// No Snapshot story: a physics burst on a canvas — a static frame would lie.
