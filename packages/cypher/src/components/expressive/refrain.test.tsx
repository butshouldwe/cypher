import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Refrain, type RefrainItem } from './refrain';

const ITEMS: RefrainItem[] = [
  {
    id: 'a',
    line: '45 is not 23',
    memory: { source: 'Nick Anderson', year: '1995', body: 'The jersey is not the player.' },
  },
  { id: 'b', line: 'evidence beats vibes' },
  { id: 'c', line: 'but should we?' },
];

const traversing = () => document.querySelector('.cy-refrain-line') as HTMLElement;

describe('Refrain', () => {
  afterEach(() => {
    globalThis.matchMedia = originalMatchMedia;
  });
  const originalMatchMedia = globalThis.matchMedia;

  const mockReducedMotion = (matches: boolean) => {
    globalThis.matchMedia = ((query: string) => ({
      matches: query.includes('prefers-reduced-motion') && matches,
      media: query,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    })) as unknown as typeof matchMedia;
  };

  it('renders one traversing line at a time plus a static reader copy', () => {
    render(<Refrain items={ITEMS} label="Lessons" />);
    expect(screen.getByRole('region', { name: 'Lessons' })).toBeDefined();
    expect(document.querySelectorAll('.cy-refrain-line')).toHaveLength(1);
    expect(traversing().getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByText('45 is not 23', { selector: '.sr-only' })).toBeDefined();
  });

  it('advances to the next line when a traversal completes', () => {
    render(<Refrain items={ITEMS} label="Lessons" />);
    fireEvent.animationEnd(traversing());
    expect(traversing().textContent).toBe('evidence beats vibes');
    fireEvent.animationEnd(traversing());
    fireEvent.animationEnd(traversing());
    expect(traversing().textContent).toBe('45 is not 23'); // wraps
  });

  it('the hold control pins the refrain and reveals the memory card', () => {
    render(<Refrain items={ITEMS} label="Lessons" />);
    const note = document.querySelector('[role="note"]')!;
    expect(note.getAttribute('aria-hidden')).toBe('true');
    expect(traversing().style.animationPlayState).toBe('running');
    const hold = screen.getByRole('button', { name: 'Hold the refrain' });
    fireEvent.click(hold);
    // The pause must win at inline level — a class can't beat the shorthand.
    expect(traversing().style.animationPlayState).toBe('paused');
    expect(note.getAttribute('aria-hidden')).toBe('false');
    expect(screen.getByText('The jersey is not the player.')).toBeDefined();
    expect(screen.getByText('Nick Anderson · 1995')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Resume the refrain' }));
    expect(note.getAttribute('aria-hidden')).toBe('true');
  });

  it('hover holds; leaving releases', () => {
    render(<Refrain items={ITEMS} label="Lessons" />);
    const region = screen.getByRole('region', { name: 'Lessons' });
    const note = document.querySelector('[role="note"]')!;
    fireEvent.mouseEnter(region);
    expect(note.getAttribute('aria-hidden')).toBe('false');
    fireEvent.mouseLeave(region);
    expect(note.getAttribute('aria-hidden')).toBe('true');
  });

  it('reduced motion: the line sits still and the control steps forward', () => {
    mockReducedMotion(true);
    render(<Refrain items={ITEMS} label="Lessons" />);
    expect(traversing().style.animation).toBe('');
    const next = screen.getByRole('button', { name: 'Next line' });
    fireEvent.click(next);
    expect(traversing().textContent).toBe('evidence beats vibes');
  });

  it('renders nothing for an empty rotation', () => {
    const { container } = render(<Refrain items={[]} label="Empty" />);
    expect(container.firstChild).toBeNull();
  });
});
