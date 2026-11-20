import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Root } from './root';
import { Portal } from './portal';
import { Viewer } from './viewer';
import { Media } from './media';
import { Filmstrip } from './filmstrip';
import type { ArgusItem } from '../types';
import type { FilmstripSide } from '../types';

const items = (count: number): ArgusItem[] =>
  Array.from({ length: count }, (_, i) => ({ id: String(i), src: `${i}.jpg`, alt: `Item ${i}` }));

const Gallery = ({
  count = 3,
  side,
  scrollByProp,
}: {
  count?: number;
  side?: FilmstripSide;
  scrollByProp?: number;
}) => (
  <Root items={items(count)} defaultOpen="0">
    <Portal>
      <Viewer>
        <Media />
        <Filmstrip side={side} scrollBy={scrollByProp} />
      </Viewer>
    </Portal>
  </Root>
);

const track = () => document.querySelector('[data-argus-filmstrip-track]') as HTMLElement;
const thumbs = () =>
  Array.from(document.querySelectorAll('[data-argus-thumb]')) as HTMLButtonElement[];
const spacers = () =>
  Array.from(track().children).filter((el) => el.getAttribute('aria-hidden') === 'true');

afterEach(() => {
  document.body.removeAttribute('dir');
  vi.restoreAllMocks();
});

describe('Filmstrip — rendering', () => {
  it('renders every thumb, and no spacers, at or below virtualizeAbove', () => {
    render(<Gallery count={5} />);
    expect(thumbs()).toHaveLength(5);
    expect(spacers()).toHaveLength(0);
  });

  it('windows the DOM above virtualizeAbove, with a trail spacer holding the geometry', () => {
    render(<Gallery count={60} />);
    // jsdom's zero-layout world + the pre-measurement stride estimate still
    // yields a real, small window — never the whole 60-item list.
    expect(thumbs().length).toBeLessThan(60);
    expect(spacers().length).toBeGreaterThan(0);
  });

  it('data-selected and aria-current mark exactly the active thumb', () => {
    render(<Gallery count={3} />);
    // count=3 renders exactly 3 thumbs (asserted below) — the tuple is never undefined.
    const all = thumbs();
    expect(all).toHaveLength(3);
    const [a, b, c] = all as [HTMLButtonElement, HTMLButtonElement, HTMLButtonElement];
    expect(a.dataset['selected']).toBe('');
    expect(a.getAttribute('aria-current')).toBe('true');
    expect(b.dataset['selected']).toBeUndefined();
    expect(b.getAttribute('aria-current')).toBeNull();
    expect(c.dataset['selected']).toBeUndefined();
  });

  it('roving tabindex: only the active thumb is tabbable', () => {
    render(<Gallery count={3} />);
    // count=3 renders exactly 3 thumbs (asserted below) — the tuple is never undefined.
    const all = thumbs();
    expect(all).toHaveLength(3);
    const [a, b, c] = all as [HTMLButtonElement, HTMLButtonElement, HTMLButtonElement];
    expect(a.tabIndex).toBe(0);
    expect(b.tabIndex).toBe(-1);
    expect(c.tabIndex).toBe(-1);
  });

  it('a momentum drag released over a thumb does not select it', () => {
    render(<Gallery count={5} />);
    const rail = track();
    // count=5 renders 5 thumbs — index 1 always exists.
    const all = thumbs();
    expect(all.length).toBeGreaterThan(1);
    const second = all[1] as HTMLButtonElement;
    fireEvent.pointerDown(rail, { pointerType: 'mouse', button: 0, clientX: 300, clientY: 100 });
    fireEvent.pointerMove(rail, { clientX: 220, clientY: 100 });
    fireEvent.pointerUp(rail, { clientX: 220, clientY: 100 });
    fireEvent.click(second); // browsers still fire click after a captured drag
    expect(second.dataset['selected']).toBeUndefined();
    // …and a clean click (no drag movement) still selects.
    fireEvent.click(second);
    expect(second.dataset['selected']).toBe('');
  });

  it('keeps the active thumb mounted and tabbable at any browse distance from the active item', () => {
    render(<Gallery count={60} />);
    // jsdom mounts a window starting at item 0 (the active item). Force the
    // window far past it by scrolling — item 0 unmounts from the natural
    // viewport window, but stays mounted as its own island segment instead
    // of losing the roving tab stop.
    const rail = track();
    Object.defineProperty(rail, 'scrollLeft', { value: 2400, configurable: true });
    fireEvent.scroll(rail);
    return waitFor(() => {
      const all = thumbs();
      const active = all.find((t) => t.getAttribute('aria-label') === 'Show Item 0');
      expect(active).toBeDefined();
      expect(active?.tabIndex).toBe(0);
      expect(all.filter((t) => t.tabIndex === 0)).toHaveLength(1);
    });
  });

  it('bounds mounted thumb count when the active item is far from the browsed window (200 items, distance 150)', () => {
    render(<Gallery count={200} />);
    const rail = track();
    // Scroll so the natural viewport window sits ~150 cells past the active
    // item (index 0) at the pre-measurement estimated stride (80px).
    Object.defineProperty(rail, 'scrollLeft', { value: 150 * 80, configurable: true });
    fireEvent.scroll(rail);
    return waitFor(() => {
      const all = thumbs();
      const active = all.find((t) => t.getAttribute('aria-label') === 'Show Item 0');
      expect(active).toBeDefined();
      expect(active?.tabIndex).toBe(0);
      // Bounded regardless of the 150-cell distance: the viewport window
      // (small, jsdom's zero-layout world) plus overscan plus a 1-cell
      // island for the active item — never anywhere near the full 200.
      expect(all.length).toBeLessThan(30);
    });
  });

  it('each thumb wraps an <img alt=""> with the accessible name on the button', () => {
    render(<Gallery count={3} />);
    // count=3 renders 3 thumbs — index 0 always exists.
    const all = thumbs();
    expect(all.length).toBeGreaterThan(0);
    const first = all[0] as HTMLButtonElement;
    expect(first.getAttribute('aria-label')).toBe('Show Item 0');
    const img = first.querySelector('img');
    expect(img?.getAttribute('alt')).toBe('');
    expect(img?.getAttribute('src')).toBe('0.jpg');
  });
});

describe('Filmstrip — selection', () => {
  it('clicking a thumb opens that item', () => {
    render(<Gallery count={3} />);
    // count=3 renders 3 thumbs — indices 0 and 2 always exist.
    const all = thumbs();
    expect(all.length).toBe(3);
    const third = all[2] as HTMLButtonElement;
    const firstThumb = all[0] as HTMLButtonElement;
    fireEvent.click(third);
    expect(screen.getByAltText('Item 2')).toBeDefined();
    expect(third.dataset['selected']).toBe('');
    expect(third.tabIndex).toBe(0);
    expect(firstThumb.tabIndex).toBe(-1);
  });

  it('ArrowRight on a bottom (horizontal) rail selects the next item', () => {
    render(<Gallery count={3} side="bottom" />);
    fireEvent.keyDown(track(), { key: 'ArrowRight' });
    expect(screen.getByAltText('Item 1')).toBeDefined();
  });

  it('ArrowDown on a left (vertical) rail selects the next item', () => {
    render(<Gallery count={3} side="left" />);
    fireEvent.keyDown(track(), { key: 'ArrowDown' });
    expect(screen.getByAltText('Item 1')).toBeDefined();
  });

  it('ArrowLeft on a horizontal rail wraps to the last item (loop default true)', () => {
    render(<Gallery count={3} side="bottom" />);
    fireEvent.keyDown(track(), { key: 'ArrowLeft' });
    expect(screen.getByAltText('Item 2')).toBeDefined();
  });

  it('Home/End jump to the first/last item', () => {
    render(<Gallery count={5} side="bottom" />);
    fireEvent.keyDown(track(), { key: 'End' });
    expect(screen.getByAltText('Item 4')).toBeDefined();
    fireEvent.keyDown(track(), { key: 'Home' });
    expect(screen.getByAltText('Item 0')).toBeDefined();
  });

  it('RTL flips which arrow is "next" on a horizontal rail', () => {
    document.body.setAttribute('dir', 'rtl');
    render(<Gallery count={3} side="bottom" />);
    fireEvent.keyDown(track(), { key: 'ArrowLeft' });
    expect(screen.getByAltText('Item 1')).toBeDefined();
  });

  it("the track stops the key from also reaching the Viewer's own arrow handling", () => {
    render(<Gallery count={3} side="bottom" />);
    fireEvent.keyDown(track(), { key: 'ArrowRight' });
    // Single-handled: item 1. Double-handled (filmstrip + Viewer both
    // advancing on the same keypress) would land on item 2 instead.
    expect(screen.getByAltText('Item 1')).toBeDefined();
    expect(screen.queryByAltText('Item 2')).toBeNull();
  });
});

describe('Filmstrip — active-visible invariant', () => {
  it('scrolls the track when the active item changes', () => {
    render(<Gallery count={5} side="bottom" />);
    const el = track();
    Object.defineProperty(el, 'clientWidth', { value: 300, configurable: true });
    const scrollTo = vi.fn();
    el.scrollTo = scrollTo as unknown as typeof el.scrollTo;
    // count=5 renders 5 thumbs — index 3 always exists.
    const fourth = thumbs()[3] as HTMLButtonElement;
    fireEvent.click(fourth);
    // stride falls back to the pre-measurement estimate (80px) since no
    // cell has real layout in jsdom; target = index*80 + 40 - 150, clamped.
    expect(scrollTo).toHaveBeenCalled();
    const call = scrollTo.mock.calls.at(-1)?.[0] as { left: number };
    expect(call.left).toBeGreaterThan(0);
  });
});

describe('Filmstrip — paging affordances', () => {
  const mockOverflow = (el: HTMLElement) => {
    Object.defineProperty(el, 'clientWidth', { value: 300, configurable: true });
    Object.defineProperty(el, 'scrollWidth', { value: 3000, configurable: true });
  };

  it('no paging buttons when the track does not overflow', () => {
    render(<Gallery count={3} side="bottom" />);
    expect(document.querySelector('[data-argus-filmstrip-prev]')).toBeNull();
    expect(document.querySelector('[data-argus-filmstrip-next]')).toBeNull();
  });

  it('paging buttons appear once mocked measurements show overflow, and page by N', async () => {
    // 30 items stays below virtualizeAbove, so the rendered set (and the
    // first-cell ref the stride measurement depends on) never shifts.
    render(<Gallery count={30} side="bottom" scrollByProp={5} />);
    const el = track();
    const first = thumbs()[0];
    Object.defineProperty(first, 'offsetWidth', { value: 100, configurable: true });
    mockOverflow(el);
    el.scrollLeft = 1000;
    fireEvent.scroll(el);

    await waitFor(() =>
      expect(document.querySelector('[data-argus-filmstrip-next]')).not.toBeNull(),
    );
    const next = document.querySelector('[data-argus-filmstrip-next]') as HTMLButtonElement;
    const prev = document.querySelector('[data-argus-filmstrip-prev]') as HTMLButtonElement;
    expect(next.getAttribute('aria-label')).toBe('Scroll thumbnails forward');
    expect(prev.getAttribute('aria-label')).toBe('Scroll thumbnails backward');

    fireEvent.click(next);
    // scrollBy=5 explicit cells * 100px stride, from the 1000 we set above;
    // 30 * 100 - 300 viewport = 2700 max, well clear of 1500.
    expect(el.scrollLeft).toBe(1500);

    fireEvent.click(prev);
    expect(el.scrollLeft).toBe(1000);
  });

  it('pagingClassName lands on both paging buttons', async () => {
    render(
      <Root items={items(30)} defaultOpen="0">
        <Portal>
          <Viewer>
            <Media />
            <Filmstrip side="bottom" pagingClassName="my-paging-button" />
          </Viewer>
        </Portal>
      </Root>,
    );
    const el = track();
    const first = thumbs()[0];
    Object.defineProperty(first, 'offsetWidth', { value: 100, configurable: true });
    mockOverflow(el);
    el.scrollLeft = 1000;
    fireEvent.scroll(el);

    await waitFor(() =>
      expect(document.querySelector('[data-argus-filmstrip-next]')).not.toBeNull(),
    );
    const next = document.querySelector('[data-argus-filmstrip-next]') as HTMLButtonElement;
    const prev = document.querySelector('[data-argus-filmstrip-prev]') as HTMLButtonElement;
    expect(next.className).toBe('my-paging-button');
    expect(prev.className).toBe('my-paging-button');
  });
});

describe('Filmstrip — virtualization windowing', () => {
  it('scrolling with real measurements shifts the rendered window and its spacers', async () => {
    render(<Gallery count={60} side="bottom" />);
    const el = track();
    const first = thumbs()[0];
    Object.defineProperty(first, 'offsetWidth', { value: 100, configurable: true });
    Object.defineProperty(el, 'clientWidth', { value: 300, configurable: true });
    Object.defineProperty(el, 'scrollWidth', { value: 6000, configurable: true });
    el.scrollLeft = 1000;
    fireEvent.scroll(el);

    await waitFor(() => {
      const rendered = thumbs();
      expect(rendered[0]?.getAttribute('aria-label')).toBe('Show Item 0');
      expect(rendered[1]?.getAttribute('aria-label')).toBe('Show Item 8');
    });
    expect(spacers()).toHaveLength(2); // between the forced island/window, then after the window
  });
});

describe('Filmstrip — momentum drag', () => {
  it('keeps RTL drag offsets negative and clamps overshoot in the same native convention', () => {
    document.body.setAttribute('dir', 'rtl');
    render(<Gallery count={8} side="bottom" />);
    const el = track();
    el.style.direction = 'rtl';
    Object.defineProperty(el, 'clientWidth', { value: 300, configurable: true });
    Object.defineProperty(el, 'scrollWidth', { value: 1000, configurable: true });
    el.scrollLeft = -200;

    fireEvent.pointerDown(el, { pointerType: 'mouse', button: 0, clientX: 300 });
    fireEvent.pointerMove(el, { pointerType: 'mouse', clientX: 250 });
    expect(el.scrollLeft).toBe(-150);

    fireEvent.pointerMove(el, { pointerType: 'mouse', clientX: 1000 });
    expect(el.scrollLeft).toBe(-700);
    expect(el.style.transform).toBe('translateX(70px)');
    fireEvent.pointerUp(el, { pointerType: 'mouse', clientX: 1000 });
  });

  it('defers pointer capture until movement crosses the drag threshold so a tap keeps its target', () => {
    render(<Gallery count={3} />);
    const rail = track();
    const captures: number[] = [];
    const releases: number[] = [];
    const withCapture = rail as unknown as {
      setPointerCapture: (id: number) => void;
      releasePointerCapture: (id: number) => void;
    };
    withCapture.setPointerCapture = (id) => captures.push(id);
    withCapture.releasePointerCapture = (id) => releases.push(id);

    // A clean tap must not capture (capture would retarget release/click).
    fireEvent.pointerDown(rail, {
      pointerType: 'mouse',
      button: 0,
      pointerId: 7,
      clientX: 300,
      clientY: 100,
    });
    fireEvent.pointerUp(rail, { pointerType: 'mouse', pointerId: 7, clientX: 300, clientY: 100 });
    expect(captures).toEqual([]);

    // A real drag captures at the threshold and releases exactly once.
    fireEvent.pointerDown(rail, {
      pointerType: 'mouse',
      button: 0,
      pointerId: 8,
      clientX: 300,
      clientY: 100,
    });
    fireEvent.pointerMove(rail, { pointerType: 'mouse', pointerId: 8, clientX: 280, clientY: 100 });
    expect(captures).toEqual([8]);
    fireEvent.pointerUp(rail, { pointerType: 'mouse', pointerId: 8, clientX: 280, clientY: 100 });
    expect(releases).toEqual([8]);
  });

  it('observes pre-capture moves outside the rail so the drag can begin there', () => {
    render(<Gallery count={3} />);
    const rail = track();
    const captures: number[] = [];
    (rail as unknown as { setPointerCapture: (id: number) => void }).setPointerCapture = (id) =>
      captures.push(id);

    fireEvent.pointerDown(rail, {
      pointerType: 'mouse',
      button: 0,
      pointerId: 12,
      clientX: 300,
      clientY: 100,
    });
    fireEvent.pointerMove(rail, {
      pointerType: 'mouse',
      pointerId: 12,
      clientX: 296,
      clientY: 100,
    });
    expect(captures).toEqual([]); // still below the 8px threshold

    // From here the pointer is off the rail: moves arrive only at the window.
    fireEvent.pointerMove(window, {
      pointerType: 'mouse',
      pointerId: 12,
      clientX: 280,
      clientY: 100,
    });
    expect(captures).toEqual([12]); // the crossing move drives capture from the window

    fireEvent.pointerUp(window, {
      pointerType: 'mouse',
      pointerId: 12,
      clientX: 280,
      clientY: 100,
    });
    expect(rail.dataset['dragging']).toBeUndefined();
  });

  it('ignores terminal events from an unrelated pointer while a drag is active', () => {
    render(<Gallery count={3} />);
    const rail = track();
    const captures: number[] = [];
    const releases: number[] = [];
    const withCapture = rail as unknown as {
      setPointerCapture: (id: number) => void;
      releasePointerCapture: (id: number) => void;
    };
    withCapture.setPointerCapture = (id) => captures.push(id);
    withCapture.releasePointerCapture = (id) => releases.push(id);

    fireEvent.pointerDown(rail, {
      pointerType: 'mouse',
      button: 0,
      pointerId: 1,
      clientX: 300,
      clientY: 100,
    });
    fireEvent.pointerMove(rail, { pointerType: 'mouse', pointerId: 1, clientX: 280, clientY: 100 });
    expect(captures).toEqual([1]);

    // An unrelated pointer ends on the rail: pointer 1's drag must survive.
    fireEvent.pointerUp(rail, { pointerType: 'mouse', pointerId: 2, clientX: 100, clientY: 100 });
    fireEvent.pointerCancel(rail, {
      pointerType: 'mouse',
      pointerId: 2,
      clientX: 100,
      clientY: 100,
    });
    expect(releases).toEqual([]);
    expect(rail.dataset['dragging']).toBe('true');

    // Pointer 1's own terminal event still finishes normally.
    fireEvent.pointerMove(rail, { pointerType: 'mouse', pointerId: 1, clientX: 260, clientY: 100 });
    fireEvent.pointerUp(rail, { pointerType: 'mouse', pointerId: 1, clientX: 260, clientY: 100 });
    expect(releases).toEqual([1]);
    expect(rail.dataset['dragging']).toBeUndefined();
  });

  it('cleans up drag state when the pointer releases outside the rail before capture', () => {
    render(<Gallery count={3} />);
    const rail = track();

    fireEvent.pointerDown(rail, {
      pointerType: 'mouse',
      button: 0,
      pointerId: 9,
      clientX: 300,
      clientY: 100,
    });
    // 3px of movement: below the 8px capture threshold, so no pointer capture.
    fireEvent.pointerMove(rail, { pointerType: 'mouse', pointerId: 9, clientX: 297, clientY: 100 });
    // The release lands outside the rail: only a window-level end listener can see it.
    fireEvent.pointerUp(window, { pointerType: 'mouse', pointerId: 9, clientX: 200, clientY: 40 });

    expect(rail.dataset['dragging']).toBeUndefined();

    // A subsequent clean gesture still completes end-to-end.
    fireEvent.pointerDown(rail, {
      pointerType: 'mouse',
      button: 0,
      pointerId: 10,
      clientX: 300,
      clientY: 100,
    });
    fireEvent.pointerMove(rail, {
      pointerType: 'mouse',
      pointerId: 10,
      clientX: 270,
      clientY: 100,
    });
    fireEvent.pointerUp(rail, { pointerType: 'mouse', pointerId: 10, clientX: 270, clientY: 100 });
    expect(rail.dataset['dragging']).toBeUndefined();
  });

  it('clears drag suppression when a real drag is cancelled so the next click still selects', () => {
    render(<Gallery count={3} />);
    const rail = track();
    const all = thumbs();
    const second = all[1] as HTMLButtonElement;

    fireEvent.pointerDown(rail, {
      pointerType: 'mouse',
      button: 0,
      pointerId: 11,
      clientX: 300,
      clientY: 100,
    });
    fireEvent.pointerMove(rail, {
      pointerType: 'mouse',
      pointerId: 11,
      clientX: 260,
      clientY: 100,
    });
    fireEvent.pointerCancel(rail, {
      pointerType: 'mouse',
      pointerId: 11,
      clientX: 260,
      clientY: 100,
    });

    // No synthetic click follows a cancel: the next ordinary activation must select.
    fireEvent.click(second);
    expect(second.dataset['selected']).toBe('');
  });

  it('snaps to the nearest cell after a mouse drag, without changing the active item', () => {
    render(<Gallery count={8} side="bottom" />);
    const el = track();
    // No cell offsetWidth mocked (and no scroll fired to force a
    // re-measure): stride stays at the pre-measurement estimate, 80px —
    // exercising the same fallback the very first real drag would hit.
    Object.defineProperty(el, 'clientWidth', { value: 300, configurable: true });
    Object.defineProperty(el, 'scrollWidth', { value: 640, configurable: true }); // 8 * 80

    let now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);

    now = 0;
    fireEvent.pointerDown(el, { pointerType: 'mouse', button: 0, clientX: 300 });
    now = 1000; // slow drag: velocity contribution stays small
    fireEvent.pointerMove(el, { pointerType: 'mouse', clientX: 250 });
    fireEvent.pointerUp(el, { pointerType: 'mouse', clientX: 250 });

    // mid-drag: desired = 0 - (250-300) = 50; velocity is small (slow drag)
    // so the projected landing point (58) rounds to cell 1 -> 80px.
    expect(el.scrollLeft).toBe(80);
    // browsing the rail never re-pages the Viewer
    expect(screen.getByAltText('Item 0')).toBeDefined();
  });

  it('a mouse drag shows rubber-band overshoot past the start, then releases', () => {
    render(<Gallery count={8} side="bottom" />);
    const el = track();
    Object.defineProperty(el, 'clientWidth', { value: 300, configurable: true });
    Object.defineProperty(el, 'scrollWidth', { value: 800, configurable: true });
    fireEvent.pointerDown(el, { pointerType: 'mouse', button: 0, clientX: 0 });
    fireEvent.pointerMove(el, { pointerType: 'mouse', clientX: 5000 });
    expect(el.style.transform).toBe('translateX(72px)');
    fireEvent.pointerUp(el, { pointerType: 'mouse', clientX: 5000 });
    expect(el.style.transform).toBe('');
    expect(el.dataset['dragging']).toBeUndefined();
  });

  it('ignores touch pointers — native scroll physics owns those', () => {
    render(<Gallery count={8} side="bottom" />);
    const el = track();
    fireEvent.pointerDown(el, { pointerType: 'touch', clientX: 300 });
    fireEvent.pointerMove(el, { pointerType: 'touch', clientX: 100 });
    expect(el.dataset['dragging']).toBeUndefined();
    expect(el.style.transform).toBe('');
  });
});
