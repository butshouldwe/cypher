import type { Meta, StoryObj } from '@storybook/react';
import { stableThemeIds } from '../../tokens/tokens.gen';
import { Gallery, Specimen } from '../../stories/snapshot';
import { Text } from '../ui/text';
import { LivingMark } from './living-mark';

/*
 * §Q, the brand's face: the ? drawn as one continuous stroke and given a
 * different life in every world. Effects are per-theme CSS in styles.css;
 * these stories stage the mark at scale, in place, and across the ten stable
 * worlds. Live motion is showcased in LivingWorlds; the two Chromatic frames
 * (Snapshot, Themes) freeze the mark into its composed still pose so the diff
 * reflects geometry and ink, never a paused animation.
 */
const meta = {
  title: 'Brand/Living Mark',
  component: LivingMark,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof LivingMark>;
export default meta;
type Story = StoryObj<typeof meta>;

/* Each stable world and the one idea its mark carries. */
const WORLD_NOTE: Record<string, [string, string]> = {
  core: ['Ink glisten', 'a wet sheen on load; the stroke inks as you read'],
  cypher: ['Stage light', 'a lit sign holding steady under the ring lights'],
  architect: ['Live trace', 'a telemetry blip runs the curl on the glass'],
  hermes: ['Signal shimmer', 'light down a wire; hover hurries the sweep'],
  teaching: ['Morning light', 'the calmest world; a slow warm glow at rest'],
  'marble-circuit': ['Chrome glint', 'a cool specular glides over lapis inlay'],
  'crt-rain': ['Phosphor bloom', 'a scanline pass, a cursor blink, a rare glitch'],
  'creation-engine': ['Ember breathing', 'forge-glow in the stroke; press for sparks'],
  bubblegum: ['Candy gloss', 'the pointer moves the specular; press to pop'],
  daydream: ['Drift', 'the mark floats, a soft haze pooling beneath'],
};

/*
 * Freezes every mark inside into the exact pose reduced motion resolves to, so
 * a Chromatic frame is deterministic without depending on OS media emulation.
 * Values mirror the @media (prefers-reduced-motion) block in styles.css.
 */
const FREEZE = `
  .lm-freeze .cy-living-mark,
  .lm-freeze .cy-living-mark * { animation: none !important; }
  .lm-freeze .cy-mark-sweep {
    stroke-dasharray: 0.15 2 !important;
    stroke-dashoffset: -0.11 !important;
    opacity: 0.55 !important;
  }
`;

const texture = {
  backgroundImage: 'var(--cy-texture-image)',
  backgroundSize: 'var(--cy-texture-size)',
};

/** The mark holds its proportion from a caption glyph up to a hero. */
export const Sizes: Story = {
  render: () => (
    <div
      data-theme="core"
      className="bg-canvas flex min-h-screen flex-wrap items-end justify-center gap-10 p-12"
      style={texture}
    >
      {['2rem', '3rem', '4.5rem', '7rem', '10rem'].map((size) => (
        <div key={size} className="flex flex-col items-center gap-3">
          <LivingMark size={size} className="text-ink" />
          <Text as="span" variant="annotation">
            {size}
          </Text>
        </div>
      ))}
    </div>
  ),
};

/** The background variant: the ? at hero scale, bleeding off the corner. */
export const Hero: Story = {
  render: () => (
    <div
      data-theme="hermes"
      className="bg-canvas relative flex min-h-screen items-center overflow-hidden p-12"
      style={texture}
    >
      <LivingMark
        background
        size="128vmin"
        className="absolute top-1/2 -right-[26vmin] -translate-y-1/2"
      />
      <div className="relative max-w-[34ch]">
        <Text as="h1" variant="display">
          But should we?
        </Text>
        <Text as="p" variant="body" className="mt-5 text-ink-soft">
          The mark at hero scale: accent ink, a bold stroke, a broad glow, bleeding off the corner.
          It sits behind the words and stays click-through, so the question keeps the first read.
        </Text>
      </div>
    </div>
  ),
};

/**
 * With `interactive`, the mark drops aria-hidden and takes role="img" with the
 * name you give it. Use it as a standalone brand image or logo link; leave it
 * decorative (the default) whenever real text already names the surface.
 */
export const BrandImage: Story = {
  name: 'Interactive (brand image)',
  render: () => (
    <div
      data-theme="core"
      className="bg-canvas flex min-h-screen flex-col items-center justify-center gap-6 p-12"
      style={texture}
    >
      <LivingMark interactive aria-label="butshouldwe" size="9rem" className="text-ink" />
      <Text as="p" variant="annotation" className="max-w-[42ch] text-center">
        role=&quot;img&quot;, named &quot;butshouldwe&quot;. A missing name falls back to the brand
        &quot;?&quot; and warns in development.
      </Text>
    </div>
  ),
};

/** The ten stable worlds, each alive with its own single idea. */
export const LivingWorlds: Story = {
  render: () => (
    <div className="grid min-h-screen grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
      {stableThemeIds.map((id) => {
        const [title, note] = WORLD_NOTE[id] ?? [id, ''];
        return (
          <section
            key={id}
            data-theme={id}
            className="bg-canvas flex flex-col items-center justify-center gap-5 p-8"
            style={texture}
          >
            <LivingMark size="8rem" className="text-ink" />
            <div className="max-w-[22ch] text-center">
              <Text as="p" variant="label" tone="accent">
                {title}
              </Text>
              <Text as="p" variant="annotation" className="mt-1">
                {note}
              </Text>
            </div>
          </section>
        );
      })}
    </div>
  ),
};

/** Reading progress: the stroke inks in stroke order as the page scrolls. */
export const ReadingProgress: Story = {
  render: () => (
    <div data-theme="core" className="bg-canvas" style={texture}>
      <div className="fixed top-6 right-8">
        <LivingMark size="6rem" channel="scroll" className="text-ink" />
      </div>
      <div className="mx-auto flex min-h-[300vh] max-w-lg flex-col gap-6 p-12">
        <Text as="h2" variant="headline">
          The stroke fills in stroke order as you read
        </Text>
        <Text variant="body">
          The mark&apos;s fill layer rides the CSS scroll(root) timeline through --cy-mark-progress.
          No listeners, no rAF. In engines without scroll timelines it simply stays at rest.
        </Text>
        <Text variant="body" className="mt-[220vh]">
          The end. The curl should be fully inked now, the dot still holding.
        </Text>
      </div>
    </div>
  ),
};

/** Presence: progress follows page focus through prop-for-that. */
export const Presence: Story = {
  render: () => (
    <div
      data-theme="hermes"
      className="bg-canvas flex min-h-screen flex-col items-center justify-center gap-6"
      style={texture}
    >
      <LivingMark size="9rem" channel="presence" className="text-ink" />
      <Text as="p" variant="annotation" className="max-w-[40ch] text-center">
        Progress is wired to --live-page-focused: switch windows and the sweep falls to the
        stroke&apos;s start; come back and it lands at the end.
      </Text>
    </div>
  ),
};

/*
 * Chromatic frame 1: the composed still pose. The glyph holds its proportion
 * from a caption size up to a hero, and the background watermark, all frozen.
 */
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <div
      data-theme="core"
      className="lm-freeze bg-canvas flex min-h-screen items-center justify-center p-12"
    >
      <style>{FREEZE}</style>
      <Gallery
        cols={4}
        caption="the still pose: proportion across scale, the sweep at rest on the shoulder"
      >
        <Specimen label="2rem">
          <LivingMark size="2rem" className="text-ink" />
        </Specimen>
        <Specimen label="4rem">
          <LivingMark size="4rem" className="text-ink" />
        </Specimen>
        <Specimen label="7rem">
          <LivingMark size="7rem" className="text-ink" />
        </Specimen>
        <Specimen label="watermark">
          <LivingMark background size="7rem" />
        </Specimen>
      </Gallery>
    </div>
  ),
};

/*
 * Chromatic frame 2: the ten stable worlds in their composed still pose, one
 * data-theme per panel. LivingWorlds shows the same grid alive.
 */
export const Themes: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <div className="lm-freeze grid min-h-screen grid-cols-2 lg:grid-cols-5">
      <style>{FREEZE}</style>
      {stableThemeIds.map((id) => (
        <section
          key={id}
          data-theme={id}
          aria-label={`${id} mark`}
          className="bg-canvas flex flex-col items-center justify-center gap-4 p-8"
          style={texture}
        >
          <LivingMark size="7rem" className="text-ink" />
          <Text as="p" variant="label" tone="accent">
            {id}
          </Text>
        </section>
      ))}
    </div>
  ),
};
