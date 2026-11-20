import { expect, it } from 'vitest';
import { costLens, normalizeLens, type DiagramLens } from './lens';
import type { DiagramNodeModel } from './model';
const nodes: DiagramNodeModel[] = [
  { id: 'cheap', label: 'Cheap', data: { cost: 8 } },
  { id: 'expensive', label: 'Expensive', data: { cost: 55 } },
];
it('normalizes built-in cost heat without replacing custom colors', () => {
  const lens = normalizeLens(costLens, nodes, 'cost');
  const [cheap, expensive] = nodes.map((node) => lens.node?.(node));
  expect([cheap?.intensity, expensive?.intensity]).toEqual([0, 1]);
  expect(cheap?.color).not.toBe(expensive?.color);
  expect(cheap?.color).toContain('var(--cy-affirm)');
  expect(expensive?.color).toContain('var(--cy-flag)');
  const custom: DiagramLens = { id: 'x', label: 'X', node: () => ({ color: 'custom' }) };
  expect(normalizeLens(custom, nodes, 'cost').node?.(nodes[0]!)?.color).toBe('custom');
});
