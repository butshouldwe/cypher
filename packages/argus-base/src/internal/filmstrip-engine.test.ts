import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFilmstripEngine, type FilmstripEngine } from './filmstrip-engine';

/**
 * jsdom implements `scrollLeft`/`scrollTop` as plain, unclamped stored properties (no real layout
 * or scroll-snap model), and `scrollWidth`/`clientWidth`/`scrollHeight`/`clientHeight` are 0 by
 * default — stubbed here to a real, non-degenerate 300-visible-of-1000-total geometry so the
 * engine's clamping/momentum math is actually exercised. Mirrors gesture-engine.test.ts's
 * `buildFixture` doc comment (same jsdom gap, same fix).
 */
function buildTrack() {
  const track = document.createElement('div');
  document.body.appendChild(track);
  Object.defineProperty(track, 'clientWidth', { value: 300, configurable: true });
  Object.defineProperty(track, 'scrollWidth', { value: 1000, configurable: true });
  Object.defineProperty(track, 'clientHeight', { value: 300, configurable: true });
  Object.defineProperty(track, 'scrollHeight', { value: 1000, configurable: true });
  return track;
}

function dispatchPointer(
  target: EventTarget,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  init: { pointerId: number; x: number; y: number; pointerType?: string },
) {
  target.dispatchEvent(
    new PointerEvent(type, {
      pointerId: init.pointerId,
      clientX: init.x,
      clientY: init.y,
      pointerType: init.pointerType ?? 'mouse',
      bubbles: true,
      cancelable: true,
    }),
  );
}

describe('filmstrip-engine', () => {
  let track: HTMLElement;
  let engine: FilmstripEngine;
  let onScroll: ReturnType<typeof vi.fn<(offset: number) => void>>;
  let onDragRelease: ReturnType<typeof vi.fn<(velocity: number) => void>>;

  beforeEach(() => {
    vi.useFakeTimers();
    track = buildTrack();
    onScroll = vi.fn<(offset: number) => void>();
    onDragRelease = vi.fn<(velocity: number) => void>();
  });

  afterEach(() => {
    engine.destroy();
    track.remove();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  function createEngine(
    axis: 'x' | 'y',
    scrollLeftModeOverride: 'negative' | 'positiveDescending' | 'positiveAscending' = 'negative',
    direction: 'ltr' | 'rtl' = axis === 'x' ? 'rtl' : 'ltr',
  ) {
    track.style.direction = direction;
    engine = createFilmstripEngine({
      track,
      axis,
      onScroll,
      onDragRelease,
      scrollLeftModeOverride,
    });
    return engine;
  }

  describe('getOffset / scrollToOffset — axis y (no RTL ambiguity)', () => {
    it('writes and reads back scrollTop directly', () => {
      createEngine('y');
      engine.scrollToOffset(150, { smooth: false });
      expect(track.scrollTop).toBe(150);
      expect(engine.getOffset()).toBe(150);
    });
  });

  describe('getOffset / scrollToOffset — axis x, RTL mode round-trips through mapScrollLeft', () => {
    it('mode "negative": logical 200 -> physical scrollLeft -200, and reads back 200', () => {
      createEngine('x', 'negative');
      engine.scrollToOffset(200, { smooth: false });
      expect(track.scrollLeft).toBe(-200);
      expect(engine.getOffset()).toBe(200);
    });

    it('mode "positiveAscending": logical 200 -> physical scrollLeft 200 directly', () => {
      createEngine('x', 'positiveAscending');
      engine.scrollToOffset(200, { smooth: false });
      expect(track.scrollLeft).toBe(200);
      expect(engine.getOffset()).toBe(200);
    });

    it('mode "positiveDescending": logical 200 -> physical maxOffset(700) - 200 = 500', () => {
      createEngine('x', 'positiveDescending');
      engine.scrollToOffset(200, { smooth: false });
      expect(track.scrollLeft).toBe(500);
      expect(engine.getOffset()).toBe(200);
    });
  });

  describe('per-track horizontal direction', () => {
    it('keeps LTR reads, writes, and smooth-scroll destinations in the native positive convention', () => {
      const scrollTo = vi.fn<(options: ScrollToOptions) => void>((options) => {
        track.scrollLeft = Number(options.left);
      });
      track.scrollTo = scrollTo as unknown as typeof track.scrollTo;
      createEngine('x', 'negative', 'ltr');

      engine.scrollToOffset(200);
      expect(scrollTo).toHaveBeenCalledWith({ left: 200, behavior: 'smooth' });
      expect(track.scrollLeft).toBe(200);
      expect(engine.getOffset()).toBe(200);
    });
  });

  describe('mouse drag pans the track live', () => {
    it.each([
      ['horizontal LTR', 'x', 'ltr', { x: 100, y: 0 }, { x: 150, y: 0 }, 250, -1],
      ['horizontal RTL', 'x', 'rtl', { x: 100, y: 0 }, { x: 150, y: 0 }, 350, 1],
      ['vertical', 'y', 'ltr', { x: 0, y: 100 }, { x: 0, y: 150 }, 250, -1],
    ] as const)(
      '%s converts pointer displacement and release velocity into logical coordinates',
      (_label, axis, direction, start, end, expectedOffset, expectedVelocitySign) => {
        createEngine(axis, 'negative', direction);
        engine.scrollToOffset(300, { smooth: false });
        vi.spyOn(performance, 'now')
          .mockReturnValueOnce(0)
          .mockReturnValueOnce(20)
          .mockReturnValue(20);
        dispatchPointer(track, 'pointerdown', { pointerId: 1, ...start });
        dispatchPointer(window, 'pointermove', { pointerId: 1, ...end });
        expect.soft(engine.getOffset()).toBe(expectedOffset);
        dispatchPointer(window, 'pointerup', { pointerId: 1, ...end });
        expect(Math.sign(onDragRelease.mock.lastCall?.[0] ?? 0)).toBe(expectedVelocitySign);
      },
    );

    it('touch pointers are never intercepted — native touch scrolling stays untouched', () => {
      createEngine('x', 'negative');
      engine.scrollToOffset(300, { smooth: false });
      dispatchPointer(track, 'pointerdown', { pointerId: 1, x: 100, y: 0, pointerType: 'touch' });
      dispatchPointer(window, 'pointermove', { pointerId: 1, x: 250, y: 0, pointerType: 'touch' });
      expect(engine.getOffset()).toBe(300); // unchanged — this engine ignored the touch sequence entirely
      dispatchPointer(window, 'pointerup', { pointerId: 1, x: 250, y: 0, pointerType: 'touch' });
    });
  });

  describe('click-after-drag suppression (browser-reality hazard)', () => {
    it('defers pointer capture until movement crosses the drag threshold so a tap keeps its target', () => {
      const setPointerCapture = vi.fn<(pointerId: number) => void>();
      track.setPointerCapture = setPointerCapture;
      createEngine('x', 'negative');
      const button = document.createElement('button');
      track.appendChild(button);

      dispatchPointer(button, 'pointerdown', { pointerId: 1, x: 100, y: 0 });
      expect(setPointerCapture).not.toHaveBeenCalled();
      dispatchPointer(window, 'pointermove', { pointerId: 1, x: 102, y: 0 });
      expect(setPointerCapture).not.toHaveBeenCalled();
      dispatchPointer(window, 'pointerup', { pointerId: 1, x: 102, y: 0 });

      const click = vi.fn<() => void>();
      button.addEventListener('click', click);
      button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      expect(click).toHaveBeenCalledTimes(1);

      dispatchPointer(button, 'pointerdown', { pointerId: 2, x: 100, y: 0 });
      dispatchPointer(window, 'pointermove', { pointerId: 2, x: 110, y: 0 });
      expect(setPointerCapture).toHaveBeenCalledWith(2);
      dispatchPointer(window, 'pointerup', { pointerId: 2, x: 110, y: 0 });
    });

    it('a click that fires immediately after a real drag release is swallowed', () => {
      createEngine('x', 'negative');
      const button = document.createElement('button');
      track.appendChild(button);
      const onButtonClick = vi.fn<() => void>();
      button.addEventListener('click', onButtonClick);

      dispatchPointer(track, 'pointerdown', { pointerId: 1, x: 100, y: 0 });
      dispatchPointer(window, 'pointermove', { pointerId: 1, x: 140, y: 0 }); // past FILMSTRIP_DRAG_THRESHOLD (6px)
      dispatchPointer(window, 'pointerup', { pointerId: 1, x: 140, y: 0 });

      // The browser fires this click on whatever the pointer happened to release over — exactly
      // the sequence real browsers produce after a captured drag.
      const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
      button.dispatchEvent(clickEvent);

      expect(onButtonClick).not.toHaveBeenCalled();
      expect(clickEvent.defaultPrevented).toBe(true);
    });

    it('a plain click with no preceding drag is never touched', () => {
      createEngine('x', 'negative');
      const button = document.createElement('button');
      track.appendChild(button);
      const onButtonClick = vi.fn<() => void>();
      button.addEventListener('click', onButtonClick);

      const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
      button.dispatchEvent(clickEvent);

      expect(onButtonClick).toHaveBeenCalledTimes(1);
      expect(clickEvent.defaultPrevented).toBe(false);
    });

    it('a press-release under the drag threshold is a tap, not a drag — its click survives', () => {
      createEngine('x', 'negative');
      const button = document.createElement('button');
      track.appendChild(button);
      const onButtonClick = vi.fn<() => void>();
      button.addEventListener('click', onButtonClick);

      dispatchPointer(track, 'pointerdown', { pointerId: 1, x: 100, y: 0 });
      dispatchPointer(window, 'pointermove', { pointerId: 1, x: 102, y: 0 }); // 2px, below the 6px threshold
      dispatchPointer(window, 'pointerup', { pointerId: 1, x: 102, y: 0 });

      const clickEvent = new MouseEvent('click', { bubbles: true, cancelable: true });
      button.dispatchEvent(clickEvent);
      expect(onButtonClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('onDragRelease', () => {
    it('fires with a signed release velocity after a real drag, not after a tap', () => {
      createEngine('x', 'negative');
      dispatchPointer(track, 'pointerdown', { pointerId: 1, x: 100, y: 0 });
      vi.setSystemTime(Date.now() + 20);
      dispatchPointer(window, 'pointermove', { pointerId: 1, x: 140, y: 0 });
      dispatchPointer(window, 'pointerup', { pointerId: 1, x: 140, y: 0 });
      expect(onDragRelease).toHaveBeenCalledTimes(1);

      onDragRelease.mockClear();
      dispatchPointer(track, 'pointerdown', { pointerId: 2, x: 100, y: 0 });
      dispatchPointer(window, 'pointerup', { pointerId: 2, x: 100, y: 0 });
      expect(onDragRelease).not.toHaveBeenCalled();
    });
  });

  describe('wheel translation', () => {
    it('translates a vertical wheel delta into horizontal scroll on an x-axis rail', () => {
      createEngine('x', 'negative');
      engine.scrollToOffset(300, { smooth: false });
      const event = new WheelEvent('wheel', {
        deltaY: 40,
        deltaX: 0,
        bubbles: true,
        cancelable: true,
      });
      track.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(engine.getOffset()).toBe(340);
    });

    it('leaves real horizontal wheel/trackpad input alone (deltaX already dominant)', () => {
      createEngine('x', 'negative');
      engine.scrollToOffset(300, { smooth: false });
      const event = new WheelEvent('wheel', {
        deltaY: 5,
        deltaX: 40,
        bubbles: true,
        cancelable: true,
      });
      track.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(engine.getOffset()).toBe(300); // untouched — native scrolling owns this one
    });

    it('never intercepts wheel on a y-axis (vertical) rail — it already scrolls correctly natively', () => {
      createEngine('y', 'negative');
      const event = new WheelEvent('wheel', { deltaY: 40, bubbles: true, cancelable: true });
      track.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe('onScroll', () => {
    it('reports the offset on a native scroll event, rAF-throttled', () => {
      createEngine('y');
      track.scrollTop = 77;
      track.dispatchEvent(new Event('scroll'));
      expect(onScroll).not.toHaveBeenCalled(); // not yet — scheduled for the next frame
      vi.advanceTimersByTime(20);
      expect(onScroll).toHaveBeenCalledWith(77);
    });

    it('coalesces bursty scroll events into one callback per frame', () => {
      createEngine('y');
      for (let i = 0; i < 5; i++) {
        track.scrollTop = i;
        track.dispatchEvent(new Event('scroll'));
      }
      vi.advanceTimersByTime(20);
      expect(onScroll).toHaveBeenCalledTimes(1);
    });
  });

  describe('destroy', () => {
    it('removes listeners — a drag started after destroy() has no further effect', () => {
      createEngine('x', 'negative');
      engine.scrollToOffset(300, { smooth: false });
      engine.destroy();
      dispatchPointer(track, 'pointerdown', { pointerId: 1, x: 100, y: 0 });
      dispatchPointer(window, 'pointermove', { pointerId: 1, x: 200, y: 0 });
      expect(track.scrollLeft).toBe(mapScrollLeftForTest(300));
    });
  });
});

// Local helper only for the destroy() assertion above — mirrors mode 'negative' by hand rather
// than importing the module under test's own implementation detail into the assertion.
function mapScrollLeftForTest(logical: number): number {
  return -logical;
}
