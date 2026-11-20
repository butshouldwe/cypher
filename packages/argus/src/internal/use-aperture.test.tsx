import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { Root } from '../parts/root';
import { Portal } from '../parts/portal';
import { Viewer } from '../parts/viewer';
import { Media } from '../parts/media';
import { Trigger } from '../parts/trigger';
import { Close } from '../parts/close';
import { useArgusContext } from './context';
import type { ArgusItem } from '../types';

const items: ArgusItem[] = [
  { id: 'a', src: 'a.jpg', alt: 'Item A' },
  { id: 'b', src: 'b.jpg', alt: 'Item B' },
];

/** Calls context.openItem directly — lets tests open an id whose <Trigger>
    may never have been rendered (or has since unmounted), independent of
    clicking a real trigger button. */
const ProbeOpen = ({ id }: { id: string }) => {
  const { openItem } = useArgusContext('ProbeOpen');
  return (
    <button type="button" onClick={() => openItem(id)}>
      open-{id}
    </button>
  );
};

const Gallery = ({
  showTriggerA = true,
  open,
  onOpenChange,
}: {
  showTriggerA?: boolean;
  /** Passed straight through to Root — omit for uncontrolled. */
  open?: string | null;
  onOpenChange?: (id: string | null) => void;
}) => (
  <Root
    items={items}
    {...(open === undefined ? {} : { open })}
    {...(onOpenChange === undefined ? {} : { onOpenChange })}
  >
    {showTriggerA && <Trigger itemId="a">Item A</Trigger>}
    <ProbeOpen id="a" />
    <Portal>
      <Viewer>
        <Media />
        <Close />
      </Viewer>
    </Portal>
  </Root>
);

const frame = () => document.querySelector('[data-argus-frame]') as HTMLElement | null;
const dialogPhase = () => screen.getByRole('dialog').getAttribute('data-phase');

const rect = (left: number, top: number, width: number, height: number): DOMRect =>
  ({
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
    x: left,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

beforeEach(() => {
  // jsdom has no Web Animations API — stub it so the FLIP fallback's
  // feature check (`typeof frame.animate === 'function'`) passes and its
  // call is observable.
  Element.prototype.animate = vi.fn(() => ({ onfinish: null }) as unknown as Animation);
  // jsdom's default rect is all-zero; give every element a real one so
  // `!from.width || !to.width` doesn't bail the FLIP before it starts.
  // Individual elements (the trigger anchor) override this per test.
  Object.defineProperty(Element.prototype, 'getBoundingClientRect', {
    configurable: true,
    value: () => rect(0, 0, 200, 100),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(document, 'startViewTransition');
});

describe('trigger registry', () => {
  it('a mounted Trigger registers its element; unmounting it unregisters', () => {
    const { rerender } = render(<Gallery />);
    const trigger = screen.getByRole('button', { name: 'Item A' });
    Object.defineProperty(trigger, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });

    fireEvent.click(screen.getByRole('button', { name: 'open-a' }));
    // registered -> FLIP measured from the trigger's rect against the
    // frame's, not the reduced-motion/no-anchor instant settle.
    expect(Element.prototype.animate).toHaveBeenCalledTimes(1);
    expect(dialogPhase()).toBe('aperture');

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    rerender(<Gallery showTriggerA={false} />);
    expect(screen.queryByRole('button', { name: 'Item A' })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'open-a' }));
    // no registered anchor anymore -> instant settle, no FLIP.
    expect(Element.prototype.animate).toHaveBeenCalledTimes(1);
    expect(dialogPhase()).toBe('gaze');
  });

  it('two Roots with the same item id read their own anchor, never the other', () => {
    const sharedItems: ArgusItem[] = [{ id: 'shared', src: 's.jpg', alt: 'Shared' }];
    render(
      <>
        <Root items={sharedItems}>
          <Trigger itemId="shared">Root A trigger</Trigger>
          <Portal>
            <Viewer>
              <Media />
            </Viewer>
          </Portal>
        </Root>
        <Root items={sharedItems}>
          <Trigger itemId="shared">Root B trigger</Trigger>
          <Portal>
            <Viewer>
              <Media />
            </Viewer>
          </Portal>
        </Root>
      </>,
    );
    const triggerA = screen.getByRole('button', { name: 'Root A trigger' });
    const triggerB = screen.getByRole('button', { name: 'Root B trigger' });
    Object.defineProperty(triggerA, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });
    Object.defineProperty(triggerB, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(300, 300, 80, 80),
    });

    fireEvent.click(triggerA);
    // from (100,50,40,40) vs the default frame rect (0,0,200,100):
    // center A = (120,70), center frame = (100,50) -> dx=20, dy=20, scaleX=0.2, scaleY=0.4 (rect-to-rect, non-uniform)
    expect(Element.prototype.animate).toHaveBeenNthCalledWith(
      1,
      [
        { transform: 'translate(20px, 20px) scale(0.2, 0.4)', opacity: 0.4 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );

    fireEvent.click(triggerB);
    // center B = (340,340) -> dx=240, dy=290, scaleX=0.4, scaleY=0.8 — not Root A's values.
    expect(Element.prototype.animate).toHaveBeenNthCalledWith(
      2,
      [
        { transform: 'translate(240px, 290px) scale(0.4, 0.8)', opacity: 0.4 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
  });
});

describe('FLIP fallback', () => {
  it('animates the frame from the anchor rect and settles to gaze on finish', () => {
    render(<Gallery />);
    const trigger = screen.getByRole('button', { name: 'Item A' });
    Object.defineProperty(trigger, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });

    fireEvent.click(trigger);
    expect(dialogPhase()).toBe('aperture');
    expect(Element.prototype.animate).toHaveBeenCalledWith(
      [
        { transform: 'translate(20px, 20px) scale(0.2, 0.4)', opacity: 0.4 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );

    const animateMock = Element.prototype.animate as unknown as ReturnType<typeof vi.fn>;
    const animation = animateMock.mock.results[0]?.value as { onfinish: (() => void) | null };
    act(() => animation.onfinish?.());
    expect(dialogPhase()).toBe('gaze');
  });

  it('prefers-reduced-motion: no animate, instant settle to gaze', () => {
    const original = globalThis.matchMedia;
    globalThis.matchMedia = ((query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    })) as unknown as typeof matchMedia;

    render(<Gallery />);
    const trigger = screen.getByRole('button', { name: 'Item A' });
    Object.defineProperty(trigger, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });

    fireEvent.click(trigger);
    expect(Element.prototype.animate).not.toHaveBeenCalled();
    expect(dialogPhase()).toBe('gaze');

    globalThis.matchMedia = original;
  });

  it('no registered anchor: no animate, instant settle to gaze', () => {
    render(<Gallery showTriggerA={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'open-a' }));
    expect(Element.prototype.animate).not.toHaveBeenCalled();
    expect(dialogPhase()).toBe('gaze');
  });
});

describe('View Transitions', () => {
  const stubVT = (finished: Promise<void>, skipTransition = vi.fn()) => {
    const transition = { finished, skipTransition } as unknown as ViewTransition;
    document.startViewTransition = vi.fn((callback?: () => unknown) => {
      callback?.();
      return transition;
    }) as unknown as typeof document.startViewTransition;
    return { transition, skipTransition };
  };

  it('names the thumb then clears it, names the frame while aperture, clears at gaze', async () => {
    stubVT(Promise.resolve());
    render(<Gallery />);
    const trigger = screen.getByRole('button', { name: 'Item A' });

    fireEvent.click(trigger);
    expect(document.startViewTransition).toHaveBeenCalledTimes(1);
    expect(trigger.style.viewTransitionName).toBe('');
    expect(dialogPhase()).toBe('aperture');
    expect(frame()?.style.viewTransitionName).toMatch(/^argus-.+-a$/);
    // FLIP never runs on the VT path.
    expect(Element.prototype.animate).not.toHaveBeenCalled();

    await waitFor(() => expect(dialogPhase()).toBe('gaze'));
    expect(frame()?.style.viewTransitionName).toBe('');
  });

  it('falls back to FLIP when startViewTransition is absent', () => {
    expect(document.startViewTransition).toBeUndefined();
    render(<Gallery />);
    const trigger = screen.getByRole('button', { name: 'Item A' });
    Object.defineProperty(trigger, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });
    fireEvent.click(trigger);
    expect(Element.prototype.animate).toHaveBeenCalledTimes(1);
  });

  it('rapid open then close skips the live transition and clears names, no dangling state', () => {
    const { skipTransition } = stubVT(new Promise(() => {}));
    render(<Gallery />);
    const trigger = screen.getByRole('button', { name: 'Item A' });

    fireEvent.click(trigger);
    expect(dialogPhase()).toBe('aperture');

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(skipTransition).toHaveBeenCalledTimes(1);
    expect(trigger.style.viewTransitionName).toBe('');
    expect(screen.queryByRole('dialog')).toBeNull();

    // reopening right after must not throw or double-mount.
    expect(() => fireEvent.click(trigger)).not.toThrow();
  });
});

describe('controlled/state-driven open (no Trigger click)', () => {
  it('a registered anchor rides the FLIP fallback and settles to gaze', () => {
    const { rerender } = render(<Gallery open={null} />);
    const trigger = screen.getByRole('button', { name: 'Item A' });
    Object.defineProperty(trigger, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });

    rerender(<Gallery open="a" />);
    expect(dialogPhase()).toBe('aperture');
    expect(Element.prototype.animate).toHaveBeenCalledWith(
      [
        { transform: 'translate(20px, 20px) scale(0.2, 0.4)', opacity: 0.4 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );
    // never the VT path — that needs a click handler's commit.
    expect(document.startViewTransition).toBeUndefined();

    const animateMock = Element.prototype.animate as unknown as ReturnType<typeof vi.fn>;
    const animation = animateMock.mock.results[0]?.value as { onfinish: (() => void) | null };
    act(() => animation.onfinish?.());
    expect(dialogPhase()).toBe('gaze');
  });

  it('no registered anchor: no animate, instant settle to gaze', () => {
    const { rerender } = render(<Gallery showTriggerA={false} open={null} />);
    rerender(<Gallery showTriggerA={false} open="a" />);
    expect(Element.prototype.animate).not.toHaveBeenCalled();
    expect(dialogPhase()).toBe('gaze');
  });

  it('prefers-reduced-motion: no animate, instant settle to gaze', () => {
    const original = globalThis.matchMedia;
    globalThis.matchMedia = ((query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    })) as unknown as typeof matchMedia;

    const { rerender } = render(<Gallery open={null} />);
    const trigger = screen.getByRole('button', { name: 'Item A' });
    Object.defineProperty(trigger, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });

    rerender(<Gallery open="a" />);
    expect(Element.prototype.animate).not.toHaveBeenCalled();
    expect(dialogPhase()).toBe('gaze');

    globalThis.matchMedia = original;
  });

  it('a Trigger click under controlled mode still rides openItem (regression: the state-driven branch never fires for it)', () => {
    const onOpenChange = vi.fn();
    const Controlled = () => {
      const [open, setOpen] = useState<string | null>(null);
      return (
        <Gallery
          open={open}
          onOpenChange={(id) => {
            onOpenChange(id);
            setOpen(id);
          }}
        />
      );
    };
    render(<Controlled />);
    const trigger = screen.getByRole('button', { name: 'Item A' });
    Object.defineProperty(trigger, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });

    fireEvent.click(trigger);
    expect(onOpenChange).toHaveBeenCalledWith('a');
    // exactly one FLIP: openItem's own, not a second one from the render-phase branch.
    expect(Element.prototype.animate).toHaveBeenCalledTimes(1);
    expect(dialogPhase()).toBe('aperture');
  });

  it('rapid controlled open then close mid-morph cleans up, and reopening rides a fresh FLIP', () => {
    const { rerender } = render(<Gallery open={null} />);
    const trigger = screen.getByRole('button', { name: 'Item A' });
    Object.defineProperty(trigger, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });

    rerender(<Gallery open="a" />);
    expect(dialogPhase()).toBe('aperture');

    expect(() => rerender(<Gallery open={null} />)).not.toThrow();
    expect(screen.queryByRole('dialog')).toBeNull();

    expect(() => rerender(<Gallery open="a" />)).not.toThrow();
    expect(dialogPhase()).toBe('aperture');
    expect(Element.prototype.animate).toHaveBeenCalledTimes(2);
  });
});
