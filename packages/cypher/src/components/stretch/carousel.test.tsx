import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
// Deliberately imports the compat shim: this suite passing IS the proof that
// the media-suite Carousel (§4) breaks no stretch/carousel consumer.
import { Carousel } from './carousel';

const slides = ['one', 'two', 'three'].map((name) => <div key={name}>{name}</div>);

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
  vi.useRealTimers();
});

describe('Carousel', () => {
  it('keeps the carousel/slide semantics and a focusable track', () => {
    render(<Carousel label="Claims">{slides}</Carousel>);
    const root = screen.getByRole('group', { name: 'Claims' });
    expect(root.getAttribute('aria-roledescription')).toBe('carousel');
    expect(screen.getByRole('group', { name: '1 of 3' })).toBeDefined();
    const track = root.querySelector('[tabindex="0"]');
    expect(track).not.toBeNull();
  });

  it('arrows and dots move the active slide; edges disable without loop', () => {
    render(<Carousel label="Claims">{slides}</Carousel>);
    const next = screen.getByRole('button', { name: 'Next slide' });
    const previous = screen.getByRole('button', { name: 'Previous slide' });
    expect((previous as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(next);
    fireEvent.click(next);
    expect((next as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Go to slide 3' }).getAttribute('aria-current')).toBe(
      'true',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Go to slide 1' }));
    expect(screen.getByRole('button', { name: 'Go to slide 1' }).getAttribute('aria-current')).toBe(
      'true',
    );
  });

  it('loops when asked', () => {
    render(
      <Carousel label="Claims" loop defaultIndex={2}>
        {slides}
      </Carousel>,
    );
    const next = screen.getByRole('button', { name: 'Next slide' });
    expect((next as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(next);
    expect(screen.getByRole('button', { name: 'Go to slide 1' }).getAttribute('aria-current')).toBe(
      'true',
    );
  });

  it('supports arrow keys, Home and End on the track', () => {
    const onIndexChange = vi.fn();
    render(
      <Carousel label="Claims" onIndexChange={onIndexChange}>
        {slides}
      </Carousel>,
    );
    const track = screen.getByRole('group', { name: 'Claims' }).querySelector('[tabindex="0"]')!;
    fireEvent.keyDown(track, { key: 'ArrowRight' });
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    fireEvent.keyDown(track, { key: 'End' });
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    fireEvent.keyDown(track, { key: 'Home' });
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
    fireEvent.keyDown(track, { key: 'ArrowLeft' }); // clamped at 0 → no new call
    expect(onIndexChange).toHaveBeenCalledTimes(3);
  });

  it('mouse drag engages the drag state and settles onto a slide', () => {
    render(<Carousel label="Claims">{slides}</Carousel>);
    const track = screen
      .getByRole('group', { name: 'Claims' })
      .querySelector('[tabindex="0"]') as HTMLElement;
    fireEvent.pointerDown(track, { pointerType: 'mouse', button: 0, clientX: 300 });
    expect(track.dataset['dragging']).toBe('true');
    fireEvent.pointerMove(track, { pointerType: 'mouse', clientX: 120 });
    fireEvent.pointerUp(track, { pointerType: 'mouse', clientX: 120 });
    expect(track.dataset['dragging']).toBeUndefined();
  });

  it('touch input is left to native scroll physics', () => {
    render(<Carousel label="Claims">{slides}</Carousel>);
    const track = screen
      .getByRole('group', { name: 'Claims' })
      .querySelector('[tabindex="0"]') as HTMLElement;
    fireEvent.pointerDown(track, { pointerType: 'touch', clientX: 300 });
    expect(track.dataset['dragging']).toBeUndefined();
  });

  it('lazy mounts content only near the active slide', () => {
    render(
      <Carousel label="Claims" lazy>
        {slides}
      </Carousel>,
    );
    expect(screen.getByText('one')).toBeDefined();
    expect(screen.getByText('two')).toBeDefined();
    expect(screen.queryByText('three')).toBeNull();
  });

  it('autoplay advances, shows a pause control, and honours it', () => {
    mockReducedMotion(false);
    vi.useFakeTimers();
    render(
      <Carousel label="Claims" autoplay={1000} loop>
        {slides}
      </Carousel>,
    );
    const pause = screen.getByRole('button', { name: 'Pause auto-advance' });
    act(() => void vi.advanceTimersByTime(1100));
    expect(screen.getByRole('button', { name: 'Go to slide 2' }).getAttribute('aria-current')).toBe(
      'true',
    );
    fireEvent.click(pause);
    act(() => void vi.advanceTimersByTime(2200));
    expect(screen.getByRole('button', { name: 'Go to slide 2' }).getAttribute('aria-current')).toBe(
      'true',
    );
    expect(screen.getByRole('button', { name: 'Play auto-advance' })).toBeDefined();
  });

  it('never autoplays under prefers-reduced-motion', () => {
    mockReducedMotion(true);
    vi.useFakeTimers();
    render(
      <Carousel label="Claims" autoplay={1000} loop>
        {slides}
      </Carousel>,
    );
    act(() => void vi.advanceTimersByTime(3500));
    expect(screen.getByRole('button', { name: 'Go to slide 1' }).getAttribute('aria-current')).toBe(
      'true',
    );
  });

  it('politeness flips with autoplay state (APG)', () => {
    mockReducedMotion(false);
    render(
      <Carousel label="Claims" autoplay={5000}>
        {slides}
      </Carousel>,
    );
    const track = screen.getByRole('group', { name: 'Claims' }).querySelector('[tabindex="0"]')!;
    expect(track.getAttribute('aria-live')).toBe('off');
    fireEvent.click(screen.getByRole('button', { name: 'Pause auto-advance' }));
    expect(track.getAttribute('aria-live')).toBe('polite');
  });
});
