import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

/** The slice of DeviceMotionEvent the detector reads (duck-typed for tests). */
export interface ShakeMotionEvent {
  accelerationIncludingGravity?: {
    x: number | null;
    y: number | null;
    z: number | null;
  } | null;
}

export interface UseShakeOptions {
  /** Fired once per detected shake. */
  onShake: () => void;
  /** Per-axis delta (m/s²) between consecutive readings that counts as a shake. */
  threshold?: number;
  /** Quiet period after a shake fires. */
  cooldownMs?: number;
  /**
   * Where devicemotion events arrive. Injectable so tests (and the
   * "Simulate shake" story) can dispatch synthetic events on a plain
   * EventTarget. Defaults to window.
   */
  target?: EventTarget;
  enabled?: boolean;
}

export interface UseShakeResult {
  /** Whether this environment can emit devicemotion at all. */
  supported: boolean;
  /**
   * iOS 13+ requires DeviceMotionEvent.requestPermission(), and it MUST be
   * called from a user gesture (a tap handler). Elsewhere resolves
   * 'granted' when the API needs no permission.
   */
  requestPermission: () => Promise<'granted' | 'denied' | 'unsupported'>;
}

/*
 * useShake — shake-to-celebrate on DeviceMotionEvent. Delta-based detection
 * (shake.js lineage): compare consecutive accelerationIncludingGravity
 * readings per axis; any axis jumping more than `threshold` fires, then a
 * cooldown swallows the aftershocks. No polling, no motion math in render.
 */
export function useShake({
  onShake,
  threshold = 14,
  cooldownMs = 1200,
  target,
  enabled = true,
}: UseShakeOptions): UseShakeResult {
  const shakeRef = useRef(onShake);
  useLayoutEffect(() => {
    shakeRef.current = onShake;
  }, [onShake]);
  const lastReadingRef = useRef<{ x: number; y: number; z: number } | null>(null);
  // -Infinity, not 0: the first shake must never sit inside a phantom cooldown
  const lastFiredRef = useRef(-Infinity);

  const supported = typeof window !== 'undefined' && 'DeviceMotionEvent' in window;

  useEffect(() => {
    if (!enabled) return;
    const eventTarget = target ?? (typeof window !== 'undefined' ? window : undefined);
    if (!eventTarget) return;

    const onMotion = (event: Event) => {
      const acceleration = (event as unknown as ShakeMotionEvent).accelerationIncludingGravity;
      if (!acceleration) return;
      const reading = {
        x: acceleration.x ?? 0,
        y: acceleration.y ?? 0,
        z: acceleration.z ?? 0,
      };
      const previous = lastReadingRef.current;
      lastReadingRef.current = reading;
      if (!previous) return;
      const jump = Math.max(
        Math.abs(reading.x - previous.x),
        Math.abs(reading.y - previous.y),
        Math.abs(reading.z - previous.z),
      );
      const now = Date.now();
      if (jump > threshold && now - lastFiredRef.current > cooldownMs) {
        lastFiredRef.current = now;
        shakeRef.current();
      }
    };

    eventTarget.addEventListener('devicemotion', onMotion);
    return () => {
      eventTarget.removeEventListener('devicemotion', onMotion);
      lastReadingRef.current = null;
    };
  }, [cooldownMs, enabled, target, threshold]);

  const requestPermission = useCallback(async (): Promise<'granted' | 'denied' | 'unsupported'> => {
    if (!supported) return 'unsupported';
    const motionEvent = DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof motionEvent.requestPermission !== 'function') return 'granted';
    try {
      return await motionEvent.requestPermission();
    } catch {
      // iOS throws when called outside a user gesture
      return 'denied';
    }
  }, [supported]);

  return { supported, requestPermission };
}
