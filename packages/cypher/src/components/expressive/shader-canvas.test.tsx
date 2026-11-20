// TODO(token): allow #ff0000, #0f0 — fixture and contract values have no semantic token equivalent.
import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ShaderCanvas, cssColorToVec3 } from './shader-canvas';

const FRAG = 'void main() { gl_FragColor = vec4(u_c0, 1.0); }';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('cssColorToVec3', () => {
  it('parses six and three digit hex', () => {
    expect(cssColorToVec3('#ff0000')).toEqual([1, 0, 0]);
    expect(cssColorToVec3('#0f0')).toEqual([0, 1, 0]);
  });

  it('parses rgb() and modern color(srgb)', () => {
    const [r, g, b] = cssColorToVec3('rgb(0, 128, 255)');
    expect(r).toBe(0);
    expect(g).toBeCloseTo(0.502, 2);
    expect(b).toBe(1);
    expect(cssColorToVec3('color(srgb 0.25 0.5 1)')).toEqual([0.25, 0.5, 1]);
  });

  it('falls back to black for unresolvable input', () => {
    expect(cssColorToVec3('not-a-color')).toEqual([0, 0, 0]);
  });
});

describe('ShaderCanvas', () => {
  // jsdom has no WebGL: the runtime must degrade to the fallback, never crash.
  it('renders the fallback when WebGL is unavailable', () => {
    render(<ShaderCanvas fragment={FRAG} fallback={<div data-testid="static-fallback" />} />);
    expect(screen.getByTestId('static-fallback')).toBeDefined();
    expect(document.querySelector('canvas')).toBeNull();
  });

  it('is decorative by default and labelable on request', () => {
    const { container, rerender } = render(<ShaderCanvas fragment={FRAG} />);
    const host = container.firstChild as HTMLElement;
    expect(host.getAttribute('aria-hidden')).toBe('true');
    rerender(<ShaderCanvas fragment={FRAG} label="Aurora over the ridge" />);
    expect(screen.getByRole('img', { name: 'Aurora over the ridge' })).toBeDefined();
  });

  it('fully tears down when slow frames trigger the fallback', () => {
    const disconnects = [vi.fn(), vi.fn(), vi.fn()];
    let ioCallback: IntersectionObserverCallback | undefined;
    const observer = (disconnect: () => void, capture?: (callback: unknown) => void) =>
      class {
        constructor(callback: unknown) {
          capture?.(callback);
        }
        observe() {}
        disconnect() {
          disconnect();
        }
      };
    vi.stubGlobal('ResizeObserver', observer(disconnects[0]!));
    vi.stubGlobal('MutationObserver', observer(disconnects[1]!));
    vi.stubGlobal(
      'IntersectionObserver',
      observer(disconnects[2]!, (callback) => {
        ioCallback = callback as IntersectionObserverCallback;
      }),
    );

    let reduceCallback: EventListener | undefined;
    const removeReduce = vi.fn();
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: (_type: string, callback: EventListener) => (reduceCallback = callback),
      removeEventListener: removeReduce,
    }));

    let nextFrame: FrameRequestCallback | undefined;
    let frameId = 0;
    const request = vi.fn((callback: FrameRequestCallback) => {
      nextFrame = callback;
      return ++frameId;
    });
    vi.stubGlobal('requestAnimationFrame', request);
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    let now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);

    const loseContext = vi.fn();
    const gl = {
      ...Object.fromEntries(
        'VERTEX_SHADER FRAGMENT_SHADER COMPILE_STATUS LINK_STATUS ARRAY_BUFFER STATIC_DRAW FLOAT TRIANGLES'
          .split(' ')
          .map((name, index) => [name, index + 1]),
      ),
      createShader: vi.fn(() => ({})),
      createProgram: vi.fn(() => ({})),
      createBuffer: vi.fn(() => ({})),
      getShaderParameter: vi.fn(() => true),
      getProgramParameter: vi.fn(() => true),
      getAttribLocation: vi.fn(() => 0),
      getUniformLocation: vi.fn(() => ({})),
      getExtension: vi.fn(() => ({ loseContext })),
      ...Object.fromEntries(
        'deleteShader deleteProgram deleteBuffer shaderSource compileShader attachShader linkProgram useProgram bindBuffer bufferData enableVertexAttribArray vertexAttribPointer viewport uniform1f uniform2f uniform3f drawArrays'
          .split(' ')
          .map((name) => [name, vi.fn()]),
      ),
    } as unknown as WebGLRenderingContext;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => gl);
    const removeDocument = vi.spyOn(document, 'removeEventListener');
    const removeCanvas = vi.spyOn(HTMLCanvasElement.prototype, 'removeEventListener');

    render(<ShaderCanvas fragment={FRAG} fallback={<div data-testid="slow-fallback" />} />);
    for (let i = 0; i < 36; i++) {
      const callback = nextFrame;
      nextFrame = undefined;
      now += 100;
      act(() => callback?.(now));
    }

    expect(screen.getByTestId('slow-fallback')).toBeDefined();
    disconnects.forEach((disconnect) => expect(disconnect).toHaveBeenCalledOnce());
    expect(removeReduce).toHaveBeenCalledOnce();
    expect(removeDocument).toHaveBeenCalledWith('visibilitychange', expect.any(Function));
    expect(removeCanvas).toHaveBeenCalledTimes(2);
    expect(gl.deleteShader).toHaveBeenCalledTimes(2);
    expect(gl.deleteProgram).toHaveBeenCalledOnce();
    expect(gl.deleteBuffer).toHaveBeenCalledOnce();
    expect(loseContext).toHaveBeenCalledOnce();

    const scheduled = request.mock.calls.length;
    act(() => {
      ioCallback?.(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
      reduceCallback?.(new Event('change'));
    });
    expect(request).toHaveBeenCalledTimes(scheduled);
  });
});
