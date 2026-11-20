// TODO(token): allow #f1eee4, #faf7ec, #a89f8e, #2352c8, #a93529, #2d6f52, #1c1a15 — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { Pixelate } from './pixelate';

// A local, CORS-free subject: an SVG evidence card, data-URI'd.
const SUBJECT = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400">
    <rect width="640" height="400" fill="#f1eee4"/>
    <rect x="40" y="40" width="560" height="320" rx="12" fill="#faf7ec" stroke="#a89f8e"/>
    <circle cx="200" cy="200" r="90" fill="#2352c8"/>
    <circle cx="420" cy="160" r="60" fill="#a93529"/>
    <rect x="360" y="240" width="180" height="70" rx="8" fill="#2d6f52"/>
    <text x="72" y="92" font-family="monospace" font-size="28" fill="#1c1a15">butshouldwe?</text>
  </svg>`,
)}`;

const meta = {
  title: 'Expressive/Interaction/Pixelate',
  component: Pixelate,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Pixelate>;
export default meta;
type Story = StoryObj<typeof meta>;

/** Move the cursor over the image: tiles lift nearest-first, growing outward. */
export const Cursor: Story = {
  args: { src: SUBJECT, alt: 'Evidence card with the butshouldwe wordmark' },
  render: () => (
    <Pixelate
      src={SUBJECT}
      alt="Evidence card with the butshouldwe wordmark"
      className="w-full max-w-[32rem]"
    />
  ),
};

/** Smaller budget, chunkier pixels, same physics. */
export const ChunkyTiles: Story = {
  args: { src: SUBJECT, alt: 'Evidence card, coarse tiles' },
  render: () => (
    <Pixelate
      src={SUBJECT}
      alt="Evidence card, coarse tiles"
      maxTiles={140}
      className="w-full max-w-[32rem]"
    />
  ),
};

/** Touch: tap to cascade out, tap again to settle back. */
export const Touch: Story = {
  args: { src: SUBJECT, alt: 'Evidence card, tap to pixelate' },
  render: () => (
    <Pixelate src={SUBJECT} alt="Evidence card, tap to pixelate" className="w-full max-w-[32rem]" />
  ),
  parameters: {
    docs: {
      description: {
        story: 'On touch pointers the cascade toggles per tap instead of following hover.',
      },
    },
  },
};

/** Reduced motion: pixelation still answers the pointer, instantly, with no wave. */
export const ReducedMotion: Story = {
  args: { src: SUBJECT, alt: 'Evidence card, static pixelation' },
  render: () => (
    <Pixelate
      src={SUBJECT}
      alt="Evidence card, static pixelation"
      className="w-full max-w-[32rem]"
    />
  ),
  parameters: {
    docs: {
      description: {
        story:
          'prefers-reduced-motion drops the transitions and the 3D lift: tiles resolve to a flat, static mosaic.',
      },
    },
  },
};

// No Snapshot story: a pointer-driven tile cascade — a static frame would lie.
