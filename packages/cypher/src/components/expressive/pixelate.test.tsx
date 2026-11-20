import { fireEvent, render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fitGrid, Pixelate } from './pixelate';

describe('fitGrid', () => {
  it('respects the tile budget and the hard 400 cap', () => {
    for (const [aspect, budget] of [
      [16 / 9, 400],
      [1, 400],
      [3 / 4, 220],
      [2.4, 1000], // asks above the cap
    ] as const) {
      const { cols, rows } = fitGrid(aspect, budget);
      expect(cols * rows).toBeLessThanOrEqual(Math.min(400, budget));
      expect(cols).toBeGreaterThan(0);
      expect(rows).toBeGreaterThan(0);
    }
  });

  it('tracks the aspect ratio', () => {
    const wide = fitGrid(2, 400);
    expect(wide.cols).toBeGreaterThan(wide.rows);
    const tall = fitGrid(0.5, 400);
    expect(tall.rows).toBeGreaterThan(tall.cols);
  });
});

describe('Pixelate', () => {
  const originalGetContext = HTMLCanvasElement.prototype.getContext;

  beforeEach(() => {
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      drawImage: vi.fn(),
      getImageData: vi.fn((_x: number, _y: number, w: number, h: number) => ({
        data: new Uint8ClampedArray(w * h * 4).fill(128),
      })),
    })) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  });

  afterEach(() => {
    HTMLCanvasElement.prototype.getContext = originalGetContext;
  });

  const loadImage = (container: HTMLElement, width = 640, height = 400) => {
    const img = container.querySelector('img') as HTMLImageElement;
    Object.defineProperty(img, 'naturalWidth', { configurable: true, value: width });
    Object.defineProperty(img, 'naturalHeight', { configurable: true, value: height });
    fireEvent.load(img);
    return img;
  };

  it('keeps the real image (and its alt) in the DOM; tiles are decorative', () => {
    const { container } = render(<Pixelate src="x.png" alt="The evidence" maxTiles={100} />);
    loadImage(container);
    const img = container.querySelector('img') as HTMLImageElement;
    expect(img.alt).toBe('The evidence');
    const layer = container.querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(layer).not.toBeNull();
    expect(layer.children.length).toBeLessThanOrEqual(100);
    expect(layer.children.length).toBeGreaterThan(0);
  });

  it('gives each tile its sampled color and static position vars', () => {
    const { container } = render(<Pixelate src="x.png" alt="a" maxTiles={60} />);
    loadImage(container);
    const tile = container.querySelector('.cy-pixelate-tile') as HTMLElement;
    // jsdom normalizes to comma syntax; browsers keep the space form
    expect(tile.style.backgroundColor.replaceAll(',', '')).toBe('rgb(128 128 128)');
    expect(tile.style.getPropertyValue('--tx')).not.toBe('');
    expect(tile.style.getPropertyValue('--ty')).not.toBe('');
  });

  it('pointer moves write the cascade origin and flip the pixelated state', () => {
    const { container } = render(<Pixelate src="x.png" alt="a" maxTiles={60} />);
    loadImage(container);
    const root = container.firstElementChild as HTMLElement;
    root.getBoundingClientRect = vi.fn(
      () => ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect,
    );
    fireEvent.pointerMove(root, { pointerType: 'mouse', clientX: 50, clientY: 50 });
    expect(root.style.getPropertyValue('--px-x')).toBe('0.25');
    expect(root.style.getPropertyValue('--px-y')).toBe('0.5');
    expect(root.dataset['pixelated']).toBe('true');
    fireEvent.pointerLeave(root, { pointerType: 'mouse' });
    expect(root.dataset['pixelated']).toBe('false');
  });

  it('touch taps toggle the cascade instead of following hover', () => {
    const { container } = render(<Pixelate src="x.png" alt="a" maxTiles={60} />);
    loadImage(container);
    const root = container.firstElementChild as HTMLElement;
    root.getBoundingClientRect = vi.fn(
      () => ({ left: 0, top: 0, width: 200, height: 100 }) as DOMRect,
    );
    fireEvent.pointerDown(root, { pointerType: 'touch', clientX: 20, clientY: 20 });
    expect(root.dataset['pixelated']).toBe('true');
    fireEvent.pointerLeave(root, { pointerType: 'touch' }); // must NOT reset touch
    expect(root.dataset['pixelated']).toBe('true');
    fireEvent.pointerDown(root, { pointerType: 'touch', clientX: 20, clientY: 20 });
    expect(root.dataset['pixelated']).toBe('false');
  });

  it('stays inert when sampling fails (tainted canvas) — image untouched', () => {
    HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
      drawImage: vi.fn(),
      getImageData: vi.fn(() => {
        throw new DOMException('tainted', 'SecurityError');
      }),
    })) as unknown as typeof HTMLCanvasElement.prototype.getContext;
    const { container } = render(<Pixelate src="x.png" alt="a" />);
    loadImage(container);
    expect(container.querySelector('.cy-pixelate-tile')).toBeNull();
    const root = container.firstElementChild as HTMLElement;
    fireEvent.pointerMove(root, { pointerType: 'mouse', clientX: 10, clientY: 10 });
    expect(root.dataset['pixelated']).toBe('false');
  });

  it('samples an already-complete (cached) image without waiting for onLoad', () => {
    const { container, rerender } = render(<Pixelate src="x.png" alt="a" maxTiles={60} />);
    const img = container.querySelector('img') as HTMLImageElement;
    Object.defineProperty(img, 'naturalWidth', { value: 640, configurable: true });
    Object.defineProperty(img, 'naturalHeight', { value: 400, configurable: true });
    Object.defineProperty(img, 'complete', { value: true, configurable: true });
    // No fireEvent.load: re-render so the ref re-runs and sees the completed image.
    rerender(<Pixelate src="x.png" alt="a" maxTiles={60} />);
    expect(container.querySelector('.cy-pixelate-tile')).not.toBeNull();
  });

  it('resamples after src, crossOrigin, and maxTiles change', () => {
    const { container, rerender } = render(
      <Pixelate src="first.png" alt="a" maxTiles={4} crossOrigin="anonymous" />,
    );
    loadImage(container, 100, 100);
    expect(container.querySelectorAll('.cy-pixelate-tile')).toHaveLength(4);
    expect(HTMLCanvasElement.prototype.getContext).toHaveBeenCalledTimes(1);

    rerender(<Pixelate src="second.png" alt="a" maxTiles={4} crossOrigin="anonymous" />);
    loadImage(container, 100, 100);
    expect(HTMLCanvasElement.prototype.getContext).toHaveBeenCalledTimes(2);

    rerender(<Pixelate src="second.png" alt="a" maxTiles={4} crossOrigin="use-credentials" />);
    loadImage(container, 100, 100);
    expect(HTMLCanvasElement.prototype.getContext).toHaveBeenCalledTimes(3);

    rerender(<Pixelate src="second.png" alt="a" maxTiles={9} crossOrigin="use-credentials" />);
    loadImage(container, 100, 100);
    expect(HTMLCanvasElement.prototype.getContext).toHaveBeenCalledTimes(4);
    expect(container.querySelectorAll('.cy-pixelate-tile')).toHaveLength(9);
  });

  it('ships a prefers-reduced-motion static fallback in the stylesheet contract', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    const reducedBlock = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(reducedBlock).toContain('.cy-pixelate-tile');
    expect(reducedBlock).toContain('transition: none');
    // reduced motion resolves the pixelated state to a flat mosaic: the 3D lift is dropped
    expect(reducedBlock).toMatch(/\[data-pixelated='true'\][^}]*transform:\s*none/s);
  });
});
