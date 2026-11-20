import type { Meta, StoryObj } from '@storybook/react';
import { Gallery, Specimen } from '@/stories/snapshot';
import { TiltCard } from './tilt-card';

const meta = {
  title: 'Expressive/Interaction/Tilt Card',
  component: TiltCard,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof TiltCard>;
export default meta;
type Story = StoryObj<typeof meta>;

/*
 * A rich resting card carrying the butshouldwe question mark. The tilt is
 * decorative and lives on the pointer; the content, including a real link,
 * stays in normal flow and fully reachable.
 */
function Exhibit() {
  return (
    <div className="flex flex-col gap-3 p-7">
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-[0.62rem] tracking-[0.14em] text-ink-muted uppercase">
          Exhibit C
        </span>
        <span aria-hidden="true" className="font-display text-3xl leading-none text-accent">
          ?
        </span>
      </div>
      <span className="font-display text-xl text-ink">Ship the redesign Friday</span>
      <p className="text-[length:var(--cy-type-annotation-size)] leading-relaxed text-ink-muted">
        The claim leans toward the reader. Move the pointer across the card and it follows, then
        settles back on its own.
      </p>
      <a
        href="#evidence"
        className="mt-1 w-fit font-mono text-[0.7rem] tracking-[0.08em] text-accent uppercase underline-offset-4 hover:underline"
      >
        Weigh the evidence
      </a>
    </div>
  );
}

/** The default lean: a fine pointer over the card tips it toward the cursor. */
export const Default: Story = {
  render: () => (
    <TiltCard className="w-72">
      <Exhibit />
    </TiltCard>
  ),
};

/** With the sheen: the theme's hover tint pools under the pointer as it moves. */
export const WithGlare: Story = {
  render: () => (
    <TiltCard glare className="w-72">
      <Exhibit />
    </TiltCard>
  ),
};

/**
 * How far the card leans. Subtle for dense grids, dramatic for a hero object.
 * The three read identically at rest; hover each to feel the difference.
 */
export const Intensities: Story = {
  render: () => (
    <div className="flex flex-wrap items-start justify-center gap-8 p-6">
      <TiltCard glare intensity="subtle" className="w-56">
        <Exhibit />
      </TiltCard>
      <TiltCard glare intensity="standard" className="w-56">
        <Exhibit />
      </TiltCard>
      <TiltCard glare intensity="dramatic" className="w-56">
        <Exhibit />
      </TiltCard>
    </div>
  ),
};

/**
 * Touch and reduced motion get a flat, static card. There is no hover on a
 * touch screen, so the tilt is never armed (no stuck transform after a tap);
 * under prefers-reduced-motion the transform is held flat and the source is
 * never bound. Same card, no lean, fully legible. Simulate it in the toolbar
 * (Media > prefers-reduced-motion) or on a phone.
 */
export const StaticFallback: Story = {
  render: () => (
    <TiltCard glare className="w-72">
      <Exhibit />
    </TiltCard>
  ),
};

/**
 * The one snapshotted state: the card at rest. A pointer tilt is live and
 * interaction-gated, so the resting frame is what can regress meaningfully:
 * it guards the surface treatment (border, radius, grounded shadow, type) that
 * every theme repaints. Chromatic never hovers, so this is exactly what ships.
 */
export const Snapshot: Story = {
  parameters: { layout: 'padded', chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery
      cols={2}
      caption="Resting surface: border, radius, grounded shadow, and the question-mark motif."
    >
      <Specimen label="plain">
        <TiltCard className="w-64">
          <Exhibit />
        </TiltCard>
      </Specimen>
      <Specimen label="glare (at rest, invisible)">
        <TiltCard glare className="w-64">
          <Exhibit />
        </TiltCard>
      </Specimen>
    </Gallery>
  ),
};

const THEMES = [
  'core',
  'cypher',
  'architect',
  'hermes',
  'teaching',
  'creation-engine',
  'crt-rain',
  'marble-circuit',
  'bubblegum',
  'daydream',
] as const;

/** All ten worlds at once: the same resting card re-pigmented and re-shaped by each. */
export const Themes: Story = {
  parameters: { layout: 'fullscreen', chromatic: { disableSnapshot: false } },
  render: () => (
    <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
      {THEMES.map((theme) => (
        <div key={theme} data-theme={theme} className="flex flex-col gap-4 bg-canvas p-8">
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-ink-faint uppercase">
            {theme}
          </p>
          <TiltCard glare className="w-full max-w-72">
            <Exhibit />
          </TiltCard>
        </div>
      ))}
    </div>
  ),
};
