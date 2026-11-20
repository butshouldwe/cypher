import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { Root, type RootProps } from '../parts/Root';
import { Viewer } from '../parts/Viewer';
import { Media } from '../parts/Media';
import { Trigger } from '../parts/Trigger';
import { Close } from '../parts/Close';
import { useArgusBaseContext } from './context';
import type { ArgusBaseItem } from '../types';

const items: ArgusBaseItem[] = [
  { id: 'a', kind: 'image', src: 'a.jpg', alt: 'Item A' },
  { id: 'b', kind: 'image', src: 'b.jpg', alt: 'Item B' },
];

/** Calls context.openItem directly — lets a test open an item whose <Trigger> may never have been
    rendered (or has since unmounted), independent of clicking a real trigger button. */
function ProbeOpen({ index }: { index: number }) {
  const ctx = useArgusBaseContext('ProbeOpen');
  return (
    <button type="button" onClick={() => ctx.openItem(index)}>
      probe-open-{index}
    </button>
  );
}

function Gallery({
  showTriggerA = true,
  ...rootProps
}: Partial<RootProps> & { showTriggerA?: boolean }) {
  return (
    <Root items={items} {...rootProps}>
      {showTriggerA && <Trigger itemId="a" render={<button aria-label="Item A" />} />}
      <ProbeOpen index={0} />
      <Viewer label="Photo viewer">
        <Media />
        <Close />
      </Viewer>
    </Root>
  );
}

const trigger = (container: HTMLElement) =>
  container.querySelector('[data-argus-base-trigger]') as HTMLButtonElement;
const dialog = (container: HTMLElement) => container.querySelector('dialog') as HTMLDialogElement;
const dialogPhase = (container: HTMLElement) => dialog(container).dataset['phase'];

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
  // jsdom has no Web Animations API — stub it so the FLIP fallback's feature check
  // (`typeof frame.animate === 'function'`) passes and its call is observable.
  Element.prototype.animate = vi.fn<() => Animation>(
    () => ({ onfinish: null, cancel: vi.fn<() => void>() }) as unknown as Animation,
  );
  // jsdom's default rect is all-zero; give every element a real one so `!from.width || !to.width`
  // doesn't bail the FLIP before it starts. Individual elements (the trigger anchor) override
  // this per test.
  Object.defineProperty(Element.prototype, 'getBoundingClientRect', {
    configurable: true,
    value: () => rect(0, 0, 200, 100),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('trigger registry', () => {
  it('a mounted Trigger registers its element; unmounting it unregisters', () => {
    const { container, rerender } = render(<Gallery />);
    const anchor = trigger(container);
    Object.defineProperty(anchor, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });

    fireEvent.click(anchor);
    // registered -> FLIP measured from the trigger's rect against the frame's, not the
    // no-anchor instant settle.
    expect(Element.prototype.animate).toHaveBeenCalledTimes(1);
    expect(dialogPhase(container)).toBe('aperture');

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(dialog(container).open).toBe(false);

    rerender(<Gallery showTriggerA={false} />);
    expect(container.querySelector('[data-argus-base-trigger]')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'probe-open-0' }));
    // no registered anchor anymore -> instant settle, no FLIP.
    expect(Element.prototype.animate).toHaveBeenCalledTimes(1);
    expect(dialogPhase(container)).toBe('gaze');
  });

  it('two Roots with the same item id read their own anchor, never the other', () => {
    const sharedItems: ArgusBaseItem[] = [
      { id: 'shared', kind: 'image', src: 's.jpg', alt: 'Shared' },
    ];
    render(
      <>
        <Root items={sharedItems}>
          <Trigger itemId="shared" render={<button aria-label="Root A trigger" />} />
          <Viewer label="A">
            <Media />
          </Viewer>
        </Root>
        <Root items={sharedItems}>
          <Trigger itemId="shared" render={<button aria-label="Root B trigger" />} />
          <Viewer label="B">
            <Media />
          </Viewer>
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
    // center A = (120,70), center frame = (100,50) -> dx=20, dy=20, scale=0.2
    expect(Element.prototype.animate).toHaveBeenNthCalledWith(
      1,
      [
        { transform: 'translate(20px, 20px) scale(0.2, 0.4)', opacity: 0.4 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
    );

    fireEvent.click(triggerB);
    // center B = (340,340) -> dx=240, dy=290, scale=0.4 — not Root A's values.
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

describe('FLIP on Trigger-driven open', () => {
  it('animates the frame from the anchor rect (the showModal-timing handoff) and settles to gaze on finish', () => {
    const { container } = render(<Gallery />);
    const anchor = trigger(container);
    Object.defineProperty(anchor, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });

    // Before the click, the dialog is closed — proof the "to" measurement below can only be
    // honest once Viewer's showModal() has actually run.
    expect(dialog(container).open).toBe(false);

    fireEvent.click(anchor);
    // Viewer's [ctx.open] effect (which calls showModal()) is a *descendant* effect of the
    // aperture-consuming effect's owner (Root); React fires passive effects child-first within
    // one commit, so by the time this assertion runs both have already happened.
    expect(dialog(container).open).toBe(true);
    expect(dialogPhase(container)).toBe('aperture');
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
    expect(dialogPhase(container)).toBe('gaze');
  });

  it('paging (a Trigger click while already open) is a plain switch — no morph', () => {
    const twoTriggers: ArgusBaseItem[] = items;
    const { container } = render(
      <Root items={twoTriggers}>
        <Trigger itemId="a" render={<button aria-label="Item A" />} />
        <Trigger itemId="b" render={<button aria-label="Item B" />} />
        <Viewer label="Photo viewer">
          <Media />
        </Viewer>
      </Root>,
    );
    const triggerA = screen.getByRole('button', { name: 'Item A' });
    const triggerB = screen.getByRole('button', { name: 'Item B' });
    Object.defineProperty(triggerA, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });
    Object.defineProperty(triggerB, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(300, 300, 40, 40),
    });

    fireEvent.click(triggerA);
    expect(Element.prototype.animate).toHaveBeenCalledTimes(1);
    expect(dialogPhase(container)).toBe('aperture');

    fireEvent.click(triggerB);
    // paging to a different item while already open never queues a second FLIP.
    expect(Element.prototype.animate).toHaveBeenCalledTimes(1);
  });
});

describe('FLIP on controlled/prop-driven open', () => {
  it('a registered anchor rides the FLIP fallback and settles to gaze', () => {
    const { container, rerender } = render(<Gallery open={false} />);
    const anchor = trigger(container);
    Object.defineProperty(anchor, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });

    rerender(<Gallery open={true} />);
    expect(dialog(container).open).toBe(true);
    expect(dialogPhase(container)).toBe('aperture');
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
    expect(dialogPhase(container)).toBe('gaze');
  });

  it('a Trigger click under controlled mode still rides openItem, not a second render-phase flip (regression)', () => {
    function Controlled() {
      const [open, setOpen] = useState(false);
      return <Gallery open={open} onOpenChange={setOpen} />;
    }
    const { container } = render(<Controlled />);
    const anchor = trigger(container);
    Object.defineProperty(anchor, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });

    fireEvent.click(anchor);
    // exactly one FLIP: openItem's own, not a second one from the render-phase branch.
    expect(Element.prototype.animate).toHaveBeenCalledTimes(1);
    expect(dialogPhase(container)).toBe('aperture');
  });
});

describe('prefers-reduced-motion', () => {
  const withReducedMotion = () => {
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
    return () => {
      globalThis.matchMedia = original;
    };
  };

  it('Trigger-driven open: no animate, instant settle to gaze', () => {
    const restore = withReducedMotion();
    const { container } = render(<Gallery />);
    const anchor = trigger(container);
    Object.defineProperty(anchor, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });

    fireEvent.click(anchor);
    expect(Element.prototype.animate).not.toHaveBeenCalled();
    expect(dialogPhase(container)).toBe('gaze');
    expect(dialog(container).open).toBe(true);

    restore();
  });

  it('controlled open: no animate, instant settle to gaze', () => {
    const restore = withReducedMotion();
    const { container, rerender } = render(<Gallery open={false} />);
    const anchor = trigger(container);
    Object.defineProperty(anchor, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });

    rerender(<Gallery open={true} />);
    expect(Element.prototype.animate).not.toHaveBeenCalled();
    expect(dialogPhase(container)).toBe('gaze');

    restore();
  });
});

describe('no registered anchor', () => {
  it('Trigger-driven: no Trigger rendered at all -> no animate, instant settle to gaze', () => {
    const { container } = render(<Gallery showTriggerA={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'probe-open-0' }));
    expect(Element.prototype.animate).not.toHaveBeenCalled();
    expect(dialogPhase(container)).toBe('gaze');
    expect(dialog(container).open).toBe(true);
  });

  it('controlled: no animate, instant settle to gaze', () => {
    const { container, rerender } = render(<Gallery showTriggerA={false} open={false} />);
    rerender(<Gallery showTriggerA={false} open={true} />);
    expect(Element.prototype.animate).not.toHaveBeenCalled();
    expect(dialogPhase(container)).toBe('gaze');
  });
});

describe('interruption', () => {
  it('rapid open then close mid-morph cancels the live animation cleanly, no dangling state', () => {
    const cancel = vi.fn<() => void>();
    Element.prototype.animate = vi.fn<() => Animation>(
      () => ({ onfinish: null, cancel }) as unknown as Animation,
    );

    const { container } = render(<Gallery />);
    const anchor = trigger(container);
    Object.defineProperty(anchor, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });

    fireEvent.click(anchor);
    expect(dialogPhase(container)).toBe('aperture');
    expect(Element.prototype.animate).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(dialog(container).open).toBe(false);

    // reopening right after must not throw, and must ride a fresh FLIP.
    expect(() => fireEvent.click(anchor)).not.toThrow();
    expect(Element.prototype.animate).toHaveBeenCalledTimes(2);
    expect(dialogPhase(container)).toBe('aperture');
  });

  it('rapid controlled open then close mid-morph cleans up, and reopening rides a fresh FLIP', () => {
    const { container, rerender } = render(<Gallery open={false} />);
    const anchor = trigger(container);
    Object.defineProperty(anchor, 'getBoundingClientRect', {
      configurable: true,
      value: () => rect(100, 50, 40, 40),
    });

    rerender(<Gallery open={true} />);
    expect(dialogPhase(container)).toBe('aperture');

    expect(() => rerender(<Gallery open={false} />)).not.toThrow();
    expect(dialog(container).open).toBe(false);

    expect(() => rerender(<Gallery open={true} />)).not.toThrow();
    expect(dialogPhase(container)).toBe('aperture');
    expect(Element.prototype.animate).toHaveBeenCalledTimes(2);
  });
});
