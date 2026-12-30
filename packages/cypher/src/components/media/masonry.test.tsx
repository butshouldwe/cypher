import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Masonry, masonrySpan, MASONRY_ROW_PX } from './masonry';

let fire: (() => void) | undefined;
const observed: Element[] = [];

class ManualResizeObserver {
  constructor(callback: ResizeObserverCallback) {
    fire = () => callback([], this as unknown as ResizeObserver);
  }
  observe(element: Element) {
    observed.push(element);
  }
  unobserve(element: Element) {
    const index = observed.indexOf(element);
    if (index !== -1) observed.splice(index, 1);
  }
  disconnect() {
    observed.length = 0;
  }
}

beforeEach(() => {
  observed.length = 0;
  fire = undefined;
  vi.stubGlobal('ResizeObserver', ManualResizeObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const setHeight = (element: Element, height: number) => {
  Object.defineProperty(element, 'getBoundingClientRect', {
    configurable: true,
    value: () => ({ height }) as DOMRect,
  });
};

describe('masonrySpan', () => {
  it('covers the item height plus the gap in row units', () => {
    expect(masonrySpan(300, 12)).toBe(Math.ceil(312 / MASONRY_ROW_PX));
    expect(masonrySpan(1, 0)).toBe(1);
    expect(masonrySpan(0, 0)).toBe(1); // never collapses to zero rows
  });
});

describe('Masonry', () => {
  it('runs a forwarded callback ref cleanup when the container detaches', () => {
    const cleanup = vi.fn<() => void>();
    const forwardedRef = vi.fn<(_node: HTMLDivElement | null) => () => void>(() => cleanup);
    const { unmount } = render(
      <Masonry ref={forwardedRef}>
        <div>item</div>
      </Masonry>,
    );

    expect(forwardedRef).toHaveBeenCalledWith(expect.any(HTMLDivElement));
    unmount();
    expect(cleanup).toHaveBeenCalledTimes(1);
  });

  it('DOM order = reading order = tab order: children stay in source order', () => {
    const { container } = render(
      <Masonry>
        <p>alpha</p>
        <p>beta</p>
        <p>gamma</p>
      </Masonry>,
    );
    expect(container.textContent).toBe('alphabetagamma');
    const wrappers = container.querySelectorAll('[data-masonry-item]');
    expect(wrappers.length).toBe(3);
  });

  it('keeps the v1 prop surface: columnWidth and gap become the layout vars', () => {
    const { container } = render(
      <Masonry columnWidth="12rem" gap="1rem">
        <p>a</p>
      </Masonry>,
    );
    const root = container.firstElementChild as HTMLElement;
    expect(root.style.getPropertyValue('--masonry-col')).toBe('12rem');
    expect(root.style.getPropertyValue('--masonry-gap')).toBe('1rem');
    expect(root.style.gridAutoRows).toBe(`${MASONRY_ROW_PX}px`);
  });

  it('observes the container and every item, and spans follow measured heights', () => {
    const { container } = render(
      <Masonry>
        <div>tall</div>
        <div>short</div>
      </Masonry>,
    );
    const root = container.firstElementChild as HTMLElement;
    const wrappers = [...root.querySelectorAll('[data-masonry-item]')] as HTMLElement[];
    expect(observed).toContain(root);
    expect(observed.length).toBe(3); // container + two items
    setHeight(wrappers[0]!.firstElementChild!, 300);
    setHeight(wrappers[1]!.firstElementChild!, 120);
    act(() => fire?.());
    expect(wrappers[0]!.style.gridRowEnd).toBe(`span ${masonrySpan(300, 0)}`);
    expect(wrappers[1]!.style.gridRowEnd).toBe(`span ${masonrySpan(120, 0)}`);
  });

  it('leaves spans alone while heights are unknown (no jank before layout)', () => {
    const { container } = render(
      <Masonry>
        <div>a</div>
      </Masonry>,
    );
    const wrapper = container.querySelector('[data-masonry-item]') as HTMLElement;
    act(() => fire?.());
    expect(wrapper.style.gridRowEnd).toBe('');
  });
});

const content = () => (
  <Masonry>
    <p>first</p>
    <p>second</p>
  </Masonry>
);

it('measures every item before writing spans and reuses observations on rerender', () => {
  const { container, rerender } = render(content());
  const [first, second] = container.querySelectorAll('p');
  setHeight(first!, 100);
  const wrapper = first!.parentElement!;
  let duringRead = '';
  second!.getBoundingClientRect = () => {
    duringRead = wrapper.style.gridRowEnd;
    return new DOMRect(0, 0, 80, 90);
  };
  act(() => fire?.());
  expect(duringRead).toBe('');
  expect(wrapper.style.gridRowEnd).toBe(`span ${masonrySpan(100, 0)}`);
  const resize = fire;
  rerender(content());
  expect(fire).toBe(resize);
  expect(observed).toHaveLength(3);
});
it('follows a replacement item inside the same wrapper', async () => {
  const { container, rerender } = render(
    <Masonry>
      <p>first</p>
    </Masonry>,
  );
  const original = container.querySelector('p');
  rerender(
    <Masonry>
      <section>second</section>
    </Masonry>,
  );
  await Promise.resolve();
  expect(observed).not.toContain(original);
  expect(observed).toContain(container.querySelector('section'));
});
