// TODO(token): allow 50px, 120px, 80px — fixture and contract values have no semantic token equivalent.
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Lens } from './lens';

const setup = () => {
  const { container } = render(
    <Lens zoom={2} size={100}>
      <div>fine print</div>
    </Lens>,
  );
  const root = container.firstElementChild as HTMLElement;
  root.getBoundingClientRect = vi.fn(
    () => ({ left: 0, top: 0, width: 400, height: 200 }) as DOMRect,
  );
  return { container, root };
};

describe('Lens', () => {
  it('clones content for the glass, hidden from readers', () => {
    const { container } = setup();
    const copies = Array.from(container.querySelectorAll('div')).filter(
      (node) => node.textContent === 'fine print' && node.childElementCount === 0,
    );
    expect(copies).toHaveLength(2);
    const clone = container.querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(clone.textContent).toBe('fine print');
    expect(clone.style.transform).toBe('scale(2)');
    expect(clone.style.clipPath).toContain('circle(50px');
  });

  it('holds the cloned copy inert so its content never takes focus', () => {
    const { container } = setup();
    const clone = container.querySelector('[aria-hidden="true"]') as HTMLElement;
    expect(clone.hasAttribute('inert')).toBe(true);
  });

  it('tracks a mouse into CSS vars and toggles visibility', () => {
    const { root } = setup();
    expect(root.dataset['lensActive']).toBe('false');
    fireEvent.pointerMove(root, { clientX: 120, clientY: 80, pointerType: 'mouse' });
    expect(root.style.getPropertyValue('--lens-x')).toBe('120px');
    expect(root.style.getPropertyValue('--lens-y')).toBe('80px');
    expect(root.dataset['lensActive']).toBe('true');
    fireEvent.pointerLeave(root);
    expect(root.dataset['lensActive']).toBe('false');
  });

  it('ignores touch so taps and scroll pass straight through', () => {
    const { root } = setup();
    fireEvent.pointerDown(root, { clientX: 120, clientY: 80, pointerType: 'touch' });
    fireEvent.pointerMove(root, { clientX: 140, clientY: 90, pointerType: 'touch' });
    expect(root.style.getPropertyValue('--lens-x')).toBe('');
    expect(root.dataset['lensActive']).toBe('false');
  });

  it('stays dormant until the element has layout (SSR / zero-size)', () => {
    const { container } = render(
      <Lens>
        <div>fine print</div>
      </Lens>,
    );
    const root = container.firstElementChild as HTMLElement;
    // no getBoundingClientRect mock: jsdom reports width 0, as before first layout
    fireEvent.pointerMove(root, { clientX: 40, clientY: 40, pointerType: 'mouse' });
    expect(root.style.getPropertyValue('--lens-x')).toBe('');
    expect(root.dataset['lensActive']).toBe('false');
  });

  it('drops the glass when the pointer is canceled', () => {
    const { root } = setup();
    fireEvent.pointerMove(root, { clientX: 120, clientY: 80, pointerType: 'mouse' });
    expect(root.dataset['lensActive']).toBe('true');
    fireEvent.pointerCancel(root);
    expect(root.dataset['lensActive']).toBe('false');
  });

  it('fade carries the reduced-motion override on both glass layers', () => {
    const { container } = setup();
    const layers = container.querySelectorAll('[aria-hidden="true"]');
    expect(layers).toHaveLength(2);
    layers.forEach((layer) => expect(layer.className).toContain('motion-reduce:transition-none'));
  });

  it('detaches cleanly on unmount, leaving nothing behind', () => {
    const { container, unmount } = render(
      <Lens>
        <div>fine print</div>
      </Lens>,
    );
    expect(() => unmount()).not.toThrow();
    expect(container.firstChild).toBeNull();
  });
});
