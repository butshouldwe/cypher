import type { Meta, StoryObj } from '@storybook/react';
import { expect, userEvent, within } from 'storybook/test';
import { PLATES } from '@/stories/plates';
import { Carousel } from './carousel';
import { MediaFrame } from './media-frame';

/*
 * §4 — the Embla inversion: native scroll-snap IS the engine (wheel, touch,
 * RTL, keyboard ride platform physics); JS adds mouse-drag momentum with
 * rubber-band ends; the clothes are the point — progress as themed
 * apparatus, opt-in scroll-driven parallax and Ken-Burns ambience in CSS.
 */
const meta = {
  title: 'Media/Carousel',
  component: Carousel,
  parameters: { chromatic: { disableSnapshot: true }, layout: 'centered' },
  tags: ['autodocs'],
} satisfies Meta<typeof Carousel>;
export default meta;
type Story = StoryObj<typeof meta>;

const framedPlates = (count: number = PLATES.length) =>
  PLATES.slice(0, count).map((item, index) => (
    <MediaFrame
      key={item.caption}
      src={item.src}
      alt={item.caption}
      fig={index + 1}
      caption={item.caption}
      credit={item.credit}
    />
  ));

/** Drag with the mouse (momentum + rubber-band ends), flick on touch, arrows, dots, keyboard. */
export const Default: Story = {
  render: () => (
    <Carousel className="w-[30rem]" label="Survey plates">
      {framedPlates(3)}
    </Carousel>
  ),
};

/** Fractional slidesPerView peeks the next plate — the "there's more" cue. */
export const Peek: Story = {
  render: () => (
    <Carousel className="w-[30rem]" label="Survey plates" slidesPerView={1.2} align="start">
      {framedPlates()}
    </Carousel>
  ),
};

/** Progress as plate-number counter — the archive drawer reading. */
export const PlateCounter: Story = {
  render: () => (
    <Carousel className="w-[30rem]" label="Survey plates" progress="counter">
      {framedPlates()}
    </Carousel>
  ),
};

/** Progress as etched ticks — quieter apparatus for dense surfaces. */
export const EtchedTicks: Story = {
  render: () => (
    <Carousel className="w-[30rem]" label="Survey plates" progress="ticks">
      {framedPlates()}
    </Carousel>
  ),
};

/** Free-scroll mode: the snap lets go, momentum is all yours. */
export const FreeScroll: Story = {
  render: () => (
    <Carousel
      className="w-[30rem]"
      label="Survey plates"
      mode="free"
      slidesPerView={1.4}
      align="start"
      progress="none"
    >
      {framedPlates()}
    </Carousel>
  ),
};

/** Scroll-driven parallax: slides scale and fade toward the edges — pure CSS view timeline. */
export const Parallax: Story = {
  render: () => (
    <Carousel
      className="w-[30rem]"
      label="Survey plates"
      parallax
      slidesPerView={1.25}
      align="center"
    >
      {framedPlates()}
    </Carousel>
  ),
};

/**
 * Autoplay only as ambient Ken-Burns mode: a slow drift across each plate,
 * paused the instant a pointer or focus arrives, never under reduced motion,
 * with the APG pause control always visible.
 */
export const KenBurnsAmbient: Story = {
  render: () => (
    <Carousel className="w-[30rem]" label="Survey plates" autoplay={4200} kenBurns loop>
      {framedPlates(4)}
    </Carousel>
  ),
};

/** ?slide= makes the active plate a shareable address. */
export const UrlAddressable: Story = {
  render: () => (
    <Carousel className="w-[30rem]" label="Survey plates" urlParam="slide" progress="counter">
      {framedPlates()}
    </Carousel>
  ),
};

/** The keyboard walk the suite promises: arrows, Home, End — on the focusable track. */
export const KeyboardWalk: Story = {
  render: () => (
    <Carousel className="w-[30rem]" label="Keyboard walk">
      {framedPlates(3)}
    </Carousel>
  ),
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement);
    const dot = (n: number) => canvas.getByRole('button', { name: `Go to slide ${n}` });
    const track = canvas
      .getByRole('group', { name: 'Keyboard walk' })
      .querySelector('[tabindex="0"]') as HTMLElement;
    await step('ArrowRight advances', async () => {
      track.focus();
      await userEvent.keyboard('{ArrowRight}');
      await expect(dot(2)).toHaveAttribute('aria-current', 'true');
    });
    await step('End jumps to the last plate', async () => {
      await userEvent.keyboard('{End}');
      await expect(dot(3)).toHaveAttribute('aria-current', 'true');
    });
    await step('Home returns to the first', async () => {
      await userEvent.keyboard('{Home}');
      await expect(dot(1)).toHaveAttribute('aria-current', 'true');
    });
  },
};

// The resting first frame with static drawn slides — nothing loads, nothing moves.
export const Snapshot: Story = {
  parameters: { chromatic: { disableSnapshot: false } },
  render: () => (
    <Carousel className="w-[26rem]" label="Snapshot" progress="ticks">
      {['I', 'II', 'III'].map((numeral) => (
        <MediaFrame key={numeral} fig={`PLATE ${numeral}`} caption="At rest">
          <div className="absolute inset-0 grid place-items-center bg-pressed font-mono text-ink-muted">
            {numeral}
          </div>
        </MediaFrame>
      ))}
    </Carousel>
  ),
};
