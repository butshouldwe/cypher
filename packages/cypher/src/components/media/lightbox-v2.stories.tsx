import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { PLATES, PORTRAIT_PLATE } from '@/stories/plates';
import { Gallery, Specimen } from '@/stories/snapshot';
import { MediaFrame } from './media-frame';
import { LightboxV2, type LightboxV2Item } from './lightbox-v2';
import { lightboxV2 } from './lightbox-v2.variants';

/*
 * ARGUS-PRD §3.3 — the styled skin over `@butshouldwe/argus`. No
 * `.Root/.Trigger` compound reaches consumers: flat `items` +
 * `open`/`onOpenChange` + `urlParam`, matching the existing Lightbox's
 * contract exactly (see the component doc comment for why — no
 * Argus.Trigger is rendered here).
 */
const meta = {
  title: 'Media/LightboxV2',
  component: LightboxV2,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'fullscreen' },
  tags: ['autodocs'],
  // Inert CSF3 placeholder — every story supplies its own render.
  args: { items: [] },
} satisfies Meta<typeof LightboxV2>;
export default meta;
type Story = StoryObj<typeof meta>;

const items: LightboxV2Item[] = PLATES.map((entry, index) => ({
  id: `plate-${index + 1}`,
  src: entry.src,
  alt: entry.caption,
  caption: entry.caption,
}));

/**
 * A thumbnail wall wired to one LightboxV2 — the shape a future
 * Gallery/Masonry integration automates. `data-media-id` is stamped for
 * visual/API parity with v1's wall but has no functional effect on v2 yet:
 * Argus's Aperture morph is Trigger-driven, and this wall opens the viewer
 * through the plain `open`/`onOpenChange` contract instead (batch report).
 */
function Wall({
  plates = items,
  ambience,
  filmstripSide,
  urlParam,
}: {
  plates?: LightboxV2Item[];
  ambience?: 'gallery' | 'planetarium';
  filmstripSide?: 'top' | 'bottom' | 'left' | 'right';
  urlParam?: string;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <div className="bg-canvas min-h-screen p-8">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {plates.map((item, index) => (
          <button
            key={item.id}
            type="button"
            data-media-id={item.id}
            className="cursor-zoom-in rounded-plate border-0 bg-transparent p-0 text-left"
            onClick={() => setOpenId(item.id)}
          >
            <MediaFrame src={item.src} alt={item.alt} fig={index + 1} caption={item.caption} />
          </button>
        ))}
      </div>
      <LightboxV2
        items={plates}
        open={openId}
        onOpenChange={setOpenId}
        ambience={ambience}
        filmstripSide={filmstripSide}
        urlParam={urlParam}
      />
    </div>
  );
}

/**
 * Click any plate to open. Arrows / filmstrip / keyboard navigate; Close or
 * Esc exits. Pinch, wheel, drag-to-dismiss and double-tap zoom all ride
 * Argus's own gesture engine underneath — same physics as v1, unstyled by
 * cypher, only the chrome differs.
 */
export const Default: Story = {
  render: () => <Wall />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const screen = within(document.body);
    await step('open the viewer from the first plate', async () => {
      await userEvent.click(canvas.getAllByRole('button')[0]!);
    });
    const dialog = await screen.findByRole('dialog', { name: 'Media lightbox' });
    const room = within(dialog);
    const next = () => room.getByRole('button', { name: 'Next item' });
    const previous = () => room.getByRole('button', { name: 'Previous item' });
    await step('Next pages to the second plate and holds focus', async () => {
      await userEvent.click(next());
      await expect(room.getByRole('img', { name: items[1]!.alt })).toBeInTheDocument();
      await expect(next()).toHaveFocus();
    });
    await step('Previous pages back to the opening plate', async () => {
      await userEvent.click(previous());
      await expect(room.getByRole('img', { name: items[0]!.alt })).toBeInTheDocument();
    });
    await step('the filmstrip jumps straight to a plate', async () => {
      await userEvent.click(room.getByRole('button', { name: `Show ${items[2]!.alt}` }));
      await expect(room.getByRole('img', { name: items[2]!.alt })).toBeInTheDocument();
    });
    await step('Escape closes and returns to the wall', async () => {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(dialog).not.toBeInTheDocument());
    });
  },
};

const portrait: LightboxV2Item = {
  id: 'ridge',
  alt: 'Moon above a mountain ridge',
  caption: (
    <span>
      North ridge at dawn
      <br />
      Looking west
    </span>
  ),
  src: PORTRAIT_PLATE,
};

/** The border should be visible on all four sides before zooming. */
export const Portrait: Story = {
  render: () => <Wall plates={[portrait, ...items]} />,
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole('button', { name: /North ridge at dawn/i }));
    const dialog = await within(document.body).findByRole('dialog', { name: 'Media lightbox' });
    const image = within(dialog).getByRole<HTMLImageElement>('img', { name: portrait.alt });
    await image.decode();
    const stage = image.closest('[data-argus-media]')!.getBoundingClientRect();
    const picture = image.getBoundingClientRect();
    await expect(picture.width).toBeGreaterThan(0);
    await expect(picture.top).toBeGreaterThanOrEqual(stage.top);
    await expect(picture.bottom).toBeLessThanOrEqual(stage.bottom);
    await expect(picture.left).toBeGreaterThanOrEqual(stage.left);
    await expect(picture.right).toBeLessThanOrEqual(stage.right);
    await expect(picture.height).toBeCloseTo(picture.width * 3, 0);
  },
};

/** ?media=<id> deep links — open a plate and share the URL. */
export const DeepLinked: Story = {
  render: () => <Wall urlParam="media" />,
};

/**
 * The Gallery/Planetarium ambience axis (ARGUS-PRD §4): planetarium (default)
 * is a deep theater dark, gallery is a bright museum wall. "Switch lighting"
 * lives inside the chrome itself and toggles between them.
 */
export const AmbienceToggle: Story = {
  render: () => <Wall ambience="gallery" />,
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const screen = within(document.body);
    await step('open in gallery lighting', async () => {
      await userEvent.click(canvas.getAllByRole('button')[0]!);
    });
    const dialog = await screen.findByRole('dialog', { name: 'Media lightbox' });
    const room = within(dialog);
    const toggle = () => room.getByRole('button', { name: 'Switch lighting' });
    await expect(toggle()).toHaveAttribute('aria-pressed', 'true');
    await step('the toggle switches to planetarium lighting', async () => {
      await userEvent.click(toggle());
      await expect(toggle()).toHaveAttribute('aria-pressed', 'false');
    });
  },
};

/** The filmstrip rail on the left edge instead of the default bottom. */
export const FilmstripSide: Story = {
  render: () => <Wall filmstripSide="left" />,
};

/** Arrow through more plates than the rail mounts at once. */
export const Windowed: Story = {
  render: () => (
    <Wall
      plates={Array.from({ length: 64 }, (_, index) => ({
        ...items[index % items.length]!,
        id: `frame-${index}`,
        alt: `Frame ${index + 1}`,
      }))}
    />
  ),
};

// Static reconstruction for Chromatic — the live viewer portals to <body>
// and settles/animates in (Base UI's own dialog transition), so a
// deterministic surface is drawn inline instead, reusing the component's
// own tv() slots. Same doctrine as Dialog's Snapshot story.
function ViewerSurface({ ambience }: { ambience: 'planetarium' | 'gallery' }) {
  const slots = lightboxV2({ ambience });
  const plate = items[0]!; // fixed fixture, index provably in range
  return (
    <div
      className={slots.popup()}
      style={{
        position: 'relative',
        inset: 'auto',
        height: '22rem',
        // The real viewer's scrim is translucent over the host page; a
        // specimen has no room behind it, and axe can't composite contrast
        // through alpha — render the same scrim opaque here.
        background: ambience === 'planetarium' ? 'oklch(8% 0.01 260)' : 'oklch(97% 0.003 260)',
      }}
    >
      <div className={slots.chrome()}>
        <span className={slots.counter()}>01 / 05</span>
        <div className={slots.controls()}>
          <span className={slots.ambienceToggle()} aria-hidden="true">
            {ambience === 'planetarium' ? '☀' : '☾'}
          </span>
          <span className={slots.close()} aria-hidden="true">
            ✕
          </span>
        </div>
      </div>
      <div className={slots.stage()}>
        <img
          src={plate.src}
          alt=""
          style={{ maxHeight: '13rem', maxWidth: '100%', borderRadius: 'var(--radius-plate)' }}
        />
      </div>
      <div className={slots.apparatus()}>
        <span className={slots.captionText()}>{plate.caption}</span>
      </div>
    </div>
  );
}

/** The two ambience states, side by side — the one snapshotted state. */
export const Snapshot: Story = {
  parameters: { layout: 'padded', chromatic: { disableSnapshot: false } },
  render: () => (
    <Gallery
      cols={2}
      caption="Ambience axis: planetarium (theater dark) vs. gallery (museum wall)."
    >
      <Specimen label="planetarium (default)">
        <ViewerSurface ambience="planetarium" />
      </Specimen>
      <Specimen label="gallery">
        <ViewerSurface ambience="gallery" />
      </Specimen>
    </Gallery>
  ),
};
