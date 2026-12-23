import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CypherAreaChart } from './cypher-area-chart';

// Give the real responsive container a layout in jsdom.
beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private readonly resize: (entries: { contentRect: DOMRect }[]) => void) {}
      observe() {
        this.resize([{ contentRect: new DOMRect(0, 0, 400, 240) }]);
      }
      disconnect() {}
    },
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it('R2: excludes absent, undefined and inherited values but draws and reads a real zero', async () => {
  const inherited = { x: 'D', b: 10 };
  Object.setPrototypeOf(inherited, { a: 1000 });
  render(
    <CypherAreaChart
      tooltip
      keys={['a', 'b']}
      data={[
        { x: 'A', a: 0, b: 10 },
        { x: 'B', a: 10, b: 10 },
        { x: 'C', b: 10 },
        inherited,
        Object.defineProperty({ x: 'E', b: 10 }, 'a', { value: undefined }),
        { x: 'F', a: 5, b: 10 },
      ]}
    />,
  );
  const image = await screen.findByRole('img');
  const chart = screen.getByRole('application');
  fireEvent.focus(chart);
  const status = screen.getByRole('status');
  expect(status.textContent).toBe('Aa0b10');
  for (const text of ['Ba10b10', 'Cb10', 'Db10', 'Eb10', 'Fa5b10']) {
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(status.textContent).toBe(text);
  }
  expect(image.querySelector('path[d*="NaN"]')).toBeNull();
  const [a, b] = image.querySelectorAll('path[fill-opacity]');
  // The 200px plot spans 0–20. F is an isolated 5, starting at the baseline.
  expect(a?.getAttribute('d')?.match(/M/g)).toHaveLength(2);
  expect(a?.getAttribute('d')).toContain('M0,200L70.4,100');
  expect(a?.getAttribute('d')).toContain('M352,150');
  expect(b?.getAttribute('d')).toContain('70.4,0');
});

it('R2: keeps the two sides of a steep shared edge together up to a gap', async () => {
  const data = [5, 10, 90, undefined, 90, 10, 5].map((a, i) =>
    a === undefined ? { x: String(i), b: 10 } : { x: String(i), a, b: 10 },
  );
  render(<CypherAreaChart data={data} keys={['a', 'b']} />);
  const image = await screen.findByRole('img');
  const [a, b] = Array.from(
    image.querySelectorAll('path[fill-opacity]'),
    (path) => path.getAttribute('d') ?? '',
  );
  // A shared cubic has the same pair of control points in reverse order.
  // The first and last three samples must stay curved on both sides of the gap.
  // Ignore the return edge along the baseline (y = 200).
  const curves = a?.match(/C[^CLZ]+/g)?.filter((c) => !c.endsWith(',200'));
  expect(curves).toHaveLength(4);
  for (const curve of curves ?? []) {
    const [x1, y1, x2, y2] = curve.slice(1).split(',');
    expect(b).toContain(`C${x2},${y2},${x1},${y1},`);
  }
});
