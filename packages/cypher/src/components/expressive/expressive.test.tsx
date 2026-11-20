// TODO(token): allow 50px — fixture and contract values have no semantic token equivalent.
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AnimatedCounter } from './animated-counter';
import { BloomMenu } from './bloom-menu';
import { DecryptedText } from './decrypted-text';
import { BorderBeam } from './border-beam';
import { HeroCanvas } from './hero-canvas';
import { InteractiveGrid } from './interactive-grid';
import { Marquee } from './marquee';
import { ParallaxSection } from './parallax-section';
import { SlotText } from './slot-text';
import { SpotlightCard } from './spotlight-card';

describe('BorderBeam', () => {
  it('renders the traveling beam and a resting border', () => {
    const { container } = render(<BorderBeam>x</BorderBeam>);
    // the SVG comet hides under reduced motion; a printed border stays
    expect(container.querySelector('svg.motion-reduce\\:hidden')).not.toBeNull();
    expect(container.innerHTML).toContain('border-line-strong');
  });
});

describe('AnimatedCounter', () => {
  it('always announces the final value', () => {
    render(<AnimatedCounter value={1234} />);
    expect(screen.getAllByText('1,234').length).toBeGreaterThanOrEqual(1);
  });
});

describe('SlotText', () => {
  it('renders the first phrase and hides churn from readers', () => {
    const { container } = render(<SlotText phrases={['ship it?', 'bench it?']} />);
    expect(container.querySelector('[aria-hidden="true"]')?.textContent).toBe('ship it?');
    expect(container.querySelector('.sr-only')).not.toBeNull();
  });
});

describe('Marquee', () => {
  it('duplicates content once, hidden from readers', () => {
    const { container } = render(
      <Marquee>
        <span>evidence beats vibes</span>
      </Marquee>,
    );
    const copies = screen.getAllByText('evidence beats vibes');
    expect(copies).toHaveLength(2);
    expect(copies[1]!.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(container.innerHTML).toContain('motion-reduce:animate-none');
  });
});

describe('SpotlightCard', () => {
  it('tracks the pointer into CSS variables', () => {
    render(<SpotlightCard data-testid="spot">x</SpotlightCard>);
    const card = screen.getByTestId('spot');
    card.getBoundingClientRect = vi.fn<() => DOMRect>(
      () => ({ left: 10, top: 10, width: 100, height: 100 }) as DOMRect,
    );
    fireEvent.pointerMove(card, { clientX: 60, clientY: 40 });
    expect(card.style.getPropertyValue('--spot-x')).toBe('50px');
    expect(card.style.getPropertyValue('--spot-on')).toBe('1');
    fireEvent.pointerLeave(card);
    expect(card.style.getPropertyValue('--spot-on')).toBe('0');
  });
});

describe('BloomMenu', () => {
  it('blooms items into the tab order only when open', () => {
    render(<BloomMenu items={[{ id: 'a', label: 'Annotate', icon: '✎' }]} />);
    const item = screen.getByTitle('Annotate');
    expect(item.tabIndex).toBe(-1);
    fireEvent.click(screen.getByRole('button', { name: 'Actions' }));
    expect(item.tabIndex).toBe(0);
  });
});

describe('DecryptedText', () => {
  it('keeps the true text in the DOM for a11y even mid-scramble', () => {
    const { container } = render(<DecryptedText text="hello world" trigger="mount" />);
    expect(container.querySelector('.sr-only')?.textContent).toBe('hello world');
  });
});

describe('ParallaxSection', () => {
  it('gates the backdrop behind motion-safe scroll timelines and hides it from readers', () => {
    const { container } = render(
      <ParallaxSection backdrop={<div>bg</div>} depth={0.5}>
        <p>copy</p>
      </ParallaxSection>,
    );
    const section = container.firstElementChild as HTMLElement;
    expect(section.style.getPropertyValue('--parallax-depth')).toBe('0.5');
    const backdrop = container.querySelector('[aria-hidden="true"]')!;
    expect(backdrop.className).toContain('motion-safe:animate-[cy-parallax_linear_both]');
    expect(screen.getByText('copy')).toBeDefined();
  });
});

describe('InteractiveGrid', () => {
  it('is a decorative canvas that merges classes and survives jsdom (no 2d context)', () => {
    const { container } = render(<InteractiveGrid className="h-40" />);
    const canvas = container.querySelector('canvas')!;
    expect(canvas.getAttribute('aria-hidden')).toBe('true');
    expect(canvas.className).toContain('h-40');
  });
});

describe('HeroCanvas', () => {
  it('hands draw the canvas with the reduced-motion verdict and runs cleanups', () => {
    const onCleanupSpy = vi.fn<() => void>();
    let received: { canvas: HTMLCanvasElement; reducedMotion: boolean } | null = null;
    const draw = ({
      canvas,
      reducedMotion,
      onCleanup,
    }: {
      canvas: HTMLCanvasElement;
      reducedMotion: boolean;
      onCleanup: (fn: () => void) => void;
    }) => {
      received = { canvas, reducedMotion };
      onCleanup(onCleanupSpy);
    };
    const { unmount } = render(<HeroCanvas draw={draw} />);
    expect(received!.canvas.tagName).toBe('CANVAS');
    expect(received!.reducedMotion).toBe(false);
    unmount();
    expect(onCleanupSpy).toHaveBeenCalled();
  });
  it('renders the honest fallback when no draw is given', () => {
    render(<HeroCanvas fallback={<p>static hero</p>} />);
    expect(screen.getByText('static hero')).toBeDefined();
  });
});
