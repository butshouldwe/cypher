import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DiagramCanvas } from './diagram-canvas';
import { DiagramMinimap } from './diagram-parts';
const setup = () => {
  const controls = <DiagramMinimap model={{ nodes: [], edges: [] }} />;
  const view = render(
    <DiagramCanvas width={400} height={240} label="M" controls={controls}>
      {null}
    </DiagramCanvas>,
  );
  const host = screen.getByRole('application', { name: 'M' });
  const minimap = view.container.querySelector('[data-cy-minimap]') as SVGSVGElement;
  host.setPointerCapture = vi.fn<(pointerId: number) => void>();
  minimap.getBoundingClientRect = () => new DOMRect(0, 0, 132, 79.2);
  const transform = () =>
    view.container.querySelector('[data-cy-viewport]')?.getAttribute('transform');
  return { host, minimap, transform };
};
it.each(['pointerUp', 'pointerCancel', 'lostPointerCapture'] as const)(
  'isolates minimap capture and clears dragging on %s',
  (event) => {
    const { host, minimap, transform } = setup();
    fireEvent.pointerDown(minimap, { pointerId: 2, button: 0, buttons: 1, clientX: 4, clientY: 4 });
    fireEvent.pointerMove(minimap, { pointerId: 2, buttons: 1, clientX: 34, clientY: 4 });
    expect(host.setPointerCapture).not.toHaveBeenCalled();
    fireEvent[event](minimap, { pointerId: 2, buttons: 0 });
    const after = transform();
    fireEvent.pointerMove(minimap, { pointerId: 2, buttons: 0, clientX: 64, clientY: 4 });
    expect(transform()).toBe(after);
  },
);
