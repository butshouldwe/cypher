// TODO(token): allow 72px, 72px — fixture and contract values have no semantic token equivalent.
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Carousel } from './carousel';

/*
 * The v2 additions live here; the original stretch contract (arrows, dots,
 * keyboard, autoplay, lazy, reduced motion) still runs unchanged in
 * ../stretch/carousel.test.tsx against the compat re-export.
 */

const slides = ['one', 'two', 'three'].map((name) => <div key={name}>{name}</div>);

const trackOf = (label: string) =>
  screen.getByRole('group', { name: label }).querySelector('[tabindex="0"]') as HTMLElement;

type RTLScrollMode = 'default' | 'negative' | 'reverse';

const rtlScrollModeCases = [
  [
    'default',
    { slideOne: 0, slideTwo: 100, slideThree: 200, dragged: 150, nearEnd: 10, min: 0, max: 200 },
  ],
  [
    'negative',
    {
      slideOne: -200,
      slideTwo: -100,
      slideThree: 0,
      dragged: -50,
      nearEnd: -190,
      min: -200,
      max: 0,
    },
  ],
  [
    'reverse',
    { slideOne: 200, slideTwo: 100, slideThree: 0, dragged: 50, nearEnd: 190, min: 0, max: 200 },
  ],
] as const satisfies readonly (readonly [
  RTLScrollMode,
  {
    slideOne: number;
    slideTwo: number;
    slideThree: number;
    dragged: number;
    nearEnd: number;
    min: number;
    max: number;
  },
])[];

const physicalRTLScrollLeft = (mode: RTLScrollMode, native: number, max = 200) => {
  if (mode === 'default') return max - native;
  if (mode === 'negative') return -native;
  return native;
};

afterEach(() => {
  window.history.replaceState(null, '', '/');
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const setTrackGeometry = (
  track: HTMLElement,
  direction: 'ltr' | 'rtl' = 'ltr',
  rtlMode: RTLScrollMode = 'default',
) => {
  const max = 200;
  track.style.direction = direction;
  Object.defineProperty(track, 'clientWidth', { configurable: true, value: 100 });
  Object.defineProperty(track, 'scrollWidth', { configurable: true, value: 300 });
  let nativeScroll =
    direction === 'rtl' ? (rtlMode === 'default' ? 0 : rtlMode === 'negative' ? -max : max) : 0;
  const scrollWrites: number[] = [];
  Object.defineProperty(track, 'scrollLeft', {
    configurable: true,
    get: () => nativeScroll,
    set: (value: number) => {
      scrollWrites.push(value);
      const bounded =
        direction === 'rtl' && rtlMode === 'negative'
          ? Math.max(-max, Math.min(0, value))
          : Math.max(0, Math.min(max, value));
      nativeScroll = bounded === 0 ? 0 : bounded;
    },
  });
  const rectAt = (left: number) =>
    ({
      x: left,
      y: 0,
      left,
      right: left + 100,
      top: 0,
      bottom: 100,
      width: 100,
      height: 100,
      toJSON: () => ({}),
    }) as DOMRect;
  vi.spyOn(track, 'getBoundingClientRect').mockImplementation(() => rectAt(0));
  Array.from(track.children).forEach((child, slideIndex) => {
    const slide = child as HTMLElement;
    Object.defineProperty(slide, 'offsetWidth', { configurable: true, value: 100 });
    Object.defineProperty(slide, 'offsetLeft', {
      configurable: true,
      value: direction === 'rtl' ? 200 - slideIndex * 100 : slideIndex * 100,
    });
    vi.spyOn(slide, 'getBoundingClientRect').mockImplementation(() => {
      const physicalScroll =
        direction === 'rtl'
          ? physicalRTLScrollLeft(rtlMode, track.scrollLeft, max)
          : track.scrollLeft;
      return rectAt(slide.offsetLeft - physicalScroll);
    });
  });
  return { scrollWrites };
};

describe('Carousel v2', () => {
  it('progress as plate counter: position readout, no per-slide buttons', () => {
    render(
      <Carousel label="Plates" progress="counter">
        {slides}
      </Carousel>,
    );
    const root = screen.getByRole('group', { name: 'Plates' });
    expect(root.textContent).toContain('01 / 03');
    expect(screen.queryByRole('button', { name: 'Go to slide 1' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(root.textContent).toContain('02 / 03');
  });

  it('progress as etched ticks keeps per-slide targets', () => {
    render(
      <Carousel label="Plates" progress="ticks">
        {slides}
      </Carousel>,
    );
    const tick = screen.getByRole('button', { name: 'Go to slide 2' });
    fireEvent.click(tick);
    expect(tick.getAttribute('aria-current')).toBe('true');
  });

  it('progress none renders no apparatus between the arrows', () => {
    render(
      <Carousel label="Plates" progress="none">
        {slides}
      </Carousel>,
    );
    expect(screen.queryByRole('button', { name: 'Go to slide 1' })).toBeNull();
    expect(screen.getByRole('group', { name: 'Plates' }).textContent).not.toContain('/');
  });

  it('reads ?slide= from the URL at mount', () => {
    window.history.replaceState(null, '', '/?slide=2');
    render(
      <Carousel label="Plates" urlParam="slide">
        {slides}
      </Carousel>,
    );
    expect(screen.getByRole('button', { name: 'Go to slide 2' }).getAttribute('aria-current')).toBe(
      'true',
    );
  });

  it('writes the active slide back to the URL as you move', () => {
    render(
      <Carousel label="Plates" urlParam="slide">
        {slides}
      </Carousel>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(window.location.search).toBe('?slide=2');
    fireEvent.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(window.location.search).toBe('?slide=3');
  });

  it('ignores out-of-range or garbage URL indices', () => {
    window.history.replaceState(null, '', '/?slide=99');
    render(
      <Carousel label="Plates" urlParam="slide">
        {slides}
      </Carousel>,
    );
    expect(screen.getByRole('button', { name: 'Go to slide 1' }).getAttribute('aria-current')).toBe(
      'true',
    );
  });

  it('rubber-band: dragging past the end gives with resistance, then lets go', () => {
    render(<Carousel label="Plates">{slides}</Carousel>);
    const track = trackOf('Plates');
    fireEvent.pointerDown(track, { pointerType: 'mouse', button: 0, clientX: 100 });
    // dragging right at the very start overshoots the left edge (jsdom: max scroll 0)
    fireEvent.pointerMove(track, { pointerType: 'mouse', clientX: 220 });
    expect(track.style.transform).toContain('translateX');
    fireEvent.pointerUp(track, { pointerType: 'mouse', clientX: 220 });
    expect(track.style.transform).toBe('');
    expect(track.dataset['dragging']).toBeUndefined();
  });

  it('overshoot is capped so the band never stretches past 72px', () => {
    render(<Carousel label="Plates">{slides}</Carousel>);
    const track = trackOf('Plates');
    fireEvent.pointerDown(track, { pointerType: 'mouse', button: 0, clientX: 0 });
    fireEvent.pointerMove(track, { pointerType: 'mouse', clientX: 5000 });
    expect(track.style.transform).toBe('translateX(72px)');
    fireEvent.pointerUp(track, { pointerType: 'mouse', clientX: 5000 });
  });

  it('parallax and Ken-Burns are opt-in data hooks for the CSS layer', () => {
    const { rerender } = render(
      <Carousel label="Plates" parallax kenBurns>
        {slides}
      </Carousel>,
    );
    const root = screen.getByRole('group', { name: 'Plates' });
    expect(root.getAttribute('data-parallax')).not.toBeNull();
    expect(root.getAttribute('data-kenburns')).not.toBeNull();
    rerender(<Carousel label="Plates">{slides}</Carousel>);
    expect(root.getAttribute('data-parallax')).toBeNull();
    expect(root.getAttribute('data-kenburns')).toBeNull();
  });

  it('free mode releases the snap points', () => {
    render(
      <Carousel label="Plates" mode="free">
        {slides}
      </Carousel>,
    );
    expect(trackOf('Plates').className).toContain('snap-none');
  });

  it('free mode keeps the bounded projected position instead of snapping on release', () => {
    render(
      <Carousel label="Plates" mode="free">
        {slides}
      </Carousel>,
    );
    const track = trackOf('Plates');
    setTrackGeometry(track);
    track.scrollLeft = 40;
    vi.spyOn(performance, 'now').mockReturnValueOnce(0).mockReturnValueOnce(160);

    fireEvent.pointerDown(track, { pointerType: 'mouse', button: 0, pointerId: 1, clientX: 100 });
    fireEvent.pointerMove(track, { pointerType: 'mouse', pointerId: 1, clientX: 90 });
    fireEvent.pointerUp(track, { pointerType: 'mouse', pointerId: 1, clientX: 90 });

    expect(track.scrollLeft).toBe(60);
    expect(track.scrollLeft).toBeGreaterThanOrEqual(0);
    expect(track.scrollLeft).toBeLessThanOrEqual(200);
  });

  it('does not consume carousel keys from nested controls', () => {
    const onIndexChange = vi.fn<(index: number) => void>();
    render(
      <Carousel label="Plates" onIndexChange={onIndexChange}>
        <input aria-label="Slide input" />
        <div>two</div>
      </Carousel>,
    );

    expect(
      fireEvent.keyDown(screen.getByRole('textbox', { name: 'Slide input' }), { key: 'End' }),
    ).toBe(true);
    expect(onIndexChange).not.toHaveBeenCalled();
  });

  it('respects a track key event that was already prevented', () => {
    const onIndexChange = vi.fn<(index: number) => void>();
    render(
      <Carousel label="Plates" onIndexChange={onIndexChange}>
        {slides}
      </Carousel>,
    );
    const track = trackOf('Plates');
    track.addEventListener('keydown', (event) => event.preventDefault(), { capture: true });

    fireEvent.keyDown(track, { key: 'End' });

    expect(onIndexChange).not.toHaveBeenCalled();
  });

  it.each(rtlScrollModeCases)(
    'normalizes %s RTL navigation targets, active state, arrows, and drag',
    (rtlMode, native) => {
      vi.useFakeTimers();
      render(
        <Carousel label="Plates" dir="rtl">
          {slides}
        </Carousel>,
      );
      const track = trackOf('Plates');
      setTrackGeometry(track, 'rtl', rtlMode);
      const previous = screen.getByRole('button', { name: 'Previous slide' });
      const next = screen.getByRole('button', { name: 'Next slide' });

      expect((previous as HTMLButtonElement).disabled).toBe(true);
      expect((next as HTMLButtonElement).disabled).toBe(false);

      fireEvent.click(screen.getByRole('button', { name: 'Go to slide 2' }));
      expect(track.scrollLeft).toBe(native.slideTwo);
      expect(
        screen.getByRole('button', { name: 'Go to slide 2' }).getAttribute('aria-current'),
      ).toBe('true');
      expect((previous as HTMLButtonElement).disabled).toBe(false);
      expect((next as HTMLButtonElement).disabled).toBe(false);

      fireEvent.click(next);
      expect(track.scrollLeft).toBe(native.slideThree);
      expect(
        screen.getByRole('button', { name: 'Go to slide 3' }).getAttribute('aria-current'),
      ).toBe('true');
      expect((previous as HTMLButtonElement).disabled).toBe(false);
      expect((next as HTMLButtonElement).disabled).toBe(true);

      track.scrollLeft = native.slideOne;
      fireEvent.scroll(track);
      act(() => vi.advanceTimersByTime(20));
      expect(
        screen.getByRole('button', { name: 'Go to slide 1' }).getAttribute('aria-current'),
      ).toBe('true');
      expect((previous as HTMLButtonElement).disabled).toBe(true);
      expect((next as HTMLButtonElement).disabled).toBe(false);

      fireEvent.click(next);
      expect(track.scrollLeft).toBe(native.slideTwo);
      expect(
        screen.getByRole('button', { name: 'Go to slide 2' }).getAttribute('aria-current'),
      ).toBe('true');

      fireEvent.pointerDown(track, { pointerType: 'mouse', button: 0, pointerId: 2, clientX: 100 });
      fireEvent.pointerMove(track, { pointerType: 'mouse', pointerId: 2, clientX: 150 });
      expect(track.scrollLeft).toBe(native.dragged);
      fireEvent.pointerUp(track, { pointerType: 'mouse', pointerId: 2, clientX: 150 });
    },
  );

  it.each(rtlScrollModeCases)(
    'clamps %s RTL free-scroll momentum to its native bounds',
    (rtlMode, native) => {
      render(
        <Carousel label="Free plates" dir="rtl" mode="free">
          {slides}
        </Carousel>,
      );
      const track = trackOf('Free plates');
      setTrackGeometry(track, 'rtl', rtlMode);

      // Prime mode detection at the browser's initial right edge before moving
      // close to the bound where the free-scroll projection will overshoot.
      fireEvent.click(screen.getByRole('button', { name: 'Go to slide 1' }));
      track.scrollLeft = native.nearEnd;
      vi.spyOn(performance, 'now').mockReturnValueOnce(0).mockReturnValueOnce(160);

      fireEvent.pointerDown(track, { pointerType: 'mouse', button: 0, pointerId: 3, clientX: 100 });
      fireEvent.pointerMove(track, { pointerType: 'mouse', pointerId: 3, clientX: 0 });
      fireEvent.pointerUp(track, { pointerType: 'mouse', pointerId: 3, clientX: 0 });

      expect(track.scrollLeft).toBe(native.slideOne);
      expect(track.scrollLeft).toBeGreaterThanOrEqual(native.min);
      expect(track.scrollLeft).toBeLessThanOrEqual(native.max);
    },
  );

  it('restores scrollLeft after probing an RTL scroll mode', () => {
    render(
      <Carousel label="Probe plates" dir="rtl">
        {slides}
      </Carousel>,
    );
    const track = trackOf('Probe plates');
    const { scrollWrites } = setTrackGeometry(track, 'rtl', 'negative');
    const initialScrollLeft = track.scrollLeft;

    fireEvent.pointerDown(track, { pointerType: 'mouse', button: 0, pointerId: 4, clientX: 100 });

    expect(scrollWrites).toEqual([1, initialScrollLeft]);
    expect(track.scrollLeft).toBe(initialScrollLeft);
  });

  it('dots track pages, not slides, when slidesPerView > 1', () => {
    render(
      <Carousel label="Pages" slidesPerView={2}>
        {['a', 'b', 'c', 'd'].map((name) => (
          <div key={name}>{name}</div>
        ))}
      </Carousel>,
    );
    // 4 slides, 2 per view: the last slide shares the clamped end, so 3 pages
    expect(screen.getAllByRole('button', { name: /Go to slide/ })).toHaveLength(3);
  });
});
