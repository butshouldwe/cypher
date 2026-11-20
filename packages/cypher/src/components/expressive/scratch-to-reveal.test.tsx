import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScratchToReveal, transparentRatio } from './scratch-to-reveal';

describe('transparentRatio', () => {
  it('measures the scratched fraction from alpha bytes', () => {
    const opaque = new Uint8ClampedArray(4 * 100).fill(255);
    expect(transparentRatio(opaque, 1)).toBe(0);
    const half = new Uint8ClampedArray(4 * 100).fill(255);
    for (let i = 0; i < 50; i++) half[i * 4 + 3] = 0;
    expect(transparentRatio(half, 1)).toBeCloseTo(0.5);
    expect(transparentRatio(new Uint8ClampedArray(0))).toBe(0);
  });
});

describe('ScratchToReveal', () => {
  const originalGetContext = HTMLCanvasElement.prototype.getContext;
  let alphaZero: boolean;
  let context: CanvasRenderingContext2D;

  beforeEach(() => {
    alphaZero = false;
    context = {
      drawImage: vi.fn(),
      setTransform: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      getImageData: vi.fn(() => ({
        data: new Uint8ClampedArray(4 * 64).fill(alphaZero ? 0 : 255),
      })),
      fillStyle: '',
      globalCompositeOperation: 'source-over',
    } as unknown as CanvasRenderingContext2D;
    HTMLCanvasElement.prototype.getContext = vi.fn(
      () => context,
    ) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  });

  afterEach(() => {
    HTMLCanvasElement.prototype.getContext = originalGetContext;
  });

  const setup = (props: Partial<Parameters<typeof ScratchToReveal>[0]> = {}) => {
    const onReveal = vi.fn();
    const { container } = render(
      <ScratchToReveal onReveal={onReveal} {...props}>
        <p>the verdict</p>
      </ScratchToReveal>,
    );
    const canvas = container.querySelector('canvas') as HTMLCanvasElement;
    canvas.getBoundingClientRect = vi.fn(
      () => ({ left: 0, top: 0, width: 300, height: 150 }) as DOMRect,
    );
    return { container, canvas, onReveal };
  };

  it('keeps the verdict in the DOM and the foil decorative', () => {
    const { canvas } = setup();
    expect(screen.getByText('the verdict')).toBeDefined();
    expect(canvas.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByText('Scratch to reveal')).toBeDefined();
  });

  it('tracks host resizes while preserving the scratched bitmap', () => {
    let notify: ResizeObserverCallback | undefined;
    const original = globalThis.ResizeObserver;
    class MockResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        notify = callback;
      }
      observe() {}
      disconnect() {}
    }
    globalThis.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
    try {
      const { container, canvas } = setup();
      const host = container.firstElementChild as HTMLElement;
      let width = 240;
      let height = 120;
      Object.defineProperties(host, {
        offsetWidth: { configurable: true, get: () => width },
        offsetHeight: { configurable: true, get: () => height },
      });

      act(() => notify?.([], {} as ResizeObserver));
      expect(canvas.width).toBe(240);
      expect(canvas.height).toBe(120);

      width = 360;
      height = 180;
      act(() => notify?.([], {} as ResizeObserver));
      expect(canvas.width).toBe(360);
      expect(canvas.height).toBe(180);
      expect(context.drawImage).toHaveBeenCalled();
    } finally {
      globalThis.ResizeObserver = original;
    }
  });

  it('the Reveal button is the keyboard path — fades the foil and fires onReveal once', () => {
    const { canvas, onReveal } = setup();
    const button = screen.getByRole('button', { name: 'Reveal' });
    expect(canvas.className).toContain('motion-reduce:transition-none');
    fireEvent.click(button);
    expect(onReveal).toHaveBeenCalledOnce();
    expect(canvas.className).toContain('opacity-0');
    expect(screen.queryByText('Scratch to reveal')).toBeNull();
  });

  it('fires onReveal once per reveal in StrictMode', () => {
    const onReveal = vi.fn();
    render(
      <StrictMode>
        <ScratchToReveal onReveal={onReveal}>the verdict</ScratchToReveal>
      </StrictMode>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Reveal' }));
    expect(onReveal).toHaveBeenCalledOnce();
  });

  it('scratching past the threshold concedes the foil', () => {
    const { canvas, onReveal } = setup({ threshold: 0.4 });
    fireEvent.pointerDown(canvas, { clientX: 50, clientY: 50 });
    alphaZero = true; // the foil is now mostly gone
    for (let i = 0; i < 12; i++) {
      fireEvent.pointerMove(canvas, { clientX: 60 + i * 4, clientY: 60 });
    }
    expect(onReveal).toHaveBeenCalledOnce();
  });

  it('stops scratching once revealed', () => {
    const { canvas, onReveal } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Reveal' }));
    fireEvent.pointerDown(canvas, { clientX: 10, clientY: 10 });
    fireEvent.pointerMove(canvas, { clientX: 20, clientY: 20 });
    expect(onReveal).toHaveBeenCalledTimes(1);
  });

  it('the Reveal button carries the design system target-min so it is tappable', () => {
    const button = setup().container.querySelector('button') as HTMLButtonElement;
    expect(button.className).toContain('min-h-[var(--cy-target-min)]');
  });

  it('reduced motion skips the foil and shows the verdict without firing onReveal', () => {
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
    try {
      const { canvas, onReveal } = setup();
      expect(screen.getByText('the verdict')).toBeDefined();
      expect(screen.queryByText('Scratch to reveal')).toBeNull();
      expect(canvas.className).toContain('opacity-0');
      expect(onReveal).not.toHaveBeenCalled();
    } finally {
      globalThis.matchMedia = original;
    }
  });

  it('degrades without a 2D context — scratching is a no-op and the button still reveals', () => {
    HTMLCanvasElement.prototype.getContext = vi.fn(
      () => null,
    ) as unknown as typeof HTMLCanvasElement.prototype.getContext;
    const { canvas, onReveal } = setup();
    expect(() => {
      fireEvent.pointerDown(canvas, { clientX: 5, clientY: 5 });
      fireEvent.pointerMove(canvas, { clientX: 15, clientY: 15 });
    }).not.toThrow();
    expect(onReveal).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Reveal' }));
    expect(onReveal).toHaveBeenCalledOnce();
  });
});
