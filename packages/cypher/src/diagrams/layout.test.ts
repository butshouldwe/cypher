import { expect, it } from 'vitest';
import { layoutLayered } from './layout';

it('bounds layout work and separates variable-height nodes', () => {
  const oversized = [
    {
      nodes: Array.from({ length: 257 }, (_, index) => ({ id: `n${index}`, label: 'Node' })),
      edges: [],
    },
    {
      nodes: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      edges: Array.from({ length: 1025 }, (_, index) => ({
        id: `e${index}`,
        from: 'a',
        to: 'b',
      })),
    },
  ];
  for (const model of oversized) expect(() => layoutLayered(model)).toThrow(RangeError);
  const model = layoutLayered({
    direction: 'LR',
    nodes: [
      { id: 'a', label: 'A', h: 119 },
      { id: 'b', label: 'B', h: 119 },
    ],
    edges: [],
  });
  expect(Math.abs(model.nodes[1]!.y! - model.nodes[0]!.y!)).toBeGreaterThanOrEqual(159);
});
