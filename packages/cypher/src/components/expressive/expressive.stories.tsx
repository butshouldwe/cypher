// TODO(token): allow #2352c8 — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { Text } from '../ui/text';
import { AnimatedCounter } from './animated-counter';
import { BloomMenu } from './bloom-menu';
import { BorderBeam } from './border-beam';
import { HeroCanvas } from './hero-canvas';
import { InteractiveGrid } from './interactive-grid';
import { Marquee } from './marquee';
import { ParallaxSection } from './parallax-section';
import { SlotText } from './slot-text';
import { SpotlightCard } from './spotlight-card';

/** @summary Add motion to counters, menus, headlines and cards in response to user interaction. */
const meta = {
  title: 'Expressive/Showcase/Felt UI',
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: { description: { component: '' } },
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const Beam: Story = {
  render: () => (
    <BorderBeam className="w-80 bg-paper-raised p-6">
      <Text variant="title">Live eval running</Text>
      <Text variant="body" className="mt-2 text-[0.9rem]">
        The accent draws the frame while work is in flight.
      </Text>
    </BorderBeam>
  ),
};

export const Spotlight: Story = {
  render: () => (
    <SpotlightCard className="w-80 p-6">
      <Text variant="title">The reading lamp</Text>
      <Text variant="body" className="mt-2 text-[0.9rem]">
        Move the pointer — the wash follows under the content.
      </Text>
    </SpotlightCard>
  ),
};

export const Counter: Story = {
  render: () => (
    <Text variant="display" className="tabular-nums">
      <AnimatedCounter value={24817} />
    </Text>
  ),
};

export const Slots: Story = {
  render: () => (
    <Text variant="headline">
      but should we{' '}
      <SlotText
        className="text-accent"
        phrases={['ship it?', 'fine-tune?', 'rewrite it?', 'bench it?']}
      />
    </Text>
  ),
};

export const Band: Story = {
  render: () => (
    <Marquee className="w-[36rem]" duration={18}>
      {['evidence beats vibes', 'clean reps', 'the ledger is young', 'ask the question'].map(
        (line) => (
          <Text key={line} as="span" variant="label" className="whitespace-nowrap">
            {line}{' '}
            <span aria-hidden="true" className="text-accent">
              ·
            </span>
          </Text>
        ),
      )}
    </Marquee>
  ),
};

export const Parallax: Story = {
  render: () => (
    <ParallaxSection
      className="h-64 w-[36rem] rounded-surface border border-line"
      backdrop={
        <div className="grid size-full place-items-center [font-family:var(--cy-logo-font)] text-[14rem] text-accent italic opacity-[0.06]">
          ?
        </div>
      }
    >
      <div className="grid h-64 place-items-center">
        <Text variant="headline">Foreground holds the argument</Text>
      </div>
    </ParallaxSection>
  ),
};

export const Bloom: Story = {
  render: () => (
    <div className="grid h-64 w-80 place-items-end pr-6 pb-4">
      <BloomMenu
        items={[
          { id: 'annotate', label: 'Annotate', icon: '✎' },
          { id: 'cite', label: 'Cite', icon: '❞' },
          { id: 'flag', label: 'Flag', icon: '⚑' },
          { id: 'share', label: 'Share', icon: '↗' },
        ]}
      />
    </div>
  ),
};

export const Canvas: Story = {
  // Continuous JS/requestAnimationFrame canvas loop. Chromatic pauses CSS
  // animations but can't pause a rAF canvas, so every snapshot catches a
  // different frame → flagged as changed every build. It's a live demo, not a
  // pixel-regression target, so exclude it from snapshots. (docs/CHROMATIC.md)
  parameters: { chromatic: { disable: true } },
  render: () => (
    <HeroCanvas
      className="h-48 w-[36rem] overflow-hidden rounded-surface border border-line bg-canvas"
      draw={({ canvas, reducedMotion, onCleanup }) => {
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        let frame = 0;
        let raf: number;
        const render = () => {
          const { width, height } = canvas;
          ctx.clearRect(0, 0, width, height);
          ctx.strokeStyle = getComputedStyle(canvas).getPropertyValue('--cy-accent') || '#2352c8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let x = 0; x <= width; x += 4) {
            const y = height / 2 + Math.sin(x / 46 + frame / 24) * height * 0.22;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
          if (!reducedMotion) {
            frame += 1;
            raf = requestAnimationFrame(render);
          }
        };
        render();
        onCleanup(() => cancelAnimationFrame(raf));
      }}
    />
  ),
};

export const GraphPaper: Story = {
  // Pointer-reactive rAF canvas — same reasoning as Canvas: live demo,
  // not a pixel-regression target.
  parameters: { chromatic: { disable: true } },
  render: () => (
    <div className="h-56 w-[36rem] overflow-hidden rounded-surface border border-line bg-canvas">
      <InteractiveGrid />
    </div>
  ),
};

// No Snapshot story: beams, marquee, counters, parallax, and rAF canvases — all animated or pointer-driven — a static frame would lie.
