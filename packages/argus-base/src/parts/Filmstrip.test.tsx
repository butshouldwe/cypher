import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Root } from './Root';
import { Filmstrip } from './Filmstrip';
import { Viewer } from './Viewer';
import type { ArgusBaseItem } from '../types';

/**
 * jsdom lays out nothing (every element is 0x0 by default, and has no ResizeObserver at all) —
 * `clientWidth`/`clientHeight` are stubbed on the track element to a real, non-degenerate 300px
 * viewport, and a `window` 'resize' event is dispatched to drive `use-filmstrip.ts`'s documented
 * jsdom-safe remeasure fallback (the same dual ResizeObserver/resize-event path `gesture-
 * engine.ts` already uses for its own resize handling). Mirrors gesture-integration.test.tsx's
 * `mockGeometry` helper.
 */
function mockTrackViewport(container: HTMLElement, size = 300) {
  const track = container.querySelector('[data-argus-base-filmstrip-track]') as HTMLElement;
  Object.defineProperty(track, 'clientWidth', { value: size, configurable: true });
  Object.defineProperty(track, 'clientHeight', { value: size, configurable: true });
  fireEvent(window, new Event('resize'));
  return track;
}

function makeItems(count: number): ArgusBaseItem[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `item-${i}`,
    kind: 'image',
    src: `${i}.jpg`,
    alt: `Item ${i}`,
  }));
}

function thumbButtons(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll('[data-argus-base-filmstrip-thumb]'),
  ) as HTMLButtonElement[];
}

describe('Filmstrip', () => {
  it('renders nothing for an empty gallery (PRD §7)', () => {
    const { container } = render(
      <Root items={[]} defaultOpen>
        <Viewer label="Photo viewer">
          <Filmstrip />
        </Viewer>
      </Root>,
    );
    expect(container.querySelector('[data-argus-base-filmstrip]')).toBeNull();
  });

  it('marks the active thumbnail data-selected + aria-current, roving tabindex on the rest, accessible name from item.alt', () => {
    const items = makeItems(5);
    const { container } = render(
      <Root items={items} defaultOpen>
        <Viewer label="Photo viewer">
          <Filmstrip />
        </Viewer>
      </Root>,
    );
    mockTrackViewport(container);
    const thumbs = thumbButtons(container);
    expect(thumbs).toHaveLength(5);

    const active = thumbs[0]!;
    expect(active.getAttribute('data-selected')).toBe('');
    expect(active.getAttribute('aria-current')).toBe('true');
    expect(active.tabIndex).toBe(0);
    expect(active.getAttribute('aria-label')).toBe('Item 0');

    for (const thumb of thumbs.slice(1)) {
      expect(thumb.hasAttribute('data-selected')).toBe(false);
      expect(thumb.hasAttribute('aria-current')).toBe(false);
      expect(thumb.tabIndex).toBe(-1);
    }
  });

  it('clicking a thumbnail navigates to that item', () => {
    const items = makeItems(5);
    const { container } = render(
      <Root items={items} defaultOpen>
        <Viewer label="Photo viewer">
          <Filmstrip />
        </Viewer>
      </Root>,
    );
    mockTrackViewport(container);
    const thumbs = thumbButtons(container);
    fireEvent.click(thumbs[2]!);
    expect(thumbs[2]!.getAttribute('data-selected')).toBe('');
    expect(thumbs[0]!.hasAttribute('data-selected')).toBe(false);
  });

  describe('keyboard navigation', () => {
    it("the forward key advances selection by exactly one — not double-handled by Viewer's own dialog-level arrow listener", () => {
      const items = makeItems(5);
      const { container } = render(
        <Root items={items} defaultOpen>
          <Viewer label="Photo viewer">
            <Filmstrip />
          </Viewer>
        </Root>,
      );
      mockTrackViewport(container);
      const thumbs = thumbButtons(container);
      thumbs[0]!.focus();
      fireEvent.keyDown(thumbs[0]!, { key: 'ArrowRight' });
      const after = thumbButtons(container);
      // Exactly index 1 selected — a double-fire (this handler AND Viewer's bubbled listener)
      // would land on index 2 instead.
      expect(after[1]!.getAttribute('data-selected')).toBe('');
      expect(after.filter((t) => t.hasAttribute('data-selected'))).toHaveLength(1);
    });

    it('wraps at the last item when loop is true (the default)', () => {
      const items = makeItems(3);
      const { container } = render(
        <Root items={items} defaultOpen>
          <Viewer label="Photo viewer">
            <Filmstrip />
          </Viewer>
        </Root>,
      );
      mockTrackViewport(container);
      let thumbs = thumbButtons(container);
      thumbs[2]!.focus();
      fireEvent.keyDown(thumbs[2]!, { key: 'End' }); // jump to the last item first
      thumbs = thumbButtons(container);
      thumbs[2]!.focus();
      fireEvent.keyDown(thumbs[2]!, { key: 'ArrowRight' });
      thumbs = thumbButtons(container);
      expect(thumbs[0]!.getAttribute('data-selected')).toBe('');
    });

    it('Home/End jump to the first/last item and move DOM focus with the selection (roving tabindex)', () => {
      const items = makeItems(5);
      const { container } = render(
        <Root items={items} defaultOpen>
          <Viewer label="Photo viewer">
            <Filmstrip />
          </Viewer>
        </Root>,
      );
      mockTrackViewport(container);
      const first = thumbButtons(container)[0]!;
      first.focus();
      fireEvent.keyDown(first, { key: 'End' });
      const afterEnd = thumbButtons(container);
      expect(afterEnd[4]!.getAttribute('data-selected')).toBe('');
      expect(document.activeElement).toBe(afterEnd[4]);
    });

    it('RTL: the backward-reading key (ArrowLeft) advances selection on a horizontal rail', () => {
      const items = makeItems(5);
      const { container } = render(
        <div style={{ direction: 'rtl' }}>
          <Root items={items} defaultOpen>
            <Viewer label="Photo viewer">
              <Filmstrip />
            </Viewer>
          </Root>
        </div>,
      );
      mockTrackViewport(container);
      const thumbs = thumbButtons(container);
      thumbs[0]!.focus();
      fireEvent.keyDown(thumbs[0]!, { key: 'ArrowLeft' });
      const after = thumbButtons(container);
      expect(after[1]!.getAttribute('data-selected')).toBe('');
    });
  });

  describe('virtualization at scale (PRD §6 — 200+ items)', () => {
    it('keeps the mounted thumbnail count well below the item count', () => {
      const items = makeItems(200);
      const { container } = render(
        <Root items={items} defaultOpen>
          <Viewer label="Photo viewer">
            <Filmstrip />
          </Viewer>
        </Root>,
      );
      mockTrackViewport(container, 300);
      const thumbs = thumbButtons(container);
      expect(thumbs.length).toBeGreaterThan(0);
      expect(thumbs.length).toBeLessThan(30); // ~5 visible + 2*4 overscan at stride 72, viewport 300
    });

    it('the active item stays mounted and keyboard-reachable even when scrolled far outside the natural window (roving-tabindex-under-virtualization defense)', () => {
      const items = makeItems(200);
      const { container } = render(
        <Root items={items} defaultOpen>
          <Viewer label="Photo viewer">
            <Filmstrip />
          </Viewer>
        </Root>,
      );
      mockTrackViewport(container, 300);
      const first = thumbButtons(container)[0]!;
      first.focus();
      // Scroll offset never actually changes (still 0) — only the active index jumps far away, so
      // the natural viewport-derived window alone would never include index 199.
      fireEvent.keyDown(first, { key: 'End' });

      const thumbs = thumbButtons(container);
      const lastThumb = thumbs.find((t) => t.getAttribute('aria-label') === 'Item 199');
      expect(lastThumb).toBeDefined();
      expect(lastThumb!.tabIndex).toBe(0);
      expect(lastThumb!.getAttribute('data-selected')).toBe('');
      // And DOM focus followed it — this is the actual browser-reality guarantee: Tab from
      // outside the rail always lands on a real, focusable node, never nothing.
      expect(document.activeElement).toBe(lastThumb);
    });
  });

  describe('paging affordances', () => {
    it('appear only once the rail actually overflows its viewport', () => {
      const small = render(
        <Root items={makeItems(3)} defaultOpen>
          <Viewer label="Photo viewer">
            <Filmstrip />
          </Viewer>
        </Root>,
      );
      mockTrackViewport(small.container, 1000); // 3 * 72 = 216 < 1000, never overflows
      expect(small.container.querySelectorAll('[data-argus-base-filmstrip-page]')).toHaveLength(0);
      small.unmount();

      const big = render(
        <Root items={makeItems(200)} defaultOpen>
          <Viewer label="Photo viewer">
            <Filmstrip />
          </Viewer>
        </Root>,
      );
      mockTrackViewport(big.container, 300);
      expect(big.container.querySelectorAll('[data-argus-base-filmstrip-page]')).toHaveLength(2);
    });

    it('the previous-page button starts disabled at the start of the rail; the next-page button does not', () => {
      const { container } = render(
        <Root items={makeItems(200)} defaultOpen>
          <Viewer label="Photo viewer">
            <Filmstrip />
          </Viewer>
        </Root>,
      );
      mockTrackViewport(container, 300);
      const previous = container.querySelector(
        '[data-argus-base-filmstrip-page][data-direction="previous"]',
      ) as HTMLButtonElement;
      const next = container.querySelector(
        '[data-argus-base-filmstrip-page][data-direction="next"]',
      ) as HTMLButtonElement;
      expect(previous.disabled).toBe(true);
      expect(next.disabled).toBe(false);
    });
  });

  it('renders a designed-absence placeholder, not a broken-image icon, when a thumbnail fails to load', () => {
    const items = makeItems(1);
    const { container } = render(
      <Root items={items} defaultOpen>
        <Viewer label="Photo viewer">
          <Filmstrip />
        </Viewer>
      </Root>,
    );
    mockTrackViewport(container);
    const img = container.querySelector(
      '[data-argus-base-filmstrip-thumb] img',
    ) as HTMLImageElement;
    fireEvent.error(img);
    expect(container.querySelector('[data-argus-base-filmstrip-thumb-error]')).not.toBeNull();
    expect(container.querySelector('[data-argus-base-filmstrip-thumb] img')).toBeNull();
  });

  it('respects the side prop for axis/data-side, and thumb accessible names never depend on Trigger being present', () => {
    const items = makeItems(3);
    const { container } = render(
      <Root items={items} defaultOpen>
        <Viewer label="Photo viewer">
          <Filmstrip side="left" />
        </Viewer>
      </Root>,
    );
    expect(container.querySelector('[data-argus-base-filmstrip]')?.getAttribute('data-side')).toBe(
      'left',
    );
    mockTrackViewport(container);
    expect(screen.getByRole('button', { name: 'Item 0' })).not.toBeNull();
  });
});
