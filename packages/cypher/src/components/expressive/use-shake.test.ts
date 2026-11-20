import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useShake } from './use-shake';

const motionEvent = (x: number, y = 0, z = 9.8) => {
  const event = new Event('devicemotion');
  Object.assign(event, { accelerationIncludingGravity: { x, y, z } });
  return event;
};

describe('useShake', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(0);
  });
  afterEach(() => vi.useRealTimers());

  it('fires when a per-axis delta beats the threshold', () => {
    const onShake = vi.fn();
    const target = new EventTarget();
    renderHook(() => useShake({ onShake, target, threshold: 14 }));
    target.dispatchEvent(motionEvent(0)); // baseline
    target.dispatchEvent(motionEvent(30)); // Δx = 30 > 14
    expect(onShake).toHaveBeenCalledOnce();
  });

  it('ignores gentle motion below the threshold', () => {
    const onShake = vi.fn();
    const target = new EventTarget();
    renderHook(() => useShake({ onShake, target, threshold: 14 }));
    target.dispatchEvent(motionEvent(0));
    target.dispatchEvent(motionEvent(8));
    target.dispatchEvent(motionEvent(0));
    expect(onShake).not.toHaveBeenCalled();
  });

  it('swallows aftershocks during the cooldown, then re-arms', () => {
    const onShake = vi.fn();
    const target = new EventTarget();
    renderHook(() => useShake({ onShake, target, threshold: 14, cooldownMs: 1000 }));
    target.dispatchEvent(motionEvent(0));
    target.dispatchEvent(motionEvent(30));
    target.dispatchEvent(motionEvent(-30)); // inside cooldown
    expect(onShake).toHaveBeenCalledOnce();
    vi.setSystemTime(1500);
    target.dispatchEvent(motionEvent(30));
    expect(onShake).toHaveBeenCalledTimes(2);
  });

  it('detaches on unmount and when disabled', () => {
    const onShake = vi.fn();
    const target = new EventTarget();
    const { unmount } = renderHook(() => useShake({ onShake, target }));
    unmount();
    target.dispatchEvent(motionEvent(0));
    target.dispatchEvent(motionEvent(40));
    expect(onShake).not.toHaveBeenCalled();

    renderHook(() => useShake({ onShake, target, enabled: false }));
    target.dispatchEvent(motionEvent(0));
    target.dispatchEvent(motionEvent(40));
    expect(onShake).not.toHaveBeenCalled();
  });

  it('reports unsupported environments through requestPermission', async () => {
    // jsdom ships DeviceMotionEvent; remove it to simulate an older engine
    const original = (window as { DeviceMotionEvent?: unknown }).DeviceMotionEvent;
    delete (window as { DeviceMotionEvent?: unknown }).DeviceMotionEvent;
    try {
      const target = new EventTarget();
      const { result } = renderHook(() => useShake({ onShake: vi.fn(), target }));
      expect(result.current.supported).toBe(false);
      await expect(result.current.requestPermission()).resolves.toBe('unsupported');
    } finally {
      (window as { DeviceMotionEvent?: unknown }).DeviceMotionEvent = original;
    }
  });

  it('resolves granted where the API needs no permission (non-iOS)', async () => {
    vi.stubGlobal('DeviceMotionEvent', function DeviceMotionEvent() {});
    const target = new EventTarget();
    const { result } = renderHook(() => useShake({ onShake: vi.fn(), target }));
    expect(result.current.supported).toBe(true);
    await expect(result.current.requestPermission()).resolves.toBe('granted');
    vi.unstubAllGlobals();
  });
});
