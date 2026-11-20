import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MediaFrame } from './media-frame';

const originalMatchMedia = globalThis.matchMedia;
const mockReducedMotion = (matches: boolean) => {
  globalThis.matchMedia = ((query: string) => ({
    matches: query.includes('prefers-reduced-motion') && matches,
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as unknown as typeof matchMedia;
};

afterEach(() => {
  globalThis.matchMedia = originalMatchMedia;
});

describe('MediaFrame', () => {
  it('is a figure with the full plate apparatus: FIG number, caption, credit', () => {
    render(
      <MediaFrame
        src="/plate.jpg"
        alt="Salt flats"
        fig={3}
        caption="Salt flats at dawn"
        credit="Survey archive"
      />,
    );
    expect(screen.getByRole('figure')).toBeDefined();
    expect(screen.getByText('FIG. 03')).toBeDefined();
    expect(screen.getByText('Salt flats at dawn')).toBeDefined();
    expect(screen.getByText(/Survey archive/)).toBeDefined();
  });

  it('string fig labels pass through unformatted', () => {
    render(<MediaFrame src="/plate.jpg" alt="" fig="PLATE IX" />);
    expect(screen.getByText('PLATE IX')).toBeDefined();
  });

  it('omits the apparatus row entirely when there is nothing to say', () => {
    const { container } = render(<MediaFrame src="/plate.jpg" alt="" />);
    expect(container.querySelector('figcaption')).toBeNull();
  });

  it('locks the aspect ratio before a byte arrives (zero CLS)', () => {
    const { container } = render(<MediaFrame src="/plate.jpg" alt="" aspect={16 / 9} />);
    const frame = container.querySelector('[data-state]') as HTMLElement;
    expect(frame.style.aspectRatio).toContain(String(16 / 9));
  });

  it('defaults to the 3:2 plate aspect', () => {
    const { container } = render(<MediaFrame src="/plate.jpg" alt="" />);
    const frame = container.querySelector('[data-state]') as HTMLElement;
    expect(frame.style.aspectRatio).toBe('3 / 2');
  });

  it('shimmers while loading, then settles when the image arrives', () => {
    const { container } = render(<MediaFrame src="/plate.jpg" alt="Salt flats" />);
    const frame = container.querySelector('[data-state]') as HTMLElement;
    expect(frame.dataset['state']).toBe('loading');
    expect(frame.querySelector('[aria-hidden="true"]')).not.toBeNull();
    fireEvent.load(container.querySelector('img')!);
    expect(frame.dataset['state']).toBe('ready');
    expect(frame.querySelector('[aria-hidden="true"]')).toBeNull();
  });

  it('broken media becomes an honest, labelled absence', () => {
    const { container } = render(<MediaFrame src="/gone.jpg" alt="Salt flats" />);
    fireEvent.error(container.querySelector('img')!);
    const frame = container.querySelector('[data-state]') as HTMLElement;
    expect(frame.dataset['state']).toBe('broken');
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('img', { name: 'Salt flats' })).toBeDefined();
    expect(screen.getByText('media unavailable')).toBeDefined();
  });

  it('ambient video is muted by construction — sound can never autoplay', () => {
    const { container } = render(<MediaFrame src="/loop.mp4" alt="" video ambient />);
    const video = container.querySelector('video') as HTMLVideoElement;
    expect(video.muted).toBe(true);
    expect(video.autoplay).toBe(true);
    expect(video.loop).toBe(true);
    expect(video.controls).toBe(false);
    fireEvent.canPlay(video);
    expect((container.querySelector('[data-state]') as HTMLElement).dataset['state']).toBe('ready');
  });

  it('non-ambient video gets controls and no autoplay', () => {
    const { container } = render(<MediaFrame src="/talk.mp4" alt="" video />);
    const video = container.querySelector('video') as HTMLVideoElement;
    expect(video.controls).toBe(true);
    expect(video.autoplay).toBe(false);
    expect(video.muted).toBe(false);
  });

  it('reduced motion swaps ambience for the poster still', () => {
    mockReducedMotion(true);
    const { container } = render(
      <MediaFrame src="/loop.mp4" alt="Forge" video ambient poster="/still.jpg" />,
    );
    expect(container.querySelector('video')).toBeNull();
    const img = container.querySelector('img') as HTMLImageElement;
    expect(img.getAttribute('src')).toBe('/still.jpg');
  });

  it('reduced motion without a poster: a controls-on video that does not autoplay', () => {
    mockReducedMotion(true);
    const { container } = render(<MediaFrame src="/loop.mp4" alt="" video ambient />);
    const video = container.querySelector('video') as HTMLVideoElement;
    expect(video.autoplay).toBe(false);
    expect(video.controls).toBe(true);
  });

  it('children mode hosts arbitrary media, ready immediately', () => {
    const { container } = render(
      <MediaFrame fig={1} caption="Drawn, not fetched">
        <svg role="presentation" data-testid="diagram" />
      </MediaFrame>,
    );
    const frame = container.querySelector('[data-state]') as HTMLElement;
    expect(frame.dataset['state']).toBe('ready');
    expect(screen.getByTestId('diagram')).toBeDefined();
    expect(frame.querySelector('[aria-hidden="true"]')).toBeNull();
  });
});
