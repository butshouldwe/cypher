import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ArchitectureDiagram } from './architecture-diagram';
import { Flowchart } from './flowchart';
import { parseDrawio } from './drawio';
import { TopologyMap } from './topology-map';

const content = (container: HTMLElement) => container.querySelector('svg[data-cy-content]')!;
const numbers = (value: string | null) => value!.split(' ').map(Number);
const transform = (element: Element) =>
  element
    .getAttribute('transform')!
    .match(/-?[\d.]+/g)!
    .map(Number);
const visualX = (container: HTMLElement, name: string) => {
  const [x, , zoom] = transform(container.querySelector('[data-cy-viewport]')!);
  const [frameX] = transform(container.querySelector('[data-cy-content-frame]')!);
  const [nodeX] = transform(screen.getByRole('button', { name }));
  return x! + zoom! * (frameX! + nodeX!);
};

afterEach(() => localStorage.clear());

it('publishes current negative flowchart bounds without moving the active viewport', () => {
  const { container } = render(
    <Flowchart mermaid={'flowchart TD\n A-->B'} draggable label="Flow" />,
  );
  const beforeBounds = content(container).getAttribute('data-cy-content');
  const beforeX = visualX(container, 'B');

  const node = screen.getByRole('button', { name: 'A' });
  fireEvent.pointerDown(node, { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
  fireEvent.pointerMove(node, { pointerId: 1, clientX: -300, clientY: -200 });

  expect(numbers(content(container).getAttribute('data-cy-content-origin'))[0]).toBeLessThan(0);
  expect(content(container).getAttribute('data-cy-content')).not.toBe(beforeBounds);
  expect(visualX(container, 'B')).toBeCloseTo(beforeX, 5);
});

it('publishes current topology bounds for a persisted negative position', () => {
  localStorage.setItem('cy-diagram:topology-negative', '{"hub":{"x":-220,"y":-80}}');
  const { container } = render(
    <TopologyMap
      persistKey="topology-negative"
      model={{ nodes: [{ id: 'hub', label: 'Hub' }], edges: [] }}
    />,
  );
  expect(numbers(content(container).getAttribute('data-cy-content-origin'))[0]).toBe(-318);
});

it('includes moved architecture zones in current bounds', () => {
  localStorage.setItem('cy-diagram:architecture-negative', '{"api":{"x":-200,"y":-90}}');
  const { container } = render(
    <ArchitectureDiagram
      persistKey="architecture-negative"
      model={{
        nodes: [{ id: 'api', label: 'API', group: 'edge' }],
        edges: [],
        groups: [{ id: 'edge', label: 'Edge' }],
      }}
    />,
  );
  expect(numbers(content(container).getAttribute('data-cy-content-origin'))).toEqual([-308, -147]);
  expect(numbers(content(container).getAttribute('data-cy-content'))).toEqual([652, 387]);
});

it('toggles trace selection once while preserving external notification', () => {
  const onNodeSelect = vi.fn<(id: string) => void>();
  render(<Flowchart traceable onNodeSelect={onNodeSelect} mermaid={'flowchart TD\n A'} />);
  fireEvent.click(screen.getByRole('img', { name: 'A' }));
  expect(screen.getByText('click empty space to clear the trace')).toBeDefined();
  expect(onNodeSelect.mock.calls).toEqual([['A']]);
});

it('rejects oversized source and traces ancestors reached after the downstream walk', () => {
  expect(() => render(<Flowchart mermaid={`flowchart TD\n${'A'.repeat(200_000)}`} />)).toThrow();
  render(
    <Flowchart
      traceable
      mermaid={'flowchart TD\n P[Parent]-->A[Ancestor]\n A-->S[Selected]\n S-->A'}
    />,
  );
  fireEvent.click(screen.getByRole('img', { name: 'Selected' }));
  expect(screen.getByRole('img', { name: 'Parent' }).style.opacity).toBe('1');
});
it('retains imported geometry, including negative positions', () => {
  const model = parseDrawio(`<mxGraphModel><root>
    <mxCell id="a" vertex="1" value="Source"><mxGeometry x="-60" y="40" width="120" height="40"/></mxCell>
    <mxCell id="b" vertex="1" value="Target"><mxGeometry x="240" y="40" width="120" height="40"/></mxCell>
  </root></mxGraphModel>`);
  render(<Flowchart draggable model={model} />);
  expect(transform(screen.getByRole('button', { name: 'Source' }))).toEqual([-60, 40]);
  expect(transform(screen.getByRole('button', { name: 'Target' }))).toEqual([240, 40]);
});

const position = (name: string) => transform(screen.getByRole('button', { name }));

it('fills only missing coordinates from the original layered layout', () => {
  const a = { id: 'a', label: 'Start' };
  const b = { id: 'b', label: 'End' };
  const edges = [{ id: 'ab', from: 'a', to: 'b' }];
  const { rerender } = render(<Flowchart draggable model={{ nodes: [a, b], edges }} />);
  expect(position('Start')).toEqual([24, 28]);
  expect(position('End')).toEqual([24, 158]);
  rerender(<Flowchart draggable model={{ nodes: [{ ...a, x: 0 }, b], edges }} />);
  expect(position('Start')).toEqual([-74, 28]);
  expect(position('End')).toEqual([24, 158]);
});
