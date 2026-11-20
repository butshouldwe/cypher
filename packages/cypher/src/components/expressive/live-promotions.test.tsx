import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { NetworkBadge } from '../ui/network-badge';
import { ScrollProgress } from '../ui/scroll-progress';
import { TruncationTooltip } from '../ui/truncation-tooltip';
import { PaletteFromImage } from './palette-from-image';
import { VelocityText } from './velocity-text';

describe('ScrollProgress', () => {
  it('is decorative and rides the guarded scroll() timeline class', () => {
    const { container } = render(<ScrollProgress />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('.cy-scroll-progress')).not.toBeNull();
  });
});

describe('VelocityText', () => {
  it('skews on the live scroll-velocity var, gated by --cy-motion', () => {
    const { container } = render(<VelocityText text="lean" maxSkew={10} />);
    const span = container.firstElementChild as HTMLElement;
    expect(span.textContent).toBe('lean');
    expect(span.className).toContain('var(--live-scroll-velocity,0)');
    expect(span.className).toContain('var(--cy-motion,1)');
    expect(span.style.getPropertyValue('--vt-max-skew')).toBe('10deg');
  });
});

describe('NetworkBadge', () => {
  afterEach(() => {
    delete (navigator as Navigator & { connection?: unknown }).connection;
  });

  it('lights bars from the net-type var and dims when offline', () => {
    // Network Information API stubbed present — see network-badge.test.tsx
    // for the honest-absence (unknown) path this component also ships.
    Object.defineProperty(navigator, 'connection', {
      value: {
        effectiveType: '4g',
        downlink: 10,
        rtt: 50,
        saveData: false,
        addEventListener() {},
        removeEventListener() {},
      },
      configurable: true,
    });
    const { container } = render(<NetworkBadge />);
    const badge = container.firstElementChild as HTMLElement;
    expect(badge.getAttribute('role')).toBe('status');
    expect(badge.className).toContain('var(--live-online,1)');
    const bars = badge.querySelectorAll('[aria-hidden="true"] > span');
    expect(bars).toHaveLength(4);
    expect((bars[2] as HTMLElement).style.opacity).toContain('var(--live-net-type, 4) - 2');
  });
});

describe('TruncationTooltip', () => {
  it('keeps full text (title + content); the chip rides the truncated var', () => {
    render(<TruncationTooltip text="a very long finding" />);
    const line = screen.getByTitle('a very long finding');
    expect(line.textContent).toContain('a very long finding');
    const chip = screen.getByRole('button', { name: '…more' });
    expect(chip.className).toContain('opacity-[var(--live-truncated-x,0)]');
  });

  it('expands to the full text on activation', () => {
    render(<TruncationTooltip text="a very long finding" />);
    fireEvent.click(screen.getByRole('button', { name: '…more' }));
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('a very long finding').className).toContain('break-words');
  });
});

describe('PaletteFromImage', () => {
  it('shows the image plus five var-driven swatches with theme fallbacks', () => {
    const { container } = render(<PaletteFromImage src="x.png" alt="specimen" />);
    expect(screen.getByAltText('specimen')).toBeDefined();
    const swatches = container.querySelectorAll('[aria-hidden="true"] span > span:first-child');
    expect(swatches).toHaveLength(5);
    expect((swatches[0] as HTMLElement).style.backgroundColor).toContain('--live-img');
    expect((swatches[0] as HTMLElement).style.backgroundColor).toContain('--cy-surface-pressed');
  });
});
