// TODO(token): allow 44px — fixture and contract values have no semantic token equivalent.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SwipeStage } from './swipe-stage';

const stages = ['one', 'two', 'three'].map((name) => <div key={name}>{name}</div>);

describe('SwipeStage', () => {
  it('names the pager and each stage; the scroller is focusable', () => {
    render(<SwipeStage label="The argument">{stages}</SwipeStage>);
    const scroller = screen.getByRole('group', { name: 'The argument' });
    expect(scroller.getAttribute('tabindex')).toBe('0');
    expect(scroller.getAttribute('aria-roledescription')).toBe('paged stages');
    expect(screen.getByLabelText('Stage 1 of 3')).toBeDefined();
    expect(screen.getByRole('navigation', { name: 'The argument navigation' })).toBeDefined();
  });

  it('keyboard pages through stages and reports the index', () => {
    const onIndexChange = vi.fn();
    render(<SwipeStage onIndexChange={onIndexChange}>{stages}</SwipeStage>);
    const scroller = screen.getByRole('group', { name: 'Stages' });
    fireEvent.keyDown(scroller, { key: 'ArrowDown' });
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    fireEvent.keyDown(scroller, { key: 'End' });
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    fireEvent.keyDown(scroller, { key: 'PageDown' }); // clamped
    fireEvent.keyDown(scroller, { key: 'Home' });
    expect(onIndexChange).toHaveBeenLastCalledWith(0);
    expect(onIndexChange).toHaveBeenCalledTimes(3);
  });

  it('pages only from unhandled key events on the scroller itself', () => {
    const onIndexChange = vi.fn<(index: number) => void>();
    render(
      <SwipeStage onIndexChange={onIndexChange}>
        <input aria-label="Stage editor" />
        <button type="button">Stage action</button>
        <div>plain stage</div>
      </SwipeStage>,
    );
    const scroller = screen.getByRole('group', { name: 'Stages' });

    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Stage editor' }), { key: 'ArrowDown' });
    fireEvent.keyDown(screen.getByRole('button', { name: 'Stage action' }), { key: 'End' });
    const prevented = new KeyboardEvent('keydown', {
      key: 'ArrowDown',
      bubbles: true,
      cancelable: true,
    });
    prevented.preventDefault();
    fireEvent(scroller, prevented);

    expect(onIndexChange).not.toHaveBeenCalled();
    fireEvent.keyDown(scroller, { key: 'ArrowDown' });
    expect(onIndexChange).toHaveBeenCalledWith(1);
  });

  it('dot rail jumps and marks the active stage', () => {
    render(<SwipeStage>{stages}</SwipeStage>);
    fireEvent.click(screen.getByRole('button', { name: 'Go to stage 3' }));
    expect(screen.getByRole('button', { name: 'Go to stage 3' }).getAttribute('aria-current')).toBe(
      'true',
    );
  });

  it('reduced motion lands instantly (behavior auto)', () => {
    const originalMatchMedia = globalThis.matchMedia;
    globalThis.matchMedia = ((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    })) as unknown as typeof matchMedia;
    try {
      render(<SwipeStage>{stages}</SwipeStage>);
      const scroller = screen.getByRole('group', { name: 'Stages' });
      const scrollTo = vi.fn();
      (scroller as HTMLElement & { scrollTo: typeof scrollTo }).scrollTo = scrollTo;
      fireEvent.keyDown(scroller, { key: 'ArrowDown' });
      expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'auto' }));
      // and the scroller class carries the CSS-side fallback
      expect(scroller.className).toContain('motion-reduce:scroll-auto');
    } finally {
      globalThis.matchMedia = originalMatchMedia;
    }
  });

  it('native scroll (touch flick / wheel) syncs the active index and dot', () => {
    const raf = globalThis.requestAnimationFrame;
    const caf = globalThis.cancelAnimationFrame;
    globalThis.requestAnimationFrame = ((cb: FrameRequestCallback) => {
      cb(0);
      return 0;
    }) as typeof requestAnimationFrame;
    globalThis.cancelAnimationFrame = (() => {}) as typeof cancelAnimationFrame;
    try {
      const onIndexChange = vi.fn();
      render(<SwipeStage onIndexChange={onIndexChange}>{stages}</SwipeStage>);
      const scroller = screen.getByRole('group', { name: 'Stages' });
      Object.defineProperty(scroller, 'clientHeight', { value: 800, configurable: true });
      Object.defineProperty(scroller, 'scrollTop', { value: 1600, configurable: true }); // third stage
      fireEvent.scroll(scroller);
      expect(onIndexChange).toHaveBeenLastCalledWith(2);
      expect(
        screen.getByRole('button', { name: 'Go to stage 3' }).getAttribute('aria-current'),
      ).toBe('true');
    } finally {
      globalThis.requestAnimationFrame = raf;
      globalThis.cancelAnimationFrame = caf;
    }
  });

  it('announces the active stage to assistive tech (aria-live status)', () => {
    render(<SwipeStage>{stages}</SwipeStage>);
    const scroller = screen.getByRole('group', { name: 'Stages' });
    const status = screen.getByRole('status');
    expect(status.textContent).toBe('Stage 1 of 3');
    fireEvent.keyDown(scroller, { key: 'End' });
    expect(status.textContent).toBe('Stage 3 of 3');
  });

  it('gives each dot a 44px (size-11) touch target', () => {
    render(<SwipeStage>{stages}</SwipeStage>);
    expect(screen.getByRole('button', { name: 'Go to stage 1' }).className).toContain('size-11');
  });

  it('removes its scroll listener on unmount', () => {
    const { unmount } = render(<SwipeStage>{stages}</SwipeStage>);
    const scroller = screen.getByRole('group', { name: 'Stages' });
    const remove = vi.spyOn(scroller, 'removeEventListener');
    unmount();
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function));
  });
});
