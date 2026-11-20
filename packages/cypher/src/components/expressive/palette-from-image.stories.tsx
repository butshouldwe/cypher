// TODO(token): allow #1c429f, #dce4fa, #a93529, #b4531f, #f2d9a4, #5f2d14 — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { PaletteFromImage } from './palette-from-image';

const meta = {
  title: 'Expressive/Ambient/Palette From Image',
  component: PaletteFromImage,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof PaletteFromImage>;
export default meta;
type Story = StoryObj<typeof meta>;

// Deterministic, dependency-free subjects: inline SVG data URIs.
const COOL_SUBJECT = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#1c429f"/><circle cx="90" cy="90" r="60" fill="#dce4fa"/><rect x="180" y="40" width="110" height="100" fill="#a93529"/></svg>',
)}`;
const WARM_SUBJECT = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#b4531f"/><circle cx="230" cy="90" r="62" fill="#f2d9a4"/><rect x="30" y="46" width="100" height="88" fill="#5f2d14"/></svg>',
)}`;

/**
 * Hang an image and its palette is simply there: five swatches ride the
 * --live-img-* vars from prop-for-that's img-color source (one 16×16
 * bucketing pass), and the needle under them leans warm or cool on
 * --live-img-temp. Cross-origin sources without CORS no-op — the swatches
 * fall back to the theme's pressed surface rather than crash.
 */
export const CoolSubject: Story = {
  args: { src: COOL_SUBJECT, alt: 'Cool test card: pale circle and red block on deep blue' },
  render: () => (
    <PaletteFromImage
      src={COOL_SUBJECT}
      alt="Cool test card: pale circle and red block on deep blue"
      caption="Sampled live from the image above — dominant, accent, dark, light, average."
    />
  ),
};

/** A warm subject swings the temperature needle the other way. */
export const WarmSubject: Story = {
  args: { src: WARM_SUBJECT, alt: 'Warm test card: cream circle and umber block on rust' },
  render: () => (
    <PaletteFromImage
      src={WARM_SUBJECT}
      alt="Warm test card: cream circle and umber block on rust"
    />
  ),
};

// No Snapshot story: swatches are canvas-sampled at runtime (environment-dependent) — a static frame would lie.
