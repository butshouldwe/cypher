import type { Meta, StoryObj } from '@storybook/react';
import { ArgusDemoGallery } from './gallery';
import { makePlates, makeVideoPlate } from './plates';

const meta: Meta<typeof ArgusDemoGallery> = {
  title: 'Argus Demo/Gallery',
  component: ArgusDemoGallery,
  // Every story here is either interactive (opens the viewer, animates,
  // depends on gesture state) or scale/edge-case only — none of that is
  // Chromatic-safe. Only the curated Snapshot story below opts back in,
  // per the storybook-snapshots convention.
  parameters: { chromatic: { disableSnapshot: true } },
};

export default meta;
type Story = StoryObj<typeof ArgusDemoGallery>;

const fourteenPlates = makePlates(14);

/** The default reference composition: 14 mixed-aspect plates, the
 *  audit-planetarium palette, bottom filmstrip. */
export const Mosaic: Story = {
  args: { items: fourteenPlates, palette: 'planetarium' },
};

/** Same 14 plates, the hermes palette — proves the skin is a swap, not a
 *  rebuild, and that nothing here depends on cypher's theme machinery. */
export const Hermes: Story = {
  args: { items: fourteenPlates, palette: 'hermes' },
};

/** PRD §6's scale case: 60–200+ item galleries are the normal case, not
 *  the stress case — Filmstrip virtualizes above 50 items automatically. */
export const Stress200: Story = {
  args: { items: makePlates(200), palette: 'planetarium' },
};

/** Filmstrip pinned to the left edge — side prop passthrough. */
export const FilmstripSides: Story = {
  args: { items: fourteenPlates, palette: 'hermes', filmstripSide: 'left', defaultOpen: 'plate-0' },
};

/** RTL wrapper: arrow-key mapping, filmstrip scroll axis, and safe-area
 *  chrome placement all read off `dir`, not a hardcoded left/right. */
export const RTL: Story = {
  args: { items: fourteenPlates, palette: 'planetarium', dir: 'rtl', defaultOpen: 'plate-0' },
};

/** One image, one video item mixed in the same gallery. */
export const VideoMix: Story = {
  args: { items: [...fourteenPlates.slice(0, 6), makeVideoPlate(6)], palette: 'hermes' },
};

/** Not an interactive demo — a note on what turns off. Every animated rule
 *  in demo.css (chrome hover/focus transitions, filmstrip smooth scroll,
 *  the settle-spring custom properties) reads --demo-settle-duration /
 *  --demo-fast-duration or Argus's own --argus-settle-*, all collapsed to
 *  0.01ms under `@media (prefers-reduced-motion: reduce)`. Argus's own
 *  gesture engine (packages/argus/src/internal/reduced-motion.ts) checks
 *  the same media query natively for the paging crossfade and the
 *  dismiss spring-back — nothing in this demo has to duplicate that logic,
 *  only its own CSS transitions. Enable "Reduce motion" in your OS/browser
 *  and revisit the Mosaic story to see it take effect live.
 */
export const ReducedMotion: Story = {
  args: { items: fourteenPlates.slice(0, 6), palette: 'planetarium' },
  parameters: {
    docs: {
      description: {
        story:
          'No separate code path — every transition in demo.css and every animation inside Argus itself reads `prefers-reduced-motion` directly. Toggle it at the OS level and revisit Mosaic.',
      },
    },
  },
};

/** The one snapshot-eligible story: the CLOSED mosaic grid only — static,
 *  no open viewer, no animation in flight. */
export const Snapshot: Story = {
  args: { items: fourteenPlates, palette: 'planetarium' },
  parameters: { chromatic: { disableSnapshot: false } },
};
