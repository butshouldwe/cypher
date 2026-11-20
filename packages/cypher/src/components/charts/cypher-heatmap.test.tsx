import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CypherHeatmap } from './cypher-heatmap';

vi.mock('@visx/responsive', () => ({
  ParentSize: ({
    children,
  }: {
    children: (size: { width: number; height: number }) => ReactNode;
  }) => children({ width: 18, height: 18 }),
}));

describe('CypherHeatmap', () => {
  it('renders a matrix with more than 200,000 values without exceeding argument limits', () => {
    const values = new Array<number>(200_001).fill(1);
    values[200_000] = 2;

    expect(() => render(<CypherHeatmap data={[values]} loading />)).not.toThrow();
    expect(screen.getByText('charting…')).toBeDefined();
  });

  it('keeps every cell visible when the grid is dense for the available plot area', () => {
    const { container } = render(
      <CypherHeatmap
        data={[
          [1, 2],
          [3, 4],
        ]}
      />,
    );

    const cells = container.querySelectorAll('rect');
    expect(cells).toHaveLength(4);
    for (const cell of cells) {
      expect(Number(cell.getAttribute('width'))).toBeGreaterThan(0);
      expect(Number(cell.getAttribute('height'))).toBeGreaterThan(0);
    }

    expect(Array.from(cells, (cell) => cell.textContent)).toEqual([
      '0 · 0: 1',
      '0 · 1: 2',
      '1 · 0: 3',
      '1 · 1: 4',
    ]);
  });

  it('summarizes a large non-loading matrix within the rendered-cell cap', () => {
    const values = new Array<number>(200_001).fill(1);
    values[200_000] = 2;

    const { container } = render(<CypherHeatmap data={[values]} />);
    const cells = container.querySelectorAll('rect');

    expect(cells.length).toBeGreaterThan(0);
    expect(cells.length).toBeLessThanOrEqual(4_096);
    expect(cells[0]?.textContent).toMatch(/mean .*; min .*; max /);
    expect(cells[cells.length - 1]?.textContent).toMatch(/mean .*; min 1; max 2/);
    expect(screen.getByRole('img', { name: 'Heatmap (mean-aggregated summary)' })).toBeDefined();
  });
});
