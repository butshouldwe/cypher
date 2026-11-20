import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { applyNodeOverrides, useNodeOverrides, type NodeOverrides } from './use-node-overrides';

function OverrideHarness({ persistKey }: { persistKey: string }) {
  const { move, commit } = useNodeOverrides(persistKey);
  const moveAndCommit = () => {
    move('moved', 9, 10);
    commit();
  };
  return <button onClick={moveAndCommit}>move</button>;
}

afterEach(() => localStorage.clear());

it('ignores inherited properties that match node ids', () => {
  const overrides: NodeOverrides = { safe: { x: 1, y: 2 } };
  const model = applyNodeOverrides(
    { nodes: [{ id: 'constructor', label: 'Constructor', x: 5, y: 6 }], edges: [] },
    overrides,
  );
  expect(model.nodes[0]).toMatchObject({ x: 5, y: 6 });
});

it('reloads on key changes and commits only the current key', () => {
  localStorage.setItem('cy-diagram:a', '{"a":{"x":1,"y":2}}');
  localStorage.setItem('cy-diagram:b', '{"b":{"x":3,"y":4}}');
  const { rerender } = render(<OverrideHarness persistKey="a" />);
  rerender(<OverrideHarness persistKey="b" />);

  fireEvent.click(screen.getByRole('button', { name: 'move' }));

  expect(JSON.parse(localStorage.getItem('cy-diagram:a')!)).toEqual({ a: { x: 1, y: 2 } });
  expect(JSON.parse(localStorage.getItem('cy-diagram:b')!)).toEqual({
    b: { x: 3, y: 4 },
    moved: { x: 9, y: 10 },
  });
});
