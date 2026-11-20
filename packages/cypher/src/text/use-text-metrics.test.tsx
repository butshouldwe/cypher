import { act, renderHook, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useTextMetrics } from './use-text-metrics';

const originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts');

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (originalFonts) Object.defineProperty(document, 'fonts', originalFonts);
  else Reflect.deleteProperty(document, 'fonts');
  document.body.replaceChildren();
});

describe('useTextMetrics', () => {
  it('derives live measurement styles from the referenced element', async () => {
    const load = vi.fn<FontFaceSet['load']>().mockResolvedValue([]);
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { load },
    });

    const context = {
      font: '',
      measureText: (text: string) => ({ width: text.length * 10 }),
    } as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);

    class TestResizeObserver implements ResizeObserver {
      constructor(private readonly callback: ResizeObserverCallback) {}

      observe(): void {
        this.callback(
          [{ contentBoxSize: [{ inlineSize: 90 }] }] as unknown as ResizeObserverEntry[],
          this,
        );
      }

      disconnect(): void {}
      unobserve(): void {}
    }
    vi.stubGlobal('ResizeObserver', TestResizeObserver);

    const element = document.createElement('p');
    element.style.fontStyle = 'italic';
    element.style.fontWeight = '600';
    element.style.fontSize = '20px';
    element.style.fontFamily = 'Test Serif';
    element.style.lineHeight = 'normal';
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({ width: 300 } as DOMRect);
    document.body.appendChild(element);
    const ref = createRef<HTMLElement>();
    ref.current = element;

    const { result, unmount } = renderHook(() =>
      useTextMetrics(ref, {
        text: 'alpha beta gamma delta',
        maxLines: 2,
      }),
    );

    await act(async () => Promise.resolve());
    await waitFor(() => expect(result.current.ready).toBe(true));

    expect(load).toHaveBeenCalledOnce();
    expect(load).toHaveBeenCalledWith('italic 600 20px "Test Serif"', 'alpha beta gamma delta');
    expect(result.current.clampHeight).toBe(56);

    act(() => {
      element.style.fontWeight = '700';
      element.style.lineHeight = '32px';
    });

    await waitFor(() => expect(result.current.clampHeight).toBe(64));
    expect(load).toHaveBeenLastCalledWith('italic 700 20px "Test Serif"', 'alpha beta gamma delta');

    unmount();
    element.remove();
  });

  it('reports the CSS-clamp fallback when the element cannot be measured', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const element = document.createElement('p');
    document.body.appendChild(element);
    const ref = createRef<HTMLElement>();
    ref.current = element;

    const { result } = renderHook(() =>
      useTextMetrics(ref, {
        text: 'Most teams evaluate LLM integrations on latency, accuracy, and cost.',
        maxLines: 3,
      }),
    );

    expect(result.current.ready).toBe(false);
    expect(result.current.truncated).toBe(false);
  });
});
