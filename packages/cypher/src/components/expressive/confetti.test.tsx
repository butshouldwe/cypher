// TODO(token): allow #2352c8 — fixture and contract values have no semantic token equivalent.
import { act, render } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Confetti, stepConfetti, type ConfettiHandle, type ConfettiParticle } from './confetti';

const particle = (overrides: Partial<ConfettiParticle> = {}): ConfettiParticle => ({
  x: 0,
  y: 0,
  vx: 100,
  vy: -400,
  angle: 0,
  spin: 2,
  tumble: 0,
  tumbleSpeed: 6,
  wobble: 0,
  wobbleSpeed: 3,
  size: 8,
  color: '#2352c8',
  shape: 'rect',
  life: 3,
  maxLife: 3,
  ...overrides,
});

describe('stepConfetti (physics)', () => {
  const world = { gravity: 1000, drag: 0.5, floor: 1000 };

  it('gravity pulls pieces down over time', () => {
    const [after] = stepConfetti([particle()], 0.1, world);
    // a single live particle stepped once never dies or falls out, so the survivor array has one entry
    expect(after).toBeDefined();
    expect(after!.vy).toBeGreaterThan(-400); // decelerating on the way up
    const [later] = stepConfetti([after!], 1, world);
    expect(later).toBeDefined();
    expect(later!.vy).toBeGreaterThan(0); // now falling
  });

  it('drag decays horizontal velocity exponentially', () => {
    const [after] = stepConfetti([particle()], 0.5, world);
    expect(after).toBeDefined();
    expect(after!.vx).toBeCloseTo(100 * Math.exp(-0.5 * 0.5), 5);
  });

  it('advances rotation, tumble and life', () => {
    const [after] = stepConfetti([particle()], 0.25, world);
    expect(after).toBeDefined();
    expect(after!.angle).toBeCloseTo(0.5);
    expect(after!.tumble).toBeCloseTo(1.5);
    expect(after!.life).toBeCloseTo(2.75);
  });

  it('culls dead pieces and pieces below the floor', () => {
    const dead = particle({ life: 0.05 });
    const fallen = particle({ y: 990, vy: 600 });
    expect(stepConfetti([dead], 0.1, world)).toHaveLength(0);
    expect(stepConfetti([fallen], 0.1, world)).toHaveLength(0);
    expect(stepConfetti([particle()], 0.1, world)).toHaveLength(1);
  });

  it('drift carries a piece sideways even with no launch velocity', () => {
    const [after] = stepConfetti([particle({ vx: 0, drift: 50 })], 1, world);
    expect(after).toBeDefined();
    expect(after!.x).toBeCloseTo(50);
    const [plain] = stepConfetti([particle({ vx: 0 })], 1, world);
    expect(plain).toBeDefined();
    expect(plain!.x).toBe(0);
  });
});

describe('Confetti', () => {
  const fakeCtx = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    fillStyle: '',
    globalAlpha: 1,
    font: '',
    textAlign: '',
    textBaseline: '',
  };
  const originalGetContext = HTMLCanvasElement.prototype.getContext;
  const originalMatchMedia = globalThis.matchMedia;

  beforeEach(() => {
    vi.clearAllMocks();
    HTMLCanvasElement.prototype.getContext = vi.fn(
      () => fakeCtx,
    ) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  });

  afterEach(() => {
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    globalThis.matchMedia = originalMatchMedia;
    vi.useRealTimers();
  });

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

  it('renders a decorative canvas that never intercepts input', () => {
    const { container } = render(<Confetti />);
    const canvas = container.querySelector('canvas') as HTMLCanvasElement;
    expect(canvas.getAttribute('aria-hidden')).toBe('true');
    expect(canvas.className).toContain('pointer-events-none');
  });

  it('burst() starts the physics loop', () => {
    mockReducedMotion(false);
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    const handle = createRef<ConfettiHandle>();
    render(<Confetti ref={handle} />);
    act(() => handle.current?.burst({ count: 10 }));
    expect(raf).toHaveBeenCalled();
    raf.mockRestore();
  });

  it('prefers-reduced-motion + "still": paints one motionless scatter, no loop, then clears', () => {
    mockReducedMotion(true);
    vi.useFakeTimers();
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    const onDone = vi.fn();
    const handle = createRef<ConfettiHandle>();
    render(<Confetti ref={handle} reducedMotion="still" onDone={onDone} />);
    act(() => handle.current?.burst({ count: 40 }));
    expect(raf).not.toHaveBeenCalled(); // nothing moves
    expect(
      fakeCtx.fillRect.mock.calls.length +
        fakeCtx.arc.mock.calls.length +
        fakeCtx.fillText.mock.calls.length,
    ).toBeGreaterThan(0);
    act(() => void vi.advanceTimersByTime(1500));
    expect(onDone).toHaveBeenCalledOnce();
    raf.mockRestore();
  });

  it('prefers-reduced-motion + "none": burst is a no-op', () => {
    mockReducedMotion(true);
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    const handle = createRef<ConfettiHandle>();
    render(<Confetti ref={handle} reducedMotion="none" />);
    act(() => handle.current?.burst());
    expect(raf).not.toHaveBeenCalled();
    expect(fakeCtx.fillRect).not.toHaveBeenCalled();
    expect(fakeCtx.arc).not.toHaveBeenCalled();
    raf.mockRestore();
  });

  it('celebrate() schedules the five-salvo choreography and clear() cancels it', () => {
    mockReducedMotion(false);
    vi.useFakeTimers();
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    const handle = createRef<ConfettiHandle>();
    render(<Confetti ref={handle} />);
    act(() => handle.current?.celebrate({ count: 20 }));
    expect(vi.getTimerCount()).toBe(5);
    act(() => void vi.advanceTimersByTime(800));
    expect(raf).toHaveBeenCalled();
    act(() => handle.current?.celebrate({ count: 20 }));
    act(() => handle.current?.clear());
    expect(vi.getTimerCount()).toBe(0);
    raf.mockRestore();
  });

  it('celebrate() under reduced motion degrades to the single still scatter', () => {
    mockReducedMotion(true);
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    const handle = createRef<ConfettiHandle>();
    render(<Confetti ref={handle} reducedMotion="still" />);
    act(() => handle.current?.celebrate());
    expect(raf).not.toHaveBeenCalled();
    expect(
      fakeCtx.fillRect.mock.calls.length +
        fakeCtx.arc.mock.calls.length +
        fakeCtx.fillText.mock.calls.length,
    ).toBeGreaterThan(0);
    raf.mockRestore();
  });
});
