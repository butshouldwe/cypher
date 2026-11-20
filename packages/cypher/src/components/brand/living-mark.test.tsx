// TODO(token): allow 96px — fixture and contract values have no semantic token equivalent.
import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LivingMark } from './living-mark';

describe('LivingMark', () => {
  it('draws the addressable anatomy: track, fill, sweep, dot, halo', () => {
    const { container } = render(<LivingMark />);
    for (const layer of ['track', 'fill', 'sweep'] as const) {
      const path = container.querySelector(`path.cy-mark-${layer}`);
      expect(path).not.toBeNull();
      // pathLength normalizes every effect's dash math to 0-1
      expect(path?.getAttribute('pathLength')).toBe('1');
    }
    expect(container.querySelector('circle.cy-mark-dot')).not.toBeNull();
    expect(container.querySelector('circle.cy-mark-halo')).not.toBeNull();
  });

  it('recentres the dot and halo low in the box so the mark reads optically centered', () => {
    const { container } = render(<LivingMark />);
    for (const layer of ['dot', 'halo'] as const) {
      const c = container.querySelector(`circle.cy-mark-${layer}`);
      expect(c?.getAttribute('cx')).toBe('50');
      expect(c?.getAttribute('cy')).toBe('128');
      expect(c?.getAttribute('r')).toBe('10.5');
    }
  });

  it('drives motion through CSS only: no inline animation, so reduced-motion styling fully governs', () => {
    const { container } = render(<LivingMark />);
    const svg = container.querySelector('svg') as SVGSVGElement;
    // Every animation lives in styles.css behind a prefers-reduced-motion
    // guard; the component ships geometry plus channel wiring, nothing inline.
    expect(svg.getAttribute('style') ?? '').not.toMatch(/animation/i);
    // The composed static pose needs its full anatomy present for CSS to pose.
    expect(container.querySelectorAll('svg > *').length).toBe(5);
  });

  it('is a mark, not a control: aria-hidden by default', () => {
    const { container } = render(<LivingMark />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.getAttribute('role')).toBeNull();
  });

  it('interactive drops aria-hidden and takes the img role', () => {
    const { container } = render(<LivingMark interactive aria-label="butshouldwe?" />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBeNull();
    expect(svg?.getAttribute('role')).toBe('img');
  });

  it('interactive with no name falls back to the brand "?" and warns in dev', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(<LivingMark interactive />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('role')).toBe('img');
    expect(svg?.getAttribute('aria-label')).toBe('?');
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it('a provided aria-label wins and silences the warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<LivingMark interactive aria-label="butshouldwe?" />);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('background is a decorative, high-impact ambient mark, never a control', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { container } = render(<LivingMark background interactive />);
    const svg = container.querySelector('svg') as SVGSVGElement;
    expect(svg.dataset['variant']).toBe('background');
    // background wins over interactive: decorative, no role, no name needed
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('role')).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    // defaults to the large ambient size
    expect(svg.style.getPropertyValue('--cy-mark-size')).toBe('80vmin');
    warn.mockRestore();
  });

  it('size feeds --cy-mark-size; numbers become px', () => {
    const { container } = render(<LivingMark size={96} />);
    const svg = container.querySelector('svg') as SVGSVGElement;
    expect(svg.style.getPropertyValue('--cy-mark-size')).toBe('96px');
  });

  it('presence channel wires --cy-mark-progress to page focus', () => {
    const { container } = render(<LivingMark channel="presence" />);
    const svg = container.querySelector('svg') as SVGSVGElement;
    expect(svg.dataset['channel']).toBe('presence');
    expect(svg.style.getPropertyValue('--cy-mark-progress')).toBe('var(--live-page-focused, 1)');
  });

  it('scroll channel leaves progress to the CSS scroll timeline', () => {
    const { container } = render(<LivingMark channel="scroll" />);
    const svg = container.querySelector('svg') as SVGSVGElement;
    expect(svg.dataset['channel']).toBe('scroll');
    expect(svg.style.getPropertyValue('--cy-mark-progress')).toBe('');
  });
});
