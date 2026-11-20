import { fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FluidCursor } from './fluid-cursor';

/*
 * FluidCursor is a decorative WebGL sim that follows a mouse. The behavior
 * worth pinning is what happens when there is NO mouse (touch), no motion
 * budget, or no WebGL — it must cleanly do nothing and never leak a loop,
 * a listener, or a GL context.
 */

const originalGetContext = HTMLCanvasElement.prototype.getContext;
const originalMatchMedia = globalThis.matchMedia;
const originalHidden = Object.getOwnPropertyDescriptor(Document.prototype, 'hidden');

// Only two media features matter here: motion budget and pointer type.
function mockMedia({ reduced = false, finePointer = false } = {}) {
  globalThis.matchMedia = ((query: string) => ({
    matches:
      (query.includes('prefers-reduced-motion') && reduced) ||
      ((query.includes('pointer: fine') || query.includes('hover: hover')) && finePointer),
    media: query,
    onchange: null,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    dispatchEvent: () => false,
  })) as unknown as typeof matchMedia;
}

// A WebGL context stub rich enough for the sim to initialize and start its
// loop: the handful of calls that need real return values are stubbed, and
// everything else resolves to an inert no-op through the Proxy. loseContext is
// shared so unmount cleanup is observable.
const loseContext = vi.fn();
function fakeWebGL() {
  const overrides: Record<string, unknown> = {
    getProgramParameter: () => 0, // 0 active uniforms → skip the uniform scan
    getShaderParameter: () => true, // shaders "compile"
    getExtension: (name: string) =>
      name === 'WEBGL_lose_context' ? { loseContext } : name.includes('half_float') ? {} : null,
    createProgram: () => ({}),
    createShader: () => ({}),
    createBuffer: () => ({}),
    createTexture: () => ({}),
    createFramebuffer: () => ({}),
    getUniformLocation: () => ({}),
    drawingBufferWidth: 300,
    drawingBufferHeight: 150,
  };
  return new Proxy(overrides, {
    get: (target, prop: string) => (prop in target ? target[prop] : () => 0),
  });
}

function useFakeWebGL() {
  HTMLCanvasElement.prototype.getContext = vi.fn((type: string) =>
    type === 'webgl' ? fakeWebGL() : null,
  ) as unknown as typeof HTMLCanvasElement.prototype.getContext;
}

function setHidden(hidden: boolean) {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
}

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  HTMLCanvasElement.prototype.getContext = originalGetContext;
  globalThis.matchMedia = originalMatchMedia;
  if (originalHidden) Object.defineProperty(Document.prototype, 'hidden', originalHidden);
  vi.restoreAllMocks();
});

describe('FluidCursor — surface', () => {
  it('is a decorative, non-interactive, full-viewport overlay', () => {
    mockMedia({ finePointer: true });
    const { container } = render(<FluidCursor />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.className).toContain('pointer-events-none');
    expect(root.className).toContain('fixed');
    expect(root.querySelector('canvas')).not.toBeNull();
  });
});

describe('FluidCursor — when it must not run', () => {
  it('skips entirely on a coarse pointer (touch): no context, no loop, no listeners', () => {
    mockMedia({ finePointer: false }); // a phone: hover:none, pointer:coarse
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext');
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    const addWin = vi.spyOn(window, 'addEventListener');
    render(<FluidCursor />);
    expect(getContext).not.toHaveBeenCalled();
    expect(raf).not.toHaveBeenCalled();
    expect(addWin).not.toHaveBeenCalledWith('pointermove', expect.anything());
  });

  it('skips entirely under prefers-reduced-motion', () => {
    mockMedia({ reduced: true, finePointer: true });
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext');
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    render(<FluidCursor />);
    expect(getContext).not.toHaveBeenCalled();
    expect(raf).not.toHaveBeenCalled();
  });

  it('bails without a WebGL context and never throws', () => {
    mockMedia({ finePointer: true });
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const raf = vi.spyOn(window, 'requestAnimationFrame');
    expect(() => render(<FluidCursor />)).not.toThrow();
    expect(raf).not.toHaveBeenCalled(); // no gl → no loop
  });
});

describe('FluidCursor — lifecycle (fine pointer + WebGL)', () => {
  it('starts the animation loop', () => {
    mockMedia({ finePointer: true });
    useFakeWebGL();
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    render(<FluidCursor />);
    expect(raf).toHaveBeenCalled();
  });

  it('handles pointer movement without throwing', () => {
    mockMedia({ finePointer: true });
    useFakeWebGL();
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    render(<FluidCursor />);
    expect(() => fireEvent.pointerMove(window, { clientX: 40, clientY: 30 })).not.toThrow();
  });

  it('pauses the loop when the tab is hidden and resumes when visible', () => {
    mockMedia({ finePointer: true });
    useFakeWebGL();
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(7);
    const cancel = vi.spyOn(window, 'cancelAnimationFrame');
    render(<FluidCursor />);

    setHidden(true);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(cancel).toHaveBeenCalledWith(7);

    raf.mockClear();
    setHidden(false);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(raf).toHaveBeenCalled(); // rescheduled on return
  });

  it('cleans up on unmount: cancels rAF, drops listeners, loses the GL context', () => {
    mockMedia({ finePointer: true });
    useFakeWebGL();
    vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(9);
    const cancel = vi.spyOn(window, 'cancelAnimationFrame');
    const removeWin = vi.spyOn(window, 'removeEventListener');
    const removeDoc = vi.spyOn(document, 'removeEventListener');
    const { unmount } = render(<FluidCursor />);
    unmount();
    expect(cancel).toHaveBeenCalledWith(9);
    expect(removeWin).toHaveBeenCalledWith('pointermove', expect.anything());
    expect(removeWin).toHaveBeenCalledWith('resize', expect.anything());
    expect(removeDoc).toHaveBeenCalledWith('visibilitychange', expect.anything());
    expect(loseContext).toHaveBeenCalled();
  });
});
