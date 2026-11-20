// TODO(token): allow 120px — fixture and contract values have no semantic token equivalent.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OrbitalAtom } from './orbital-atom';

describe('OrbitalAtom', () => {
  it('draws one orbit ring and electron per electron, plus a two-part nucleus', () => {
    const { container } = render(<OrbitalAtom electrons={3} />);
    expect(container.querySelectorAll('.cy-orbital-ring').length).toBe(3);
    expect(container.querySelectorAll('.cy-orbital-electron').length).toBe(3);
    expect(container.querySelector('.cy-orbital-aura')).not.toBeNull();
    expect(container.querySelector('.cy-orbital-nucleus')).not.toBeNull();
  });

  it('defaults to two electrons', () => {
    const { container } = render(<OrbitalAtom />);
    expect(container.querySelectorAll('.cy-orbital-electron').length).toBe(2);
  });

  it('renders a single ring and electron for electrons={1}', () => {
    const { container } = render(<OrbitalAtom electrons={1} />);
    expect(container.querySelectorAll('.cy-orbital-ring').length).toBe(1);
    expect(container.querySelectorAll('.cy-orbital-electron').length).toBe(1);
  });

  it('is decorative by default (aria-hidden, no role)', () => {
    const { container } = render(<OrbitalAtom />);
    const root = container.querySelector('[data-cy-orbital]')!;
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.getAttribute('role')).toBeNull();
  });

  it('becomes a labelled image when given an aria-label', () => {
    const { container } = render(<OrbitalAtom aria-label="butshouldwe" />);
    const root = container.querySelector('[data-cy-orbital]')!;
    expect(root.getAttribute('role')).toBe('img');
    expect(root.getAttribute('aria-label')).toBe('butshouldwe');
    expect(root.getAttribute('aria-hidden')).toBeNull();
  });

  // Each electron carries the class the reduced-motion rule (in styles.css)
  // targets, and a distinct --cy-orbit-rest phase for the frozen composition.
  it('parks each electron at a distinct rest phase', () => {
    const { container } = render(<OrbitalAtom electrons={3} />);
    const rests = [...container.querySelectorAll<SVGCircleElement>('.cy-orbital-electron')].map(
      (el) => el.style.getPropertyValue('--cy-orbit-rest'),
    );
    expect(rests.every(Boolean)).toBe(true);
    expect(new Set(rests).size).toBe(3);
  });

  it('exposes the shared motion path on the root for the electrons to inherit', () => {
    const { container } = render(<OrbitalAtom />);
    const root = container.querySelector<HTMLElement>('[data-cy-orbital]')!;
    expect(root.style.getPropertyValue('--cy-orbit-path')).toContain('path(');
  });

  it('freezes the orbits on demand via paused', () => {
    const { container: live } = render(<OrbitalAtom />);
    expect(live.querySelector('[data-cy-orbital]')!.hasAttribute('data-paused')).toBe(false);
    const { container: still } = render(<OrbitalAtom paused />);
    expect(still.querySelector('[data-cy-orbital]')!.hasAttribute('data-paused')).toBe(true);
  });

  it('exposes the glow hook only when asked', () => {
    const { container: off } = render(<OrbitalAtom />);
    expect(off.querySelector('[data-cy-orbital]')!.hasAttribute('data-glow')).toBe(false);
    const { container: on } = render(<OrbitalAtom glow />);
    expect(on.querySelector('[data-cy-orbital]')!.hasAttribute('data-glow')).toBe(true);
  });

  it('applies the requested size to the box and the svg', () => {
    const { container } = render(<OrbitalAtom size={120} />);
    const root = container.querySelector<HTMLElement>('[data-cy-orbital]')!;
    expect(root.style.width).toBe('120px');
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('width')).toBe('120');
  });
});
