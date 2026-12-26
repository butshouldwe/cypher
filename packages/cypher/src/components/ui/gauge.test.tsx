import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Gauge } from './gauge';

// R2: the drawn position and the accessible reading must agree.
describe.each(['needle', 'arc'] as const)('Gauge: %s', (variant) => {
  const props = { label: 'Load', unit: 'jobs', max: 20, variant };
  // A three-quarter turn, starting at 7:30. Halfway is noon; the end is 4:30.
  it.each([
    [0, -135, 100],
    [10, 0, 50],
    [20, 135, 0],
    [-2, -135, 100],
    [497, 135, 0],
  ] as const)('places %s on the scale without changing its text', (value, degrees, offset) => {
    render(<Gauge {...props} value={value} />);
    const meter = screen.getByRole('meter', { name: 'Load' });
    expect(meter.getAttribute('aria-valuemin')).toBe('0');
    expect(meter.getAttribute('aria-valuemax')).toBe('20');
    expect(meter.getAttribute('aria-valuenow')).toBe(
      String(value === 497 ? 20 : value === -2 ? 0 : value),
    );
    expect(meter.getAttribute('aria-valuetext')).toContain(`${value} jobs`);
    expect(screen.getByText(String(value))).toBeTruthy();
    const hand = meter.querySelector<SVGElement>('[data-needle]');
    const arc = meter.querySelector<SVGElement>('[data-arc]');
    expect(hand?.style.transform).toBe(variant === 'needle' ? `rotate(${degrees}deg)` : undefined);
    expect(arc?.style.strokeDashoffset).toBe(variant === 'arc' ? String(offset) : undefined);
    expect(arc?.getAttribute('pathLength')).toBe(variant === 'arc' ? '100' : undefined);
    if (variant === 'arc' && value <= 0) {
      // R3: a second dash starting exactly at the maximum paints a round cap there.
      const [dash, gap] = arc!.getAttribute('stroke-dasharray')!.split(' ');
      const nextStart = Number(dash) + Number(gap) - Number(arc!.style.strokeDashoffset);
      expect(nextStart).toBeGreaterThan(100);
    }
  });
  it.each([null, NaN, Infinity, -Infinity])('never presents missing %s as zero', (value) => {
    render(<Gauge {...props} value={value} valueText="0" staleAt="12:05" warnAt={0} />);
    const meter = screen.getByRole('img', { name: 'Load: Unknown jobs' });
    expect(meter.querySelector('[data-needle], [data-arc]')).toBeNull();
    expect(meter.hasAttribute('aria-valuenow')).toBe(false);
    expect(screen.queryByRole('meter')).toBeNull();
    expect(screen.getByText('Unknown')).toBeTruthy();
  });
  it('keeps the last reading, unit and time beside the stale warning', () => {
    render(<Gauge {...props} value={1234.5} valueText="1,234.5" warnAt={15} staleAt="12:05 UTC" />);
    const meter = screen.getByRole('meter');
    expect(meter.getAttribute('aria-valuetext')).toBe('1,234.5 jobs, Warning, Stale · 12:05 UTC');
    expect(meter.textContent).toContain('Stale · 12:05 UTC');
    expect(meter.textContent).toContain('1,234.5');
  });
  it('warns from the exact limit, not before it', () => {
    const { rerender } = render(<Gauge {...props} value={14} warnAt={15} />);
    const meter = screen.getByRole('meter');
    expect(meter.textContent).not.toContain('Warning');
    rerender(<Gauge {...props} value={15} warnAt={15} />);
    expect(meter.textContent).toContain('Warning');
    expect(meter.getAttribute('aria-valuetext')).toBe('15 jobs, Warning');
    expect(meter.querySelector('[data-limit]')?.getAttribute('transform')).toBe('rotate(67.5)');
  });
  it('places and describes two comparison marks on a shifted scale', () => {
    render(
      <Gauge
        {...props}
        min={-20}
        value={0}
        marks={[
          { label: '5 min', value: -10 },
          { label: '15 min', value: 10 },
        ]}
      />,
    );
    const meter = screen.getByRole('meter');
    expect(meter.getAttribute('aria-valuetext')).toBe('0 jobs, 5 min: -10 jobs, 15 min: 10 jobs');
    expect(
      Array.from(meter.querySelectorAll('[data-mark]'), (node) => node.getAttribute('transform')),
    ).toEqual(['rotate(-67.5)', 'rotate(67.5)']);
  });
});
