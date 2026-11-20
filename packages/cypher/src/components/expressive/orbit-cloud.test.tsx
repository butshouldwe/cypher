import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OrbitCloud } from './orbit-cloud';

const items = ['alpha', 'beta', 'gamma', 'delta', 'epsilon'].map((name) => (
  <span key={name}>{name}</span>
));

describe('OrbitCloud', () => {
  it('distributes every item across the rings as real list items', () => {
    const { container } = render(<OrbitCloud items={items} rings={2} />);
    expect(container.querySelectorAll('li')).toHaveLength(5);
    expect(container.querySelectorAll('ul')).toHaveLength(2);
    expect(screen.getByText('alpha')).toBeDefined();
    expect(screen.getByText('epsilon')).toBeDefined();
  });

  it('items counter-rotate to stay upright (reversed spin + rotate property)', () => {
    const { container } = render(<OrbitCloud items={items} rings={1} />);
    const ul = container.querySelector('ul') as HTMLElement;
    expect(ul.className).toContain('animate-[cy-beam');
    const second = ul.children[1] as HTMLElement;
    expect(second.style.transform).toContain('rotate(72deg)');
    const upright = second.firstElementChild as HTMLElement;
    expect(upright.className).toContain('[animation-direction:reverse]');
    expect(upright.style.rotate).toBe('-72deg');
  });

  it('alternates ring direction and holds still under reduced motion', () => {
    const { container } = render(<OrbitCloud items={items} rings={2} />);
    const [first, second] = Array.from(container.querySelectorAll('ul')) as HTMLElement[];
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    expect(first!.className).not.toContain('[animation-direction:reverse]');
    expect(second!.className).toContain('[animation-direction:reverse]');
    for (const ring of [first!, second!]) {
      expect(ring.className).toContain('motion-reduce:animate-none');
    }
  });

  it('renders the center above the rings', () => {
    render(<OrbitCloud items={items} center={<b>?</b>} />);
    expect(screen.getByText('?')).toBeDefined();
  });
});
