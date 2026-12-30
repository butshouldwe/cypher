import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DiagramCanvas, useDiagram } from './diagram-canvas';
import { DiagramNode } from './diagram-node';
import { DiagramEdge } from './diagram-edge';
const setup = () => {
  // oxlint-disable-next-line react/no-children-prop -- required prop keeps this fixture one line
  const view = render(<DiagramCanvas width={400} height={240} label="C" children={null} />);
  const host = screen.getByRole('application', { name: 'C' });
  host.setPointerCapture = vi.fn<(pointerId: number) => void>();
  const transform = () =>
    view.container.querySelector('[data-cy-viewport]')?.getAttribute('transform');
  return { host, transform };
};
it('ends canvas panning for inactive, cancelled, lost, or outside pointers', () => {
  const { host, transform } = setup();
  const down = (pointerId: number) =>
    fireEvent.pointerDown(host, { pointerId, button: 0, buttons: 1, clientX: 10, clientY: 10 });
  const move = (pointerId: number, buttons = 1, clientX = 40) =>
    fireEvent.pointerMove(host, { pointerId, buttons, clientX, clientY: 10 });
  const initial = transform();
  down(1);
  fireEvent.pointerUp(window, { pointerId: 1, buttons: 0 });
  move(1, 0);
  expect(transform()).toBe(initial);
  for (const [pointerId, event] of [
    [2, 'pointerCancel'],
    [3, 'lostPointerCapture'],
  ] as const) {
    down(pointerId);
    move(pointerId);
    const panned = transform();
    fireEvent[event](host, { pointerId, buttons: 0 });
    move(pointerId);
    expect(transform()).toBe(panned);
  }
  const beforeIdentityCheck = transform();
  down(4);
  move(5);
  move(4, 0);
  move(4);
  expect(transform()).toBe(beforeIdentityCheck);
});

it('keeps the original pointer when a second pointer starts mid-pan', () => {
  const { host, transform } = setup();
  const down = (pointerId: number) =>
    fireEvent.pointerDown(host, { pointerId, button: 0, buttons: 1, clientX: 10, clientY: 10 });
  const move = (pointerId: number, clientX: number) =>
    fireEvent.pointerMove(host, { pointerId, buttons: 1, clientX, clientY: 10 });
  const initial = transform();
  down(1);
  move(1, 40);
  const panned = transform();
  expect(panned).not.toBe(initial);
  down(2);
  move(1, 70);
  expect(transform()).not.toBe(panned);
});

it('keeps the pan when an unrelated pointer ends', () => {
  const { host, transform } = setup();
  const down = (pointerId: number) =>
    fireEvent.pointerDown(host, { pointerId, button: 0, buttons: 1, clientX: 10, clientY: 10 });
  const move = (pointerId: number, clientX: number) =>
    fireEvent.pointerMove(host, { pointerId, buttons: 1, clientX, clientY: 10 });
  down(1);
  move(1, 40);
  const panned = transform();
  fireEvent.pointerUp(window, { pointerId: 2, buttons: 0 });
  move(1, 70);
  expect(transform()).not.toBe(panned);
});

it('refits a deferred bounds update when the gesture ends via capture loss', () => {
  const view = render(
    <DiagramCanvas
      width={400}
      height={240}
      label="C"
      contentBounds={{ x: 0, y: 0, width: 400, height: 240 }}
      children={null}
    />,
  );
  const host = view.container.querySelector('[role="application"]') as HTMLElement;
  const zoomOf = () =>
    Number(
      view.container
        .querySelector('[data-cy-viewport]')!
        .getAttribute('transform')!
        .match(/scale\(([\d.]+)\)/)![1],
    );
  const before = zoomOf();
  fireEvent.pointerDown(host, { pointerId: 1, button: 0, buttons: 1, clientX: 10, clientY: 10 });
  view.rerender(
    <DiagramCanvas
      width={400}
      height={240}
      label="C"
      contentBounds={{ x: -200, y: 0, width: 800, height: 240 }}
      children={null}
    />,
  );
  expect(zoomOf()).toBe(before);
  fireEvent.lostPointerCapture(host, { pointerId: 1 });
  expect(zoomOf()).toBeLessThan(before);
});

it('refits a deferred bounds update when the gesture ends via a buttons-0 move', () => {
  const view = render(
    <DiagramCanvas
      width={400}
      height={240}
      label="C"
      contentBounds={{ x: 0, y: 0, width: 400, height: 240 }}
      children={null}
    />,
  );
  const host = view.container.querySelector('[role="application"]') as HTMLElement;
  const zoomOf = () =>
    Number(
      view.container
        .querySelector('[data-cy-viewport]')!
        .getAttribute('transform')!
        .match(/scale\(([\d.]+)\)/)![1],
    );
  const before = zoomOf();
  fireEvent.pointerDown(host, { pointerId: 1, button: 0, buttons: 1, clientX: 10, clientY: 10 });
  view.rerender(
    <DiagramCanvas
      width={400}
      height={240}
      label="C"
      contentBounds={{ x: -200, y: 0, width: 800, height: 240 }}
      children={null}
    />,
  );
  expect(zoomOf()).toBe(before);
  fireEvent.pointerMove(host, { pointerId: 1, buttons: 0, clientX: 30, clientY: 10 });
  expect(zoomOf()).toBeLessThan(before);
});

it('keeps a descendant gesture alive across an unrelated pointer release', () => {
  const node = <div data-testid="node" onPointerDown={(e) => e.stopPropagation()} />;
  const view = render(
    <DiagramCanvas
      width={400}
      height={240}
      label="C"
      contentBounds={{ x: 0, y: 0, width: 400, height: 240 }}
    >
      {node}
    </DiagramCanvas>,
  );
  const zoomOf = () =>
    Number(
      view.container
        .querySelector('[data-cy-viewport]')!
        .getAttribute('transform')!
        .match(/scale\(([\d.]+)\)/)![1],
    );
  const before = zoomOf();
  fireEvent.pointerDown(view.getByTestId('node'), { pointerId: 1, button: 0, buttons: 1 });
  view.rerender(
    <DiagramCanvas
      width={400}
      height={240}
      label="C"
      contentBounds={{ x: -200, y: 0, width: 800, height: 240 }}
    >
      {node}
    </DiagramCanvas>,
  );
  expect(zoomOf()).toBe(before);
  fireEvent.pointerUp(window, { pointerId: 2 });
  expect(zoomOf()).toBe(before);
  fireEvent.pointerUp(window, { pointerId: 1 });
  expect(zoomOf()).toBeLessThan(before);
});

it('keeps the descendant owner when a canvas pointer starts mid-gesture', () => {
  const node = <div data-testid="node" onPointerDown={(e) => e.stopPropagation()} />;
  const view = render(
    <DiagramCanvas
      width={400}
      height={240}
      label="C"
      contentBounds={{ x: 0, y: 0, width: 400, height: 240 }}
    >
      {node}
    </DiagramCanvas>,
  );
  const host = view.container.querySelector('[role="application"]') as HTMLElement;
  const zoomOf = () =>
    Number(
      view.container
        .querySelector('[data-cy-viewport]')!
        .getAttribute('transform')!
        .match(/scale\(([\d.]+)\)/)![1],
    );
  const before = zoomOf();
  fireEvent.pointerDown(view.getByTestId('node'), { pointerId: 1, button: 0, buttons: 1 });
  view.rerender(
    <DiagramCanvas
      width={400}
      height={240}
      label="C"
      contentBounds={{ x: -200, y: 0, width: 800, height: 240 }}
    >
      {node}
    </DiagramCanvas>,
  );
  expect(zoomOf()).toBe(before);
  fireEvent.pointerDown(host, { pointerId: 2, button: 0, buttons: 1, clientX: 20, clientY: 20 });
  fireEvent.pointerUp(window, { pointerId: 2 });
  expect(zoomOf()).toBe(before);
  fireEvent.pointerUp(window, { pointerId: 1 });
  expect(zoomOf()).toBeLessThan(before);
});

it('pans when the press lands on the SVG surface', () => {
  const { host, transform } = setup();
  const svg = host.querySelector('svg')!;
  const initial = transform();
  fireEvent.pointerDown(svg, { pointerId: 1, button: 0, buttons: 1, clientX: 10, clientY: 10 });
  fireEvent.pointerMove(host, { pointerId: 1, buttons: 1, clientX: 50, clientY: 10 });
  expect(transform()).not.toBe(initial);
});
function Readout() {
  const { viewport } = useDiagram();
  return <output>{`${viewport.x}:${viewport.y}:${viewport.zoom}`}</output>;
}

it('pans and zooms without rendering the nodes or edges again', () => {
  // Both parts read their dim treatment once per render, even when React
  // has no DOM changes to commit.
  const reads = vi.fn<() => boolean>(() => false);
  const treatment = {
    get dim() {
      return reads();
    },
  };
  const a = { id: 'a', label: 'Start', x: 100, y: 50 };
  const b = { id: 'b', label: 'End', x: 100, y: 180 };
  const nodes = new Map([
    ['a', a],
    ['b', b],
  ]);
  render(
    <DiagramCanvas width={400} height={240} label="Viewport" controls={<Readout />}>
      <DiagramNode node={a} treatment={treatment} />
      <DiagramEdge treatment={treatment} nodes={nodes} edge={{ id: 'ab', from: 'a', to: 'b' }} />
    </DiagramCanvas>,
  );
  const host = screen.getByRole('application');
  const readout = screen.getByRole('status');
  expect(reads).toHaveBeenCalled();
  reads.mockClear();
  for (const key of ['ArrowRight', 'ArrowDown', '+', '-']) {
    const before = readout.textContent;
    fireEvent.keyDown(host, { key });
    expect(readout.textContent).not.toBe(before);
  }
  expect(reads.mock.calls.length).toBe(0);
});
