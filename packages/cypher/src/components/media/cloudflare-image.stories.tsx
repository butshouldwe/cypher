// TODO(token): allow 200px — specimen and fixture values have no semantic token equivalent.
import type { Meta, StoryObj } from '@storybook/react';
import { CloudflareImage } from './cloudflare-image';

/*
 * ARGUS-PRD §3.4 — a cypher rider, not an Argus part: `/cdn-cgi/image/`
 * URL-based resizing, flagged in cloudflare-image.tsx because
 * butshouldwe.com has no confirmed image pipeline today (see the batch
 * report). The Storybook host isn't a Cloudflare zone, so every rendered
 * `src` 404s here by construction — these stories exist to show the URLs
 * the component builds, not to load real pixels.
 */
const meta = {
  title: 'Media/CloudflareImage',
  component: CloudflareImage,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'padded' },
  tags: ['autodocs'],
  // Inert CSF3 placeholders — every story below supplies its own render.
  args: { src: '', alt: '' },
} satisfies Meta<typeof CloudflareImage>;
export default meta;
type Story = StoryObj<typeof meta>;

/** The default five-step responsive ladder, format=auto. */
export const Default: Story = {
  render: () => <CloudflareImage src="/uploads/harbour.jpg" alt="Harbour at dusk" />,
};

/** A narrower custom width ladder for a fixed-size thumbnail slot. */
export const CustomWidths: Story = {
  render: () => (
    <CloudflareImage
      src="/uploads/kiln.jpg"
      alt="Kiln interior"
      widths={[200, 400, 600]}
      sizes="200px"
    />
  ),
};

/** quality + fit passed straight through to every generated transform. */
export const QualityAndFit: Story = {
  render: () => (
    <CloudflareImage
      src="/uploads/canopy.jpg"
      alt="Canopy transect"
      quality={60}
      fit="cover"
      widths={[600, 1200]}
    />
  ),
};

// No Snapshot story: every rendered <img> 404s outside a real Cloudflare
// zone — a broken-image frame would be noise, not signal, in Chromatic.
