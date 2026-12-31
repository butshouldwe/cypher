// TODO(token): allow #fff2f5, #e5187a, #ff7a1a, #12b886, #2aa7ff, #f5b400, #f5f4fc, #6b4be8, #3f9bff, #19b39a, #e06aa8, #f2a35e — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { NetworkBadge } from '../ui/network-badge';
import { ScrollProgress } from '../ui/scroll-progress';
import { TruncationTooltip } from '../ui/truncation-tooltip';
import { PaletteFromImage } from './palette-from-image';
import { VelocityText } from './velocity-text';

/** @summary Show reading progress, connection quality and text overflow as they change. */
const meta = {
  title: 'Expressive/Showcase/Live Promotions',
  parameters: {
    chromatic: { disableSnapshot: true },
    docs: { description: { component: '' } },
    layout: 'padded',
  },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj;

/*
 * Reference plates painted from two themes' own palettes, so the extracted
 * --live-img-* swatches actually belong to the theme world (Steve's note).
 * Follow-up: swap in downscaled concept-art boards once an image pipeline
 * exists (the design-evals boards are ~2MB PNGs — too heavy to commit raw).
 */
const bubblegumPlate = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#fff2f5"/><circle cx="72" cy="62" r="46" fill="#e5187a"/><rect x="150" y="28" width="140" height="52" rx="26" fill="#ff7a1a"/><rect x="150" y="96" width="96" height="52" rx="26" fill="#12b886"/><circle cx="274" cy="122" r="26" fill="#2aa7ff"/><rect x="28" y="120" width="92" height="34" rx="17" fill="#f5b400"/></svg>',
)}`;
const daydreamPlate = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#f5f4fc"/><circle cx="80" cy="70" r="52" fill="#6b4be8"/><ellipse cx="230" cy="60" rx="72" ry="40" fill="#3f9bff"/><rect x="150" y="104" width="110" height="46" rx="23" fill="#19b39a"/><circle cx="60" cy="150" r="22" fill="#e06aa8"/><rect x="250" y="112" width="46" height="46" rx="23" fill="#f2a35e"/></svg>',
)}`;

/** Scroll: the hairline at the top is your reading position (scroll() timeline). */
export const ReadingProgress: Story = {
  render: () => (
    <div>
      <ScrollProgress />
      <div className="flex h-[220vh] flex-col gap-[50vh] pt-12">
        <VelocityText
          text="Scroll hard, watch me lean."
          className="font-display text-4xl text-ink"
        />
        <VelocityText text="…and settle." className="font-display text-4xl text-ink" />
      </div>
    </div>
  ),
};

/** Connection tier, save-data flag, offline dimming — all CSS over live vars. */
export const Network: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <NetworkBadge />
      <NetworkBadge label="edge relay" />
    </div>
  ),
};

/** The "…more" chip exists only while the ellipsis is real. Resize the panel. */
export const Truncation: Story = {
  render: () => (
    <div
      className="resize-x overflow-hidden rounded-surface border border-line bg-paper p-4"
      style={{ width: 320 }}
    >
      <TruncationTooltip text="Drag this panel narrower and wider: the affordance appears exactly when the text actually clips, because the source remeasures on resize." />
    </div>
  ),
};

/** Hang a theme's own reference plate; the palette is simply there (one 16×16 bucketing pass). */
export const Palette: Story = {
  render: () => (
    <div className="flex flex-wrap gap-6">
      <PaletteFromImage
        src={bubblegumPlate}
        alt="Bubblegum theme reference plate"
        caption="bubblegum — —live-img-* swatches, no canvas code"
      />
      <PaletteFromImage
        src={daydreamPlate}
        alt="Daydream theme reference plate"
        caption="daydream — extracted live from the plate"
      />
    </div>
  ),
};

/** Reduced motion: VelocityText never leans (--cy-motion gate); the progress bar stays (scroll-tied state, not autonomous motion). */
export const ReducedMotion: Story = {
  render: () => (
    <div className="flex max-w-md flex-col items-start gap-6">
      <ScrollProgress />
      <VelocityText text="flat under reduced motion" className="font-display text-2xl text-ink" />
      <NetworkBadge />
    </div>
  ),
};

// No Snapshot story: tiles bound to live runtime state (scroll, network, time) — a static frame would lie.
