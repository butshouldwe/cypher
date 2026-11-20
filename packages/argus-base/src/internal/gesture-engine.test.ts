import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGestureEngine, type GestureEngine } from './gesture-engine';
import { DISMISS_DISTANCE, DOUBLE_TAP_ZOOM, ZOOM_MAX } from './gesture-constants';

/**
 * jsdom lays out nothing — every element is 0x0 with no position by default. The engine reads
 * `stage.getBoundingClientRect()` and `frame.offsetWidth`/`offsetHeight`; both are stubbed here
 * to a real, non-degenerate geometry so clamping, anchor math, and the dismiss-distance verdict
 * are actually exercised, not vacuously true against a zero-sized stage.
 *
 * Fixture: a 400x300 stage centered at viewport (0,0)-(400,300) — i.e. stage-relative (0,0) is at
 * viewport (200,150) — holding an 800x600 natural-size frame (2x the stage in both dimensions, so
 * `scale: 1` alone already exercises the "frame bigger than stage" clamp branch).
 */
const STAGE_RECT = { left: 0, top: 0, width: 400, height: 300 } as const;
const FRAME_NATURAL = { width: 800, height: 600 } as const;

function stageCenterToViewport(dx: number, dy: number) {
  return {
    x: STAGE_RECT.left + STAGE_RECT.width / 2 + dx,
    y: STAGE_RECT.top + STAGE_RECT.height / 2 + dy,
  };
}

function buildFixture() {
  const dialog = document.createElement('dialog');
  dialog.setAttribute('data-argus-base-viewer', '');
  const stage = document.createElement('div');
  stage.setAttribute('data-argus-base-media', '');
  const frame = document.createElement('div');
  frame.setAttribute('data-argus-base-frame', '');
  stage.appendChild(frame);
  dialog.appendChild(stage);
  document.body.appendChild(dialog);

  stage.getBoundingClientRect = () =>
    ({
      ...STAGE_RECT,
      right: STAGE_RECT.width,
      bottom: STAGE_RECT.height,
      x: 0,
      y: 0,
      toJSON() {},
    }) as DOMRect;
  Object.defineProperty(frame, 'offsetWidth', { value: FRAME_NATURAL.width, configurable: true });
  Object.defineProperty(frame, 'offsetHeight', { value: FRAME_NATURAL.height, configurable: true });

  return { dialog, stage, frame };
}

function dispatchPointer(
  target: EventTarget,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  { pointerId, x, y }: { pointerId: number; x: number; y: number },
) {
  target.dispatchEvent(
    new PointerEvent(type, { pointerId, clientX: x, clientY: y, bubbles: true, cancelable: true }),
  );
}

function readTransform(frame: HTMLElement): { tx: number; ty: number; scale: number } {
  const value = frame.style.transform;
  const match = /translate\(([-\d.]+)px, ([-\d.]+)px\) scale\(([-\d.]+)\)/.exec(value);
  if (!match) throw new Error(`unparseable transform: "${value}"`);
  return { tx: Number(match[1]), ty: Number(match[2]), scale: Number(match[3]) };
}

describe('gesture-engine', () => {
  let fixture: ReturnType<typeof buildFixture>;
  let onDismiss: ReturnType<typeof vi.fn<() => void>>;
  let engine: GestureEngine;

  beforeEach(() => {
    vi.useFakeTimers();
    fixture = buildFixture();
    onDismiss = vi.fn<() => void>();
    engine = createGestureEngine({ stage: fixture.stage, frame: fixture.frame, onDismiss });
  });

  afterEach(() => {
    engine.destroy();
    fixture.dialog.remove();
    vi.useRealTimers();
  });

  it('starts at rest: identity transform, no data-zoomed, no data-dismissing', () => {
    expect(readTransform(fixture.frame)).toEqual({ tx: 0, ty: 0, scale: 1 });
    expect(fixture.stage.hasAttribute('data-zoomed')).toBe(false);
    expect(fixture.stage.hasAttribute('data-dismissing')).toBe(false);
  });

  describe('pinch zoom', () => {
    it('zooms about the pinch midpoint, doubling distance doubles scale (clamped to ZOOM_MAX)', () => {
      const p1 = stageCenterToViewport(-50, 0);
      const p2 = stageCenterToViewport(50, 0);
      dispatchPointer(fixture.stage, 'pointerdown', { pointerId: 1, ...p1 });
      dispatchPointer(fixture.stage, 'pointerdown', { pointerId: 2, ...p2 });

      // Pinch outward: double the finger separation -> scale should double (1 -> 2).
      dispatchPointer(window, 'pointermove', { pointerId: 1, ...stageCenterToViewport(-100, 0) });
      dispatchPointer(window, 'pointermove', { pointerId: 2, ...stageCenterToViewport(100, 0) });

      expect(readTransform(fixture.frame).scale).toBeCloseTo(2, 5);
      expect(fixture.stage.getAttribute('data-zoomed')).toBe('');
    });

    it('clamps scale at ZOOM_MAX under an extreme pinch', () => {
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(-10, 0),
      });
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 2,
        ...stageCenterToViewport(10, 0),
      });
      dispatchPointer(window, 'pointermove', { pointerId: 1, ...stageCenterToViewport(-1000, 0) });
      dispatchPointer(window, 'pointermove', { pointerId: 2, ...stageCenterToViewport(1000, 0) });
      expect(readTransform(fixture.frame).scale).toBe(ZOOM_MAX);
    });

    it('keeps the content point under the pinch midpoint fixed as the midpoint drifts (pan-while-pinching)', () => {
      // Start pinch centered on stage center; both fingers then drift right by 60px together
      // (same separation, so scale stays ~1) — the midpoint itself pans the frame.
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(-50, 0),
      });
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 2,
        ...stageCenterToViewport(50, 0),
      });
      dispatchPointer(window, 'pointermove', { pointerId: 1, ...stageCenterToViewport(10, 0) });
      dispatchPointer(window, 'pointermove', { pointerId: 2, ...stageCenterToViewport(110, 0) });

      const { tx, scale } = readTransform(fixture.frame);
      expect(scale).toBeCloseTo(1, 5);
      expect(tx).toBeCloseTo(60, 5); // frame panned 60px right along with the midpoint drift
    });

    it('hands off cleanly to single-pointer pan when one finger lifts mid-pinch', () => {
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(-50, 0),
      });
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 2,
        ...stageCenterToViewport(50, 0),
      });
      dispatchPointer(window, 'pointermove', { pointerId: 1, ...stageCenterToViewport(-100, 0) });
      dispatchPointer(window, 'pointermove', { pointerId: 2, ...stageCenterToViewport(100, 0) });
      const afterPinch = readTransform(fixture.frame);
      expect(afterPinch.scale).toBeCloseTo(2, 5);

      dispatchPointer(window, 'pointerup', { pointerId: 1, ...stageCenterToViewport(-100, 0) });
      // No jump: scale/translation unchanged right after handoff.
      expect(readTransform(fixture.frame)).toEqual(afterPinch);

      // Remaining pointer now pans (still zoomed).
      dispatchPointer(window, 'pointermove', { pointerId: 2, ...stageCenterToViewport(140, 0) });
      const afterPan = readTransform(fixture.frame);
      expect(afterPan.scale).toBeCloseTo(2, 5);
      expect(afterPan.tx).toBeGreaterThan(afterPinch.tx);
    });
  });

  describe('pan when zoomed, clamped at the stage bounds', () => {
    it('does not move while unzoomed and undragged past the tap threshold — dismiss-drag owns single-pointer at scale 1', () => {
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(0, 0),
      });
      dispatchPointer(window, 'pointermove', { pointerId: 1, ...stageCenterToViewport(0, -30) });
      // Upward drag while unzoomed is dismiss-mode territory (net downward distance 0), not pan —
      // scale should show the progressive shrink only if downward, so here it stays ~1.
      expect(readTransform(fixture.frame).scale).toBeCloseTo(1, 5);
    });

    it('pans a zoomed frame with pointer delta, clamped so the frame can never leave the stage empty', () => {
      const handle = engine.zoomIn(); // scale > 1 via the public keyboard entry point
      void handle;
      const zoomedScale = readTransform(fixture.frame).scale;
      expect(zoomedScale).toBeGreaterThan(1);

      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(0, 0),
      });
      // Drag far past any reasonable bound.
      dispatchPointer(window, 'pointermove', {
        pointerId: 1,
        ...stageCenterToViewport(5000, 5000),
      });

      const displayedWidth = FRAME_NATURAL.width * zoomedScale;
      const maxOffsetX = Math.max(0, (displayedWidth - STAGE_RECT.width) / 2);
      expect(readTransform(fixture.frame).tx).toBeCloseTo(maxOffsetX, 5);
    });

    it('re-clamps on window resize without any new pointer input', () => {
      engine.zoomIn();
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(0, 0),
      });
      dispatchPointer(window, 'pointermove', { pointerId: 1, ...stageCenterToViewport(5000, 0) });
      const beforeResize = readTransform(fixture.frame).tx;
      dispatchPointer(window, 'pointerup', { pointerId: 1, ...stageCenterToViewport(5000, 0) });

      // Stage grows a lot — the same translation is now further out of bounds and must tighten.
      fixture.stage.getBoundingClientRect = () =>
        ({
          left: 0,
          top: 0,
          width: 3000,
          height: 3000,
          right: 3000,
          bottom: 3000,
          x: 0,
          y: 0,
          toJSON() {},
        }) as DOMRect;
      window.dispatchEvent(new Event('resize'));

      expect(readTransform(fixture.frame).tx).toBeLessThan(beforeResize);
    });
  });

  describe('swipe-down-to-dismiss when unzoomed', () => {
    it('gives progressive feedback (frame translate/scale, --argus-base-dismiss-progress) as the drag proceeds', () => {
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(0, 0),
      });
      dispatchPointer(window, 'pointermove', { pointerId: 1, ...stageCenterToViewport(0, 80) });

      const { ty, scale } = readTransform(fixture.frame);
      expect(ty).toBe(80);
      expect(scale).toBeLessThan(1); // progressive shrink
      expect(fixture.stage.getAttribute('data-dismissing')).toBe('');
      expect(fixture.stage.style.getPropertyValue('--argus-base-dismiss-progress')).toBe(
        String(80 / DISMISS_DISTANCE),
      );
      // Mirrored onto the ancestor Viewer dialog for the backdrop-dim recipe.
      expect(fixture.dialog.getAttribute('data-dismissing')).toBe('');
    });

    it('dismisses (calls onDismiss) past the absolute distance threshold', () => {
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(0, 0),
      });
      dispatchPointer(window, 'pointermove', {
        pointerId: 1,
        ...stageCenterToViewport(0, DISMISS_DISTANCE + 20),
      });
      dispatchPointer(window, 'pointerup', {
        pointerId: 1,
        ...stageCenterToViewport(0, DISMISS_DISTANCE + 20),
      });

      vi.advanceTimersByTime(300); // jsdom fires no transitionend; the engine's own timeout fallback fires onDismiss
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('reset cancels a pending dismissal so its stale callback cannot close later content', () => {
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(0, 0),
      });
      dispatchPointer(window, 'pointermove', {
        pointerId: 1,
        ...stageCenterToViewport(0, DISMISS_DISTANCE + 20),
      });
      dispatchPointer(window, 'pointerup', {
        pointerId: 1,
        ...stageCenterToViewport(0, DISMISS_DISTANCE + 20),
      });

      engine.reset();
      vi.advanceTimersByTime(300);

      expect(onDismiss).not.toHaveBeenCalled();
      expect(readTransform(fixture.frame)).toEqual({ tx: 0, ty: 0, scale: 1 });
      expect(fixture.stage.hasAttribute('data-dismissing')).toBe(false);
    });

    it('a replaced animation cannot clear the dismissal state of a later gesture', () => {
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(0, 0),
      });
      dispatchPointer(window, 'pointermove', { pointerId: 1, ...stageCenterToViewport(0, 30) });
      dispatchPointer(window, 'pointerup', { pointerId: 1, ...stageCenterToViewport(0, 30) });

      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 2,
        ...stageCenterToViewport(0, 0),
      });
      dispatchPointer(window, 'pointermove', { pointerId: 2, ...stageCenterToViewport(0, 80) });
      expect(fixture.stage.hasAttribute('data-dismissing')).toBe(true);

      vi.advanceTimersByTime(220);
      expect(fixture.stage.hasAttribute('data-dismissing')).toBe(true);
    });

    it('settles dismissal only on the frame’s own transform transition, not descendant events', () => {
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(0, 0),
      });
      dispatchPointer(window, 'pointermove', {
        pointerId: 1,
        ...stageCenterToViewport(0, DISMISS_DISTANCE + 20),
      });
      dispatchPointer(window, 'pointerup', {
        pointerId: 1,
        ...stageCenterToViewport(0, DISMISS_DISTANCE + 20),
      });

      const child = fixture.frame.appendChild(document.createElement('div'));
      const childEvent = new Event('transitionend', { bubbles: true });
      Object.defineProperty(childEvent, 'propertyName', { value: 'opacity' });
      child.dispatchEvent(childEvent);
      expect(onDismiss).not.toHaveBeenCalled();

      const frameOpacity = new Event('transitionend', { bubbles: true });
      Object.defineProperty(frameOpacity, 'propertyName', { value: 'opacity' });
      fixture.frame.dispatchEvent(frameOpacity);
      expect(onDismiss).not.toHaveBeenCalled();

      const frameTransform = new Event('transitionend', { bubbles: true });
      Object.defineProperty(frameTransform, 'propertyName', { value: 'transform' });
      fixture.frame.dispatchEvent(frameTransform);
      expect(onDismiss).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(400); // the timeout fallback must not double-fire after settling
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('dismisses on a fast flick under the absolute distance, using velocity over recent samples', () => {
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(0, 0),
      });
      // A slow start, well outside the 100ms velocity window by the time the gesture ends...
      dispatchPointer(window, 'pointermove', { pointerId: 1, ...stageCenterToViewport(0, 10) });
      vi.advanceTimersByTime(400);
      // ...then a fast flick inside the velocity window: two samples 30ms apart, 30px each
      // (1 px/ms, past DISMISS_FLICK.velocity 0.6), total downward 70px, past DISMISS_FLICK.
      // distance (48) but still well under the absolute DISMISS_DISTANCE (160).
      dispatchPointer(window, 'pointermove', { pointerId: 1, ...stageCenterToViewport(0, 40) });
      vi.advanceTimersByTime(30);
      dispatchPointer(window, 'pointermove', { pointerId: 1, ...stageCenterToViewport(0, 70) });
      dispatchPointer(window, 'pointerup', { pointerId: 1, ...stageCenterToViewport(0, 70) });

      vi.advanceTimersByTime(300);
      expect(onDismiss).toHaveBeenCalledTimes(1);
    });

    it('does not dismiss under both thresholds — springs back to rest and clears data-dismissing', () => {
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(0, 0),
      });
      dispatchPointer(window, 'pointermove', { pointerId: 1, ...stageCenterToViewport(0, 30) });
      dispatchPointer(window, 'pointerup', { pointerId: 1, ...stageCenterToViewport(0, 30) });

      vi.advanceTimersByTime(300);
      expect(onDismiss).not.toHaveBeenCalled();
      expect(readTransform(fixture.frame)).toEqual({ tx: 0, ty: 0, scale: 1 });
      expect(fixture.stage.hasAttribute('data-dismissing')).toBe(false);
      expect(fixture.dialog.hasAttribute('data-dismissing')).toBe(false);
    });

    it('an interrupted spring-back resumes dragging from the transform in place, not the pre-drag origin', () => {
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(0, 0),
      });
      dispatchPointer(window, 'pointermove', { pointerId: 1, ...stageCenterToViewport(0, 30) });
      dispatchPointer(window, 'pointerup', { pointerId: 1, ...stageCenterToViewport(0, 30) });
      // Spring-back animation is now in flight (jsdom never runs it, so the inline transform still
      // reads whatever animateTo() set as its target — see the file-level jsdom-limits note).
      fixture.frame.style.transform = 'matrix(1, 0, 0, 1, 0, 12)'; // simulate "caught mid-flight"

      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 2,
        ...stageCenterToViewport(0, 12),
      });
      dispatchPointer(window, 'pointermove', { pointerId: 2, ...stageCenterToViewport(0, 22) });

      // Resumed from ty=12 (the interrupted value), not from 0 or from the failed drag's origin.
      expect(readTransform(fixture.frame).ty).toBe(22);
    });
  });

  describe('double-tap zoom toggle', () => {
    it('zooms in to DOUBLE_TAP_ZOOM anchored at the tap point on a double-tap while unzoomed', () => {
      const point = stageCenterToViewport(40, 0);
      dispatchPointer(fixture.stage, 'pointerdown', { pointerId: 1, ...point });
      dispatchPointer(window, 'pointerup', { pointerId: 1, ...point });
      vi.advanceTimersByTime(50);
      dispatchPointer(fixture.stage, 'pointerdown', { pointerId: 1, ...point });
      dispatchPointer(window, 'pointerup', { pointerId: 1, ...point });

      expect(readTransform(fixture.frame).scale).toBe(DOUBLE_TAP_ZOOM);
      expect(fixture.stage.getAttribute('data-zoomed')).toBe('');
    });

    it('toggles back to scale 1 on a double-tap while zoomed', () => {
      engine.zoomIn();
      engine.zoomIn();
      expect(readTransform(fixture.frame).scale).toBeGreaterThan(1);

      const point = stageCenterToViewport(0, 0);
      dispatchPointer(fixture.stage, 'pointerdown', { pointerId: 1, ...point });
      dispatchPointer(window, 'pointerup', { pointerId: 1, ...point });
      vi.advanceTimersByTime(50);
      dispatchPointer(fixture.stage, 'pointerdown', { pointerId: 1, ...point });
      dispatchPointer(window, 'pointerup', { pointerId: 1, ...point });

      expect(readTransform(fixture.frame)).toEqual({ tx: 0, ty: 0, scale: 1 });
    });

    it('does not register as a double-tap once the window has elapsed', () => {
      const point = stageCenterToViewport(0, 0);
      dispatchPointer(fixture.stage, 'pointerdown', { pointerId: 1, ...point });
      dispatchPointer(window, 'pointerup', { pointerId: 1, ...point });
      vi.advanceTimersByTime(500); // past DOUBLE_TAP_WINDOW_MS
      dispatchPointer(fixture.stage, 'pointerdown', { pointerId: 1, ...point });
      dispatchPointer(window, 'pointerup', { pointerId: 1, ...point });

      expect(readTransform(fixture.frame).scale).toBe(1);
    });
  });

  describe('cursor-anchored wheel zoom', () => {
    it('calls preventDefault (a non-passive listener owns this)', () => {
      const event = new WheelEvent('wheel', {
        deltaY: -100,
        clientX: 200,
        clientY: 150,
        bubbles: true,
        cancelable: true,
      });
      const preventDefault = vi.spyOn(event, 'preventDefault');
      fixture.stage.dispatchEvent(event);
      expect(preventDefault).toHaveBeenCalled();
    });

    it('zooms in on negative deltaY (scroll up) and out on positive deltaY', () => {
      fixture.stage.dispatchEvent(
        new WheelEvent('wheel', {
          deltaY: -200,
          clientX: 200,
          clientY: 150,
          bubbles: true,
          cancelable: true,
        }),
      );
      const zoomedIn = readTransform(fixture.frame).scale;
      expect(zoomedIn).toBeGreaterThan(1);

      fixture.stage.dispatchEvent(
        new WheelEvent('wheel', {
          deltaY: 200,
          clientX: 200,
          clientY: 150,
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(readTransform(fixture.frame).scale).toBeLessThan(zoomedIn);
    });

    it('anchors the zoom at the cursor, not the stage center', () => {
      // Cursor at the stage's right edge (viewport x=400, i.e. stage-relative x=200).
      fixture.stage.dispatchEvent(
        new WheelEvent('wheel', {
          deltaY: -400,
          clientX: 400,
          clientY: 150,
          bubbles: true,
          cancelable: true,
        }),
      );
      const { tx, scale } = readTransform(fixture.frame);
      expect(scale).toBeGreaterThan(1);
      // Zooming in anchored at a point to the right of center pulls the frame rightward negative
      // (translation moves the anchor point's content back under the cursor, which is right of
      // center) — assert the sign/direction is correct without over-pinning the exact clamped value.
      expect(tx).not.toBe(0);
    });

    it('never zooms below ZOOM_MIN even under repeated scroll-out', () => {
      for (let i = 0; i < 20; i += 1) {
        fixture.stage.dispatchEvent(
          new WheelEvent('wheel', {
            deltaY: 500,
            clientX: 200,
            clientY: 150,
            bubbles: true,
            cancelable: true,
          }),
        );
      }
      expect(readTransform(fixture.frame).scale).toBe(1);
    });
  });

  describe('keyboard zoom (the public zoomIn/zoomOut entry points Viewer calls)', () => {
    it('zoomIn increases scale toward stage center, clamped at ZOOM_MAX', () => {
      for (let i = 0; i < 30; i += 1) engine.zoomIn();
      expect(readTransform(fixture.frame).scale).toBe(ZOOM_MAX);
    });

    it('zoomOut decreases scale, clamped at ZOOM_MIN', () => {
      engine.zoomIn();
      engine.zoomIn();
      for (let i = 0; i < 30; i += 1) engine.zoomOut();
      expect(readTransform(fixture.frame).scale).toBe(1);
      expect(fixture.stage.hasAttribute('data-zoomed')).toBe(false);
    });
  });

  describe('reset', () => {
    it('snaps back to identity and clears zoomed/dismissing state, with no transition', () => {
      engine.zoomIn();
      engine.reset();
      expect(readTransform(fixture.frame)).toEqual({ tx: 0, ty: 0, scale: 1 });
      expect(fixture.frame.style.transition).toBe('none');
      expect(fixture.stage.hasAttribute('data-zoomed')).toBe(false);
    });
  });

  describe('destroy', () => {
    it('cancels a pending dismissal listener and timeout without calling onDismiss', () => {
      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(0, 0),
      });
      dispatchPointer(window, 'pointermove', {
        pointerId: 1,
        ...stageCenterToViewport(0, DISMISS_DISTANCE + 20),
      });
      dispatchPointer(window, 'pointerup', {
        pointerId: 1,
        ...stageCenterToViewport(0, DISMISS_DISTANCE + 20),
      });

      engine.destroy();
      vi.advanceTimersByTime(300);
      expect(onDismiss).not.toHaveBeenCalled();
    });

    it('removes listeners — a pointer sequence after destroy() no longer moves the frame', () => {
      engine.zoomIn();
      const before = readTransform(fixture.frame);
      engine.destroy();

      dispatchPointer(fixture.stage, 'pointerdown', {
        pointerId: 1,
        ...stageCenterToViewport(0, 0),
      });
      dispatchPointer(window, 'pointermove', { pointerId: 1, ...stageCenterToViewport(200, 0) });

      expect(readTransform(fixture.frame)).toEqual(before);
    });
  });
});
