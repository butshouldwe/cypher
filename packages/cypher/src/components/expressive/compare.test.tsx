// TODO(token): allow 44px — fixture and contract values have no semantic token equivalent.
import { fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Compare } from './compare';

const setup = (props: Partial<Parameters<typeof Compare>[0]> = {}) => {
  const onValueChange = vi.fn();
  const { container } = render(
    <Compare
      before={<div>before side</div>}
      after={<div>after side</div>}
      onValueChange={onValueChange}
      {...props}
    />,
  );
  const root = container.firstElementChild as HTMLElement;
  root.getBoundingClientRect = vi.fn(
    () => ({ left: 0, top: 0, width: 400, height: 200 }) as DOMRect,
  );
  return { root, onValueChange, slider: screen.getByRole('slider') };
};

describe('Compare', () => {
  it('is a horizontal slider with both sides and the tags in the DOM', () => {
    const { slider } = setup();
    expect(slider.getAttribute('aria-valuenow')).toBe('50');
    expect(slider.getAttribute('aria-valuemin')).toBe('0');
    expect(slider.getAttribute('aria-valuemax')).toBe('100');
    expect(slider.getAttribute('aria-orientation')).toBe('horizontal');
    expect(screen.getByText('before side')).toBeDefined();
    expect(screen.getByText('after side')).toBeDefined();
    expect(screen.getByText('Before')).toBeDefined();
    expect(screen.getByText('After')).toBeDefined();
  });

  it('drag scrubs the divider through --cmp without re-rendering content', () => {
    const { root, onValueChange } = setup();
    fireEvent.pointerDown(root, { clientX: 100, clientY: 50 });
    expect(root.style.getPropertyValue('--cmp')).toBe('25%');
    fireEvent.pointerMove(root, { clientX: 300, clientY: 50 });
    expect(root.style.getPropertyValue('--cmp')).toBe('75%');
    fireEvent.pointerUp(root);
    fireEvent.pointerMove(root, { clientX: 40, clientY: 50 }); // not dragging anymore
    expect(root.style.getPropertyValue('--cmp')).toBe('75%');
    expect(onValueChange).toHaveBeenLastCalledWith(75);
  });

  it('pointer drag past either edge clamps to 0 and 100', () => {
    const { root } = setup();
    fireEvent.pointerDown(root, { clientX: 600, clientY: 50 }); // past the right edge
    expect(root.style.getPropertyValue('--cmp')).toBe('100%');
    fireEvent.pointerMove(root, { clientX: -80, clientY: 50 }); // past the left edge
    expect(root.style.getPropertyValue('--cmp')).toBe('0%');
  });

  it('ignores extra touch points mid-drag so a second finger cannot yank the divider', () => {
    const { root } = setup();
    fireEvent.pointerDown(root, { clientX: 100, clientY: 50, pointerId: 1 }); // owns the drag at 25%
    expect(root.style.getPropertyValue('--cmp')).toBe('25%');
    // A second finger presses elsewhere: ignored, the divider holds.
    fireEvent.pointerDown(root, { clientX: 380, clientY: 50, pointerId: 2 });
    expect(root.style.getPropertyValue('--cmp')).toBe('25%');
    // The owning pointer still scrubs.
    fireEvent.pointerMove(root, { clientX: 200, clientY: 50, pointerId: 1 });
    expect(root.style.getPropertyValue('--cmp')).toBe('50%');
    // The second finger moving is ignored too.
    fireEvent.pointerMove(root, { clientX: 380, clientY: 50, pointerId: 2 });
    expect(root.style.getPropertyValue('--cmp')).toBe('50%');
  });

  it('keyboard drives it: arrows step, Shift multiplies, Home/End jump, clamped', () => {
    const { slider } = setup({ defaultValue: 50 });
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider.getAttribute('aria-valuenow')).toBe('52');
    fireEvent.keyDown(slider, { key: 'ArrowLeft', shiftKey: true });
    expect(slider.getAttribute('aria-valuenow')).toBe('42');
    fireEvent.keyDown(slider, { key: 'ArrowUp' });
    expect(slider.getAttribute('aria-valuenow')).toBe('44');
    fireEvent.keyDown(slider, { key: 'End' });
    expect(slider.getAttribute('aria-valuenow')).toBe('100');
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider.getAttribute('aria-valuenow')).toBe('100');
    fireEvent.keyDown(slider, { key: 'Home' });
    expect(slider.getAttribute('aria-valuenow')).toBe('0');
    fireEvent.keyDown(slider, { key: 'ArrowDown' });
    expect(slider.getAttribute('aria-valuenow')).toBe('0');
  });

  it('fires onValueChange once per keyboard event in StrictMode', () => {
    const onValueChange = vi.fn();
    render(
      <StrictMode>
        <Compare before="before" after="after" onValueChange={onValueChange} />
      </StrictMode>,
    );
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'ArrowRight' });
    expect(onValueChange).toHaveBeenCalledOnce();
    expect(onValueChange).toHaveBeenCalledWith(52);
  });

  it('describes the position in plain language', () => {
    const { slider } = setup({ beforeLabel: 'Can we', afterLabel: 'Should we', defaultValue: 30 });
    expect(slider.getAttribute('aria-valuetext')).toBe('30% can we');
  });

  it('labels are optional: labels={false} drops the tags but keeps the spoken context', () => {
    const { slider } = setup({ labels: false, beforeLabel: 'Can we', defaultValue: 40 });
    expect(screen.queryByText('Can we')).toBeNull();
    expect(screen.queryByText('After')).toBeNull();
    expect(slider.getAttribute('aria-valuetext')).toBe('40% can we');
  });

  it('is drag-ready on touch and keyboard: pan-y root, 44px grip, a focus ring', () => {
    const { root, slider } = setup();
    // Horizontal drag scrubs; vertical swipe still scrolls the page past it.
    expect(root.className).toContain('touch-pan-y');
    // 44px (size-11) hit area for a thumb on a phone; the grip is not scrollable.
    expect(slider.className).toContain('size-11');
    expect(slider.className).toContain('touch-none');
    // Keyboard focus surfaces the theme's ring layered over the rest elevation.
    expect(slider.className).toContain(
      'focus-visible:[box-shadow:var(--cy-focus-ring),var(--cy-shadow-raised)]',
    );
  });

  it('survives a zero-width box without emitting NaN', () => {
    const { root, onValueChange } = setup();
    root.getBoundingClientRect = vi.fn(() => ({ left: 0, top: 0, width: 0, height: 0 }) as DOMRect);
    fireEvent.pointerDown(root, { clientX: 100, clientY: 50 });
    expect(root.style.getPropertyValue('--cmp')).toBe('50%');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('renders on the server with both sides present', () => {
    const html = renderToStaticMarkup(
      <Compare before={<div>server before</div>} after={<div>server after</div>} />,
    );
    expect(html).toContain('server before');
    expect(html).toContain('server after');
    expect(html).toContain('role="slider"');
  });
});
