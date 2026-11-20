import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';
import { PLATES } from '@/stories/plates';
import { MediaFrame } from './media-frame';
import { Lightbox, type LightboxItem } from './lightbox';

/*
 * §4 — the crown. Base UI owns the WAI dialog contract; the physics are
 * hand-rolled: FLIP zoom from the exact thumbnail (data-media-id), drag-down
 * dismiss with velocity + interruptibility, double-tap / pinch / wheel zoom
 * anchored at the cursor. Themed chrome rides --cy-lb-* vars in styles.css.
 */
const meta = {
  title: 'Media/Lightbox',
  component: Lightbox,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta<typeof Lightbox>;
export default meta;
type Story = StoryObj<typeof meta>;

const items: LightboxItem[] = PLATES.map((entry, index) => ({
  id: `plate-${index + 1}`,
  src: entry.src,
  alt: entry.caption,
  caption: entry.caption,
  credit: entry.credit,
}));

/** A thumbnail wall wired to one Lightbox — the shape Gallery automates in full. */
function Wall({ theme, urlParam }: { theme?: string; urlParam?: string }) {
  const [openId, setOpenId] = useState<string | null>(null);
  useEffect(() => {
    if (!theme) return;
    const previous = document.documentElement.dataset['theme'];
    document.documentElement.dataset['theme'] = theme;
    return () => {
      if (previous === undefined) delete document.documentElement.dataset['theme'];
      else document.documentElement.dataset['theme'] = previous;
    };
  }, [theme]);
  return (
    <div className="bg-canvas min-h-screen p-8">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {items.map((item, index) => (
          <button
            key={item.id}
            type="button"
            data-media-id={item.id}
            className="cursor-zoom-in rounded-plate border-0 bg-transparent p-0 text-left"
            onClick={() => setOpenId(item.id)}
          >
            <MediaFrame
              src={item.src}
              {...(item.alt !== undefined && { alt: item.alt })}
              fig={index + 1}
              caption={item.caption}
            />
          </button>
        ))}
      </div>
      <Lightbox items={items} open={openId} onOpenChange={setOpenId} urlParam={urlParam} />
    </div>
  );
}

/**
 * Click any plate: FLIP zoom from that exact thumbnail. Then: drag down to
 * dismiss (flick or pull), double-tap or wheel to zoom, arrows / filmstrip /
 * keyboard to navigate. Esc closes; focus is trapped; the page never scrolls.
 */
export const Default: Story = {
  args: { items },
  render: () => <Wall />,
  // Pages next/prev and asserts the active plate + retained focus. The dialog
  // is portalled to <body>, so queries scope to document.body, then to the
  // dialog itself (the wall thumbnails share the plate alts).
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const screen = within(document.body);
    await step('open the lightbox from the first plate', async () => {
      const [firstPlate] = canvas.getAllByRole('button');
      if (!firstPlate) throw new Error('expected at least one plate button');
      await userEvent.click(firstPlate);
    });
    const dialog = await screen.findByRole('dialog', { name: 'Media lightbox' });
    const room = within(dialog);
    const next = () => room.getByRole('button', { name: 'Next media' });
    const prev = () => room.getByRole('button', { name: 'Previous media' });
    await step('Next pages to the second plate and holds focus', async () => {
      await userEvent.click(next());
      // items is built from PLATES (5 entries) — index 1 always exists
      await expect(room.getByRole('img', { name: items[1]!.alt as string })).toBeInTheDocument();
      await expect(next()).toHaveFocus();
    });
    await step('Previous pages back to the opening plate', async () => {
      await userEvent.click(prev());
      // items is built from PLATES (5 entries) — index 0 always exists
      await expect(room.getByRole('img', { name: items[0]!.alt as string })).toBeInTheDocument();
    });
    await step('Escape closes and returns to the wall', async () => {
      await userEvent.keyboard('{Escape}');
      await expect(
        screen.queryByRole('dialog', { name: 'Media lightbox' }),
      ).not.toBeInTheDocument();
    });
  },
};

/** ?media=<id> deep links — open a plate and share the URL. */
export const DeepLinked: Story = { args: { items }, render: () => <Wall urlParam="media" /> };

/** hermes chrome: the Illuminated gold bezel. */
export const HermesBezel: Story = { args: { items }, render: () => <Wall theme="hermes" /> };

/** crt-rain chrome: shutter-blink open, phosphor halo. */
export const CrtShutter: Story = { args: { items }, render: () => <Wall theme="crt-rain" /> };

/** architect chrome: dimension-callout frame with corner witness ticks. */
export const ArchitectCallout: Story = {
  args: { items },
  render: () => <Wall theme="architect" />,
};

// No Snapshot story: an overlay that opens from a trigger and animates in —
// same doctrine as Dialog/AlertDialog. The gallery grid snapshots in B7.
