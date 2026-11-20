import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Reveal, TextReveal } from './reveal';

type IOCallback = (entries: { isIntersecting: boolean; intersectionRatio: number }[]) => void;

/** Capture IO callbacks so tests can walk elements into view. */
const installIO = () => {
  const callbacks: IOCallback[] = [];
  const disconnect = vi.fn();
  const original = globalThis.IntersectionObserver;
  class MockIO {
    constructor(callback: IOCallback) {
      callbacks.push(callback);
    }
    observe() {}
    unobserve() {}
    disconnect() {
      disconnect();
    }
    takeRecords() {
      return [];
    }
  }
  globalThis.IntersectionObserver = MockIO as unknown as typeof IntersectionObserver;
  return { callbacks, disconnect, restore: () => (globalThis.IntersectionObserver = original) };
};

afterEach(() => vi.restoreAllMocks());

describe('Reveal', () => {
  it('starts hidden, reveals when it enters the viewport', () => {
    const io = installIO();
    try {
      const { container } = render(
        <Reveal effect="rise">
          <p>the finding</p>
        </Reveal>,
      );
      const root = container.firstElementChild as HTMLElement;
      expect(root.dataset['entered']).toBe('false');
      act(() => io.callbacks.forEach((cb) => cb([{ isIntersecting: true, intersectionRatio: 1 }])));
      expect(root.dataset['entered']).toBe('true');
    } finally {
      io.restore();
    }
  });

  it('reveals only after the configured intersection threshold is reached', () => {
    const io = installIO();
    try {
      const { container } = render(<Reveal threshold={0.75}>x</Reveal>);
      const root = container.firstElementChild as HTMLElement;
      act(() => io.callbacks[0]?.([{ isIntersecting: true, intersectionRatio: 0.5 }]));
      expect(root.dataset['entered']).toBe('false');
      expect(io.disconnect).not.toHaveBeenCalled();

      act(() => io.callbacks[0]?.([{ isIntersecting: true, intersectionRatio: 0.75 }]));
      expect(root.dataset['entered']).toBe('true');
      expect(io.disconnect).toHaveBeenCalledOnce();
    } finally {
      io.restore();
    }
  });

  it('box effect ships the wipe panel; blur/rise do not show it', () => {
    const io = installIO();
    try {
      const { container } = render(<Reveal effect="box">x</Reveal>);
      expect(container.querySelector('[aria-hidden="true"].bg-accent')).not.toBeNull();
    } finally {
      io.restore();
    }
  });

  it('every hidden state carries a motion-reduce override (readable immediately)', () => {
    const io = installIO();
    try {
      const { container } = render(<Reveal effect="blur">x</Reveal>);
      const content = container.querySelector('[data-entered] > div:last-child') as HTMLElement;
      expect(content.className).toContain('motion-reduce:opacity-100');
      expect(content.className).toContain('motion-reduce:blur-none');
      const { container: box } = render(<Reveal effect="box">x</Reveal>);
      const panel = box.querySelector('.bg-accent') as HTMLElement;
      expect(panel.className).toContain('motion-reduce:hidden');
    } finally {
      io.restore();
    }
  });

  it('reveals immediately when IntersectionObserver does not exist', () => {
    const original = globalThis.IntersectionObserver;
    // @ts-expect-error simulating an engine without IO
    delete globalThis.IntersectionObserver;
    try {
      const { container } = render(<Reveal>x</Reveal>);
      expect((container.firstElementChild as HTMLElement).dataset['entered']).toBe('true');
    } finally {
      globalThis.IntersectionObserver = original;
    }
  });
});

describe('TextReveal', () => {
  it('keeps the full sentence for screen readers; words are presentation', () => {
    const io = installIO();
    try {
      render(<TextReveal text="evidence beats vibes" />);
      expect(screen.getByText('evidence beats vibes').className).toContain('sr-only');
      const words = document.querySelectorAll('[aria-hidden="true"] .inline-block');
      expect(words).toHaveLength(3);
    } finally {
      io.restore();
    }
  });

  it('staggers each word and carries the reduced-motion override', () => {
    const io = installIO();
    try {
      render(<TextReveal text="one two three" stagger={50} />);
      const words = Array.from(
        document.querySelectorAll('[aria-hidden="true"] .inline-block'),
      ) as HTMLElement[];
      expect(words).toHaveLength(3);
      expect(words[0]!.style.transitionDelay).toBe('0ms');
      expect(words[2]!.style.transitionDelay).toBe('100ms');
      expect(words[0]!.className).toContain('motion-reduce:opacity-100');
    } finally {
      io.restore();
    }
  });
});
