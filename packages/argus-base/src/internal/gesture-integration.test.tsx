import { act, fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Root, type RootProps } from '../parts/Root';
import { Trigger } from '../parts/Trigger';
import { Viewer } from '../parts/Viewer';
import { Media } from '../parts/Media';
import type { ArgusBaseItem } from '../types';

/**
 * The React-wiring layer only — gesture PHYSICS (pinch/pan/dismiss/wheel math, clamping) is
 * covered exhaustively in `gesture-engine.test.ts` against the engine directly, with no React in
 * the loop. This file proves the three things only the React wiring can break: Viewer's keyboard
 * zoom actually reaches Media's engine through `GestureContext`, zoom state resets when the active
 * item changes, and the engine attaches correctly even when Media's stage/frame nodes don't exist
 * on first render (the empty-gallery-then-populated case a plain `useRef` would silently miss —
 * see `use-gesture-engine.ts`'s doc comment).
 */

const items: ArgusBaseItem[] = [
  { id: 'a', kind: 'image', src: 'a.jpg', alt: 'A' },
  { id: 'b', kind: 'image', src: 'b.jpg', alt: 'B' },
];

function mockGeometry(container: HTMLElement) {
  const stage = container.querySelector('[data-argus-base-media]') as HTMLElement;
  const frame = container.querySelector('[data-argus-base-frame]') as HTMLElement;
  stage.getBoundingClientRect = () =>
    ({
      left: 0,
      top: 0,
      width: 400,
      height: 300,
      right: 400,
      bottom: 300,
      x: 0,
      y: 0,
      toJSON() {},
    }) as DOMRect;
  Object.defineProperty(frame, 'offsetWidth', { value: 800, configurable: true });
  Object.defineProperty(frame, 'offsetHeight', { value: 600, configurable: true });
  return { stage, frame };
}

function Gallery(props: Partial<RootProps> = {}) {
  return (
    <Root items={items} defaultOpen {...props}>
      <Trigger itemId="a" />
      <Viewer label="Photo viewer">
        <Media />
      </Viewer>
    </Root>
  );
}

describe('gesture React wiring', () => {
  it('stamps the functional touch-action:none on the stage (native gestures must not fight the engine)', () => {
    const { container } = render(<Gallery />);
    const stage = container.querySelector('[data-argus-base-media]') as HTMLElement;
    expect(stage.style.touchAction).toBe('none');
  });

  it("Viewer's '+' / '=' / '-' keys reach Media's gesture engine through GestureContext", () => {
    const { container } = render(<Gallery />);
    mockGeometry(container);
    const dialog = container.querySelector('dialog') as HTMLDialogElement;
    const stage = container.querySelector('[data-argus-base-media]') as HTMLElement;

    expect(stage.hasAttribute('data-zoomed')).toBe(false);
    fireEvent.keyDown(dialog, { key: '+' });
    expect(stage.getAttribute('data-zoomed')).toBe('');

    fireEvent.keyDown(dialog, { key: '=' });
    const scaleAfterEquals = stage.querySelector('[data-argus-base-frame]')?.getAttribute('style');
    expect(scaleAfterEquals).toContain('scale(');

    fireEvent.keyDown(dialog, { key: '-' });
    fireEvent.keyDown(dialog, { key: '-' });
    fireEvent.keyDown(dialog, { key: '-' });
    expect(stage.hasAttribute('data-zoomed')).toBe(false);
  });

  it('resets zoom when the active item changes (zoom/pan state belongs to one item, not the gallery)', () => {
    const { container } = render(
      <Root items={items} defaultOpen>
        <Viewer label="Photo viewer">
          <Media />
        </Viewer>
      </Root>,
    );
    mockGeometry(container);
    const dialog = container.querySelector('dialog') as HTMLDialogElement;
    const stage = container.querySelector('[data-argus-base-media]') as HTMLElement;

    fireEvent.keyDown(dialog, { key: '+' });
    expect(stage.getAttribute('data-zoomed')).toBe('');

    fireEvent.keyDown(dialog, { key: 'ArrowRight' }); // navigate a -> b
    expect(stage.hasAttribute('data-zoomed')).toBe(false);
  });

  it('attaches the gesture engine once Media actually mounts, including the empty-then-populated transition', () => {
    const { container, rerender } = render(
      <Root items={[]}>
        <Viewer label="Photo viewer">
          <Media />
        </Viewer>
      </Root>,
    );
    // Nothing to attach to yet — Media renders null for an empty gallery (PRD §7).
    expect(container.querySelector('[data-argus-base-media]')).toBeNull();

    rerender(
      <Root items={items} defaultOpen>
        <Viewer label="Photo viewer">
          <Media />
        </Viewer>
      </Root>,
    );
    mockGeometry(container);
    const dialog = container.querySelector('dialog') as HTMLDialogElement;
    const stage = container.querySelector('[data-argus-base-media]') as HTMLElement;
    expect(stage).not.toBeNull();

    // If the engine hadn't actually attached (the RefObject pitfall this test guards against),
    // this keydown would be a silent no-op instead of stamping data-zoomed.
    fireEvent.keyDown(dialog, { key: '+' });
    expect(stage.getAttribute('data-zoomed')).toBe('');
  });

  it('resets dismissal state when the same mounted frame is reused after close and reopen', () => {
    vi.useFakeTimers();
    try {
      const { container } = render(<Gallery />);
      const { stage, frame } = mockGeometry(container);
      const dialog = container.querySelector('dialog') as HTMLDialogElement;

      fireEvent.pointerDown(stage, { pointerId: 1, clientX: 200, clientY: 150 });
      fireEvent.pointerMove(window, { pointerId: 1, clientX: 200, clientY: 340 });
      fireEvent.pointerUp(window, { pointerId: 1, clientX: 200, clientY: 340 });
      expect(frame.style.transform).toContain('scale(0.85)');

      act(() => vi.advanceTimersByTime(300));
      expect(dialog.open).toBe(false);

      const trigger = container.querySelector('[data-argus-base-trigger]') as HTMLButtonElement;
      fireEvent.click(trigger);
      const reopenedFrame = container.querySelector('[data-argus-base-frame]') as HTMLElement;
      expect(reopenedFrame).toBe(frame);
      expect(frame.style.transform).toBe('translate(0px, 0px) scale(1)');
      expect(stage.hasAttribute('data-dismissing')).toBe(false);
      expect(stage.style.getPropertyValue('--argus-base-dismiss-progress')).toBe('');
      expect(dialog.hasAttribute('data-dismissing')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
