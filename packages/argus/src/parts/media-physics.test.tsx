import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Root } from './root';
import { Portal } from './portal';
import { Viewer } from './viewer';
import { Media } from './media';
import { Next } from './next';
import { Previous } from './previous';
import type { ArgusItem } from '../types';

const items: ArgusItem[] = [
  { id: 'a', src: 'a.jpg', alt: 'Item A' },
  { id: 'b', src: 'b.jpg', alt: 'Item B' },
  { id: 'c', src: 'c.jpg', alt: 'Item C' },
];

const Gallery = () => (
  <Root items={items} defaultOpen="a">
    <Portal>
      <Viewer>
        <Media />
        <Previous />
        <Next />
      </Viewer>
    </Portal>
  </Root>
);

const GalleryFromB = () => (
  <Root items={items} defaultOpen="b">
    <Portal>
      <Viewer>
        <Media />
        <Previous />
        <Next />
      </Viewer>
    </Portal>
  </Root>
);

const stage = () => document.querySelector('[data-argus-media]') as HTMLElement;
const frame = () => document.querySelector('[data-argus-frame]') as HTMLElement;

/**
 * jsdom has no layout, so getBoundingClientRect/offsetWidth are all zero
 * by default. Fixes the stage at 200x200 centered on (300, 200) — the same
 * point every gesture test below fires pointer/wheel events at — and the
 * frame at the same 200x200, so the anchor lands at (0, 0) (matching what
 * the un-mocked source tests got "for free" from jsdom's zeroed rect) while
 * still giving clampView real, non-degenerate bounds to enforce.
 */
const mockLayout = () => {
  Object.defineProperty(stage(), 'getBoundingClientRect', {
    value: () => ({ left: 200, top: 100, right: 400, bottom: 300, width: 200, height: 200 }),
    configurable: true,
  });
  Object.defineProperty(frame(), 'offsetWidth', { value: 200, configurable: true });
  Object.defineProperty(frame(), 'offsetHeight', { value: 200, configurable: true });
};

describe('media physics', () => {
  it('drag-down past the distance threshold dismisses', async () => {
    render(<Gallery />);
    mockLayout();
    fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 200, clientY: 100 });
    fireEvent.pointerMove(stage(), { pointerId: 1, clientX: 200, clientY: 300 });
    expect(frame().style.transform).toContain('translateY(200px)');
    expect(frame().dataset['dismissing']).toBe('true');
    fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 200, clientY: 300 });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('a short pull springs back instead of dismissing', () => {
    render(<Gallery />);
    mockLayout();
    fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 200, clientY: 100 });
    fireEvent.pointerMove(stage(), { pointerId: 1, clientX: 200, clientY: 135 });
    fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 200, clientY: 135 });
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(frame().style.transform).toBe('');
  });

  it('double-tap zooms in anchored at the tap, double-tap again resets', () => {
    render(<Gallery />);
    mockLayout();
    for (const _ of [0, 1]) {
      fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 300, clientY: 200 });
      fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 300, clientY: 200 });
    }
    expect(frame().style.transform).toContain('scale(2.5)');
    expect(frame().dataset['zoomed']).toBe('true');
    for (const _ of [0, 1]) {
      fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 300, clientY: 200 });
      fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 300, clientY: 200 });
    }
    expect(frame().style.transform).toBe('');
    expect(frame().dataset['zoomed']).toBe('false');
  });

  it('when zoomed, a single-pointer drag pans instead of dismissing, and stays clamped', () => {
    render(<Gallery />);
    mockLayout();
    // double-tap zoom anchored dead-center (px=py=0 at the mocked rect)
    for (const _ of [0, 1]) {
      fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 300, clientY: 200 });
      fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 300, clientY: 200 });
    }
    fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 300, clientY: 200 });
    fireEvent.pointerMove(stage(), { pointerId: 1, clientX: 340, clientY: 260 });
    fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 340, clientY: 260 });
    expect(screen.getByRole('dialog')).toBeDefined();
    // frame 200x200 at s=2.5 => 500x500; bound = (500-200)/2 = 150 either
    // axis, well clear of this 40/60px pan — unclamped, matches the pan.
    expect(frame().style.transform).toContain('translate(40px, 60px)');
  });

  it('wheel zooms toward the cursor', () => {
    render(<Gallery />);
    mockLayout();
    fireEvent.wheel(stage(), { deltaY: -500, clientX: 300, clientY: 200 });
    expect(frame().dataset['zoomed']).toBe('true');
    fireEvent.wheel(stage(), { deltaY: 2000, clientX: 300, clientY: 200 });
    expect(frame().dataset['zoomed']).toBe('false');
  });

  it('pinch zooms with two pointers', () => {
    render(<Gallery />);
    mockLayout();
    fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 100, clientY: 200 });
    fireEvent.pointerDown(stage(), { pointerId: 2, clientX: 140, clientY: 200 });
    fireEvent.pointerMove(stage(), { pointerId: 2, clientX: 180, clientY: 200 });
    expect(frame().dataset['zoomed']).toBe('true');
    fireEvent.pointerUp(stage(), { pointerId: 2, clientX: 180, clientY: 200 });
    fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 100, clientY: 200 });
    expect(screen.getByRole('dialog')).toBeDefined();
  });

  it('navigating resets the zoom for the fresh item', () => {
    render(<Gallery />);
    mockLayout();
    fireEvent.wheel(stage(), { deltaY: -500, clientX: 300, clientY: 200 });
    expect(frame().dataset['zoomed']).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Next item' }));
    expect(frame().dataset['zoomed']).toBe('false');
    expect(frame().style.transform).toBe('');
  });

  it('a pan cannot escape the clampView bounds even under a huge drag', () => {
    render(<Gallery />);
    mockLayout();
    const dialog = screen.getByRole('dialog');
    // '+' is anchored at stage center (px=py=0) regardless of cursor — five
    // presses guarantees saturation at ZOOM_MAX (1 * 1.5^5 ≈ 7.6 > 4).
    for (let i = 0; i < 5; i++) fireEvent.keyDown(dialog, { key: '+' });
    expect(frame().dataset['zoomed']).toBe('true');
    fireEvent.pointerDown(stage(), { pointerId: 1, clientX: 300, clientY: 200 });
    fireEvent.pointerMove(stage(), { pointerId: 1, clientX: 300, clientY: 100300 });
    fireEvent.pointerUp(stage(), { pointerId: 1, clientX: 300, clientY: 100300 });
    // frame 200x200 at s=4 => 800x800; bound = (800-200)/2 = 300
    expect(frame().style.transform).toContain('translate(0px, 300px)');
  });

  it('+/- keyboard zoom changes data-zoomed without any gesture', () => {
    render(<Gallery />);
    mockLayout();
    const dialog = screen.getByRole('dialog');
    expect(frame().dataset['zoomed']).toBe('false');
    fireEvent.keyDown(dialog, { key: '+' });
    expect(frame().dataset['zoomed']).toBe('true');
    fireEvent.keyDown(dialog, { key: '-' });
    expect(frame().dataset['zoomed']).toBe('false');
  });
});

describe('paging crossfade', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('does not fire on the initial mount, only when paging to a different item', () => {
    render(<Gallery />);
    mockLayout();
    Element.prototype.animate = vi.fn(() => ({ onfinish: null }) as unknown as Animation);
    expect(frame().animate).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Next item' }));
    expect(frame().animate).toHaveBeenCalledTimes(1);
  });

  it('direction sign follows the index delta', () => {
    render(<GalleryFromB />);
    mockLayout();
    Element.prototype.animate = vi.fn(() => ({ onfinish: null }) as unknown as Animation);

    fireEvent.click(screen.getByRole('button', { name: 'Next item' })); // b -> c, index 1 -> 2
    expect(frame().animate).toHaveBeenNthCalledWith(
      1,
      [
        { opacity: 0, transform: 'translateX(28px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );

    fireEvent.click(screen.getByRole('button', { name: 'Previous item' })); // c -> b, index 2 -> 1
    fireEvent.click(screen.getByRole('button', { name: 'Previous item' })); // b -> a, index 1 -> 0
    expect(frame().animate).toHaveBeenNthCalledWith(
      3,
      [
        { opacity: 0, transform: 'translateX(-28px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
  });

  it('prefers-reduced-motion suppresses the crossfade', () => {
    const original = globalThis.matchMedia;
    globalThis.matchMedia = ((query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    })) as unknown as typeof matchMedia;

    render(<Gallery />);
    mockLayout();
    Element.prototype.animate = vi.fn(() => ({ onfinish: null }) as unknown as Animation);
    fireEvent.click(screen.getByRole('button', { name: 'Next item' }));
    expect(frame().animate).not.toHaveBeenCalled();

    globalThis.matchMedia = original;
  });
});
