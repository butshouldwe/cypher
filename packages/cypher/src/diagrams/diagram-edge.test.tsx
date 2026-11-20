import { act, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DiagramCanvas } from './diagram-canvas';
import { DiagramEdge } from './diagram-edge';
import type { DiagramNodeModel } from './model';
afterEach(() => vi.unstubAllGlobals());
it('omits edge motion for live reduced-motion preference changes', () => {
  let reduced = true;
  let change: () => void = () => undefined;
  const media = {
    get matches() {
      return reduced;
    },
    addEventListener: (_type: string, listener: () => void) => (change = listener),
    removeEventListener: () => undefined,
  } as unknown as MediaQueryList;
  vi.stubGlobal('matchMedia', () => media);
  const nodes = new Map<string, DiagramNodeModel>([
    ['a', { id: 'a', label: 'A', x: 50, y: 40 }],
    ['b', { id: 'b', label: 'B', x: 50, y: 160 }],
  ]);
  const { container } = render(
    <div data-theme="cypher">
      <DiagramCanvas width={240} height={220} label="Animated edge">
        <DiagramEdge edge={{ id: 'a-b', from: 'a', to: 'b' }} nodes={nodes} />
      </DiagramCanvas>
    </div>,
  );
  expect(container.querySelector('animate')).toBeNull();
  act(() => {
    reduced = false;
    change();
  });
  expect(container.querySelector('animate')).not.toBeNull();
});
