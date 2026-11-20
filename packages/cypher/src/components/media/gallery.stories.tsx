import type { Meta, StoryObj } from '@storybook/react';
import { PLATES } from '@/stories/plates';
import { Gallery, type GalleryItem } from './gallery';

/*
 * §4 — the composite: one prop from "image list" to gallery mode. Tiles are
 * real buttons in DOM order; the lightbox FLIP-zooms from the exact tile
 * (data-media-id), and ?media=<id> deep-links survive a refresh.
 */
const meta = {
  title: 'Media/Gallery',
  component: Gallery,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'padded' },
  tags: ['autodocs'],
} satisfies Meta<typeof Gallery>;
export default meta;
type Story = StoryObj<typeof meta>;

const ASPECTS = ['3 / 4', '16 / 9', '1 / 1', '4 / 5', '3 / 2'] as const;

const items: GalleryItem[] = PLATES.map((entry, index) => ({
  id: `plate-${index + 1}`,
  src: entry.src,
  alt: entry.caption,
  caption: entry.caption,
  credit: entry.credit,
  // modulo keeps the index within ASPECTS bounds
  aspect: ASPECTS[index % ASPECTS.length]!,
}));

/** The whole suite in one prop: masonry wall → click → lightbox with filmstrip. */
export const GalleryMode: Story = {
  args: { items },
  render: () => <Gallery items={items} captions urlParam="media" />,
};

/** Uniform grid wall for evenly weighted collections. */
export const GridWall: Story = {
  args: { items },
  render: () => <Gallery items={items} layout="grid" columnWidth="12rem" />,
};

/** Quiet wall: apparatus only inside the lightbox. */
export const BareWall: Story = {
  args: { items },
  render: () => <Gallery items={items} />,
};

// The uniform grid with instant SVG plates — the media suite's one composite snapshot.
export const Snapshot: Story = {
  args: { items },
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <div className="w-[40rem]">
      <Gallery
        items={items.slice(0, 4).map((item) => ({ ...item, aspect: '3 / 2' }))}
        layout="grid"
        captions
      />
    </div>
  ),
};
