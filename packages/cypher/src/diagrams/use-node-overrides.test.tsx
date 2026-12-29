import { lazy, startTransition, StrictMode, Suspense, type ReactNode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Flowchart } from './flowchart';
import { applyNodeOverrides, useNodeOverrides, type NodeOverrides } from './use-node-overrides';

function OverrideHarness({ persistKey }: { persistKey: string | undefined }) {
  const { overrides, move, commit, reset } = useNodeOverrides(persistKey);
  const drag = () => move('moved', 9, 10);
  const moveAndCommit = () => {
    drag();
    commit();
  };
  return (
    <>
      <output>{JSON.stringify(overrides)}</output>
      <button onClick={moveAndCommit}>move</button>
      <button onClick={drag}>drag</button>
      <button onClick={commit}>save</button>
      <button onClick={reset}>reset</button>
    </>
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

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

const a = '{"a":{"x":1,"y":2}}';
const b = '{"b":{"x":3,"y":4}}';

async function suspendSwitch(diagram: (key: string) => ReactNode) {
  localStorage.setItem('cy-diagram:a', a);
  localStorage.setItem('cy-diagram:b', b);
  // The sibling must suspend after the diagram has rendered with the next key.
  const gate = Promise.withResolvers<{ default: () => null }>();
  const load = vi.fn<() => typeof gate.promise>(() => gate.promise);
  const Pending = lazy(load);
  const tree = (key: string, pending = false) => (
    <StrictMode>
      <Suspense fallback="loading">
        {diagram(key)}
        {pending && <Pending />}
      </Suspense>
    </StrictMode>
  );
  const { rerender } = render(tree('a'));
  await act(async () => startTransition(() => rerender(tree('b', true))));
  expect(load).toHaveBeenCalled();
  return {
    finish: () =>
      act(async () => {
        gate.resolve({ default: () => null });
        await gate.promise;
      }),
    abandon: () => rerender(tree('a')),
  };
}

const expectSavedA = (expected: NodeOverrides) => {
  expect(JSON.parse(localStorage.getItem('cy-diagram:a') ?? 'null')).toEqual(expected);
};
const moved = { a: { x: 1, y: 2 }, moved: { x: 9, y: 10 } };
const harness = (key: string) => <OverrideHarness persistKey={key} />;
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

// R1: a pending render must not overwrite another workspace's saved layout.
it('saves moves to the visible workspace until a suspended switch commits', async () => {
  const { finish } = await suspendSwitch(harness);
  click('move');
  expectSavedA(moved);
  expect(localStorage.getItem('cy-diagram:b')).toBe(b);

  await finish();
  expect(screen.getByRole('status').textContent).toBe(b);
  click('reset');
  expect(localStorage.getItem('cy-diagram:b')).toBeNull();
  expectSavedA(moved);
});

// R1: reset must not delete the pending workspace's layout.
it('resets only the visible workspace during a suspended switch', async () => {
  await suspendSwitch(harness);
  click('reset');
  expect(localStorage.getItem('cy-diagram:a')).toBeNull();
  expect(localStorage.getItem('cy-diagram:b')).toBe(b);
  expect(screen.getByRole('status').textContent).toBe('{}');
});

// R1: abandoning a switch must not discard an in-progress drag.
it('keeps a drag when a suspended switch is abandoned before save', async () => {
  const { abandon } = await suspendSwitch(harness);
  click('drag');
  abandon();
  click('save');
  expectSavedA(moved);
  expect(localStorage.getItem('cy-diagram:b')).toBe(b);
});

// R1: the keyboard path moves and saves in the same event.
it('saves a Flowchart arrow key move during a suspended switch', async () => {
  await suspendSwitch((key) => (
    <Flowchart mermaid={'flowchart TD\n a[Start] --> b[End]'} draggable persistKey={key} />
  ));
  fireEvent.keyDown(screen.getByRole('button', { name: 'Start' }), { key: 'ArrowRight' });
  expectSavedA({ a: { x: 9, y: 2 } });
  expect(localStorage.getItem('cy-diagram:b')).toBe(b);
});

const blocked = () => {
  throw new DOMException('Blocked', 'SecurityError');
};

// R3: positions stay usable without persistent storage.
it('keeps moves in memory without a key or when storage is unavailable', () => {
  const { rerender } = render(<OverrideHarness persistKey={undefined} />);
  click('move');
  expect(localStorage.length).toBe(0);
  expect(screen.getByRole('status').textContent).toContain('moved');

  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError');
  });
  rerender(<OverrideHarness persistKey="blocked" />);
  expect(screen.getByRole('status').textContent).toBe('{}');
  click('move');
  expect(screen.getByRole('status').textContent).toContain('moved');
  click('reset');
  expect(screen.getByRole('status').textContent).toBe('{}');
});
