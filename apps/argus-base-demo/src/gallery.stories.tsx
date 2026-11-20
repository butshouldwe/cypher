import type { Meta, StoryObj } from '@storybook/react-vite';
import { Gallery } from './gallery';
import { generatePlates, generateVideoPlate } from './plates';

const meta: Meta<typeof Gallery> = {
  title: 'Gallery',
  component: Gallery,
  parameters: {
    layout: 'fullscreen',
    // Default policy: nothing snapshots. `Snapshot` below opts back in explicitly (storybook-
    // snapshots convention) — the only story Chromatic should ever capture.
    chromatic: { disableSnapshot: true },
  },
};

export default meta;
type Story = StoryObj<typeof Gallery>;

const fourteenPlates = generatePlates(14);
const twoHundredPlates = generatePlates(200);

export const Mosaic: Story = {
  args: {
    items: fourteenPlates,
  },
};

export const Hermes: Story = {
  args: {
    items: fourteenPlates,
    palette: 'hermes',
  },
};

export const Stress200: Story = {
  args: {
    items: twoHundredPlates,
  },
};

export const FilmstripSides: Story = {
  name: 'Filmstrip Sides',
  args: {
    items: fourteenPlates,
    filmstripSide: 'left',
    defaultOpen: true,
  },
};

export const RTL: Story = {
  name: 'RTL',
  args: {
    items: fourteenPlates,
    dir: 'rtl',
    defaultOpen: true,
  },
};

export const VideoMix: Story = {
  name: 'Video Mix',
  args: {
    items: [
      ...generatePlates(6),
      generateVideoPlate(0),
      generateVideoPlate(1),
      ...generatePlates(6, 'plate-b'),
    ],
  },
};

export const ReducedMotion: Story = {
  name: 'Reduced Motion',
  args: {
    items: fourteenPlates,
  },
  parameters: {
    docs: {
      description: {
        story:
          'No isolated capture for this state — `prefers-reduced-motion: reduce` is an OS-level media query the Storybook canvas cannot toggle from a story arg. Verified instead in the self-VV pass by launching Playwright with `reducedMotion: "reduce"` against the `Mosaic` and `FilmstripSides` stories (see notes.md).',
      },
    },
  },
};

export const Snapshot: Story = {
  args: {
    items: fourteenPlates.slice(0, 8),
  },
  parameters: {
    chromatic: { disableSnapshot: false },
  },
};
