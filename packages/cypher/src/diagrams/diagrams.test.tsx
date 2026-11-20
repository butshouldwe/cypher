import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { grammarFor } from './grammar';
import { fitViewport, layoutLayered } from './layout';
import { parseDrawio } from './drawio';
import { parseMermaidFlowchart } from './mermaid';
import { Flowchart } from './flowchart';
import { TopologyMap } from './topology-map';
import { DiagramCanvas } from './diagram-canvas';

describe('diagram canvas auto-fit', () => {
  const zoomOf = (container: HTMLElement) =>
    Number(
      container
        .querySelector('[data-cy-viewport]')!
        .getAttribute('transform')!
        .match(/scale\(([\d.]+)\)/)![1],
    );

  it('refits on a content-bounds-only change while auto-fit is active', () => {
    const { container, rerender } = render(
      <DiagramCanvas
        width={800}
        height={600}
        label="auto-fit probe"
        contentBounds={{ x: 0, y: 0, width: 800, height: 600 }}
      >
        <g />
      </DiagramCanvas>,
    );
    const before = zoomOf(container);
    // Same canvas dimensions, wider declared bounds: auto-fit must re-frame and
    // shrink the viewport zoom even though width/height/hostW are unchanged.
    rerender(
      <DiagramCanvas
        width={800}
        height={600}
        label="auto-fit probe"
        contentBounds={{ x: -400, y: 0, width: 1600, height: 600 }}
      >
        <g />
      </DiagramCanvas>,
    );
    const after = zoomOf(container);
    expect(after).not.toBe(before);
    expect(after).toBeLessThan(before);
  });

  it('replays a bounds update deferred by a pointer gesture', () => {
    const { container, rerender } = render(
      <DiagramCanvas
        width={800}
        height={600}
        label="gesture probe"
        contentBounds={{ x: 0, y: 0, width: 800, height: 600 }}
      >
        <g />
      </DiagramCanvas>,
    );
    const before = zoomOf(container);
    // Gesture active: a bounds-only update must not re-frame (drag stability)…
    fireEvent.pointerDown(container.querySelector('[role="application"]')!);
    rerender(
      <DiagramCanvas
        width={800}
        height={600}
        label="gesture probe"
        contentBounds={{ x: -400, y: 0, width: 1600, height: 600 }}
      >
        <g />
      </DiagramCanvas>,
    );
    expect(zoomOf(container)).toBe(before);
    // …but it must not be LOST: ending the gesture replays the deferred fit.
    fireEvent.pointerUp(window);
    expect(zoomOf(container)).toBeLessThan(before);
    // A later programmatic update still refits directly.
    rerender(
      <DiagramCanvas
        width={800}
        height={600}
        label="gesture probe"
        contentBounds={{ x: -800, y: 0, width: 2400, height: 600 }}
      >
        <g />
      </DiagramCanvas>,
    );
    expect(zoomOf(container)).toBeLessThan(before);
  });
});

describe('grammar', () => {
  it('resolves divergent grammar per theme from tokens', () => {
    expect(grammarFor('core').nodeShape).toBe('rounded');
    expect(grammarFor('cypher').nodeShape).toBe('sharp-rect');
    expect(grammarFor('architect').nodeShape).toBe('chamfered');
    expect(grammarFor('hermes').nodeShape).toBe('hexagon');
    expect(grammarFor('teaching').nodeShape).toBe('pill');
    expect(grammarFor('cypher').edgeAnimation).toBe('flow');
    expect(grammarFor('architect').edgeStyle).toBe('dashed');
  });
});

describe('mermaid parser', () => {
  it('parses nodes, shapes, labels, and weak edges', () => {
    const model = parseMermaidFlowchart(`flowchart TD
      A[Start] --> B{Gate?}
      B -->|yes| C[(Store)]
      B -.-> D[Fallback]`);
    expect(model.nodes).toHaveLength(4);
    expect(model.nodes.find((n) => n.id === 'B')?.kind).toBe('decision');
    expect(model.edges.find((e) => e.to === 'C')?.label).toBe('yes');
    expect(model.edges.find((e) => e.to === 'D')?.kind).toBe('weak');
  });
});

describe('drawio parser', () => {
  it('extracts vertices with geometry and edges', () => {
    const model = parseDrawio(
      '<mxGraphModel><root><mxCell id="a" vertex="1" value="A"><mxGeometry x="0" y="0" width="100" height="40"/></mxCell><mxCell id="b" vertex="1" value="B" style="rhombus"><mxGeometry x="200" y="0" width="100" height="40"/></mxCell><mxCell id="e" edge="1" source="a" target="b"/></root></mxGraphModel>',
    );
    expect(model.nodes).toHaveLength(2);
    expect(model.nodes[1]!.kind).toBe('decision');
    expect(model.edges[0]).toMatchObject({ from: 'a', to: 'b' });
  });
});

describe('layout', () => {
  it('assigns increasing depth along edges', () => {
    const model = layoutLayered(parseMermaidFlowchart('flowchart TD\n A-->B\n B-->C'));
    const y = (id: string) => model.nodes.find((n) => n.id === id)!.y!;
    expect(y('B')).toBeGreaterThan(y('A'));
    expect(y('C')).toBeGreaterThan(y('B'));
  });

  it('lays a revise-plan loop out compactly (back-edge drawn upward, no void)', () => {
    const model = layoutLayered(
      parseMermaidFlowchart('flowchart TD\n A-->B\n B-->C\n C-->A\n B-->D'),
    );
    expect(model.nodes).toHaveLength(4);
    const ys = model.nodes.map((n) => n.y!);
    for (const node of model.nodes) {
      expect(Number.isFinite(node.x)).toBe(true);
      expect(Number.isFinite(node.y)).toBe(true);
    }
    // Dropping the back-edge C-->A ranks the graph in three rows; the old
    // relaxation budget inflated the cycle to thousands of px of empty sheet.
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(400);
  }, 5000);

  it('mirrors a reversed fan so no edges cross', () => {
    // T fans to M1,M2,M3; the middle row fans back in reverse (M1->B3,
    // M2->B2, M3->B1). A crossing-free layout must mirror the bottom row.
    const model = layoutLayered(
      parseMermaidFlowchart(
        'flowchart TD\n T-->M1\n T-->M2\n T-->M3\n M1-->B3\n M2-->B2\n M3-->B1',
      ),
    );
    const x = (id: string) => model.nodes.find((n) => n.id === id)!.x!;
    expect(x('M1')).toBeLessThan(x('M2'));
    expect(x('M2')).toBeLessThan(x('M3'));
    expect(x('B3')).toBeLessThan(x('B2'));
    expect(x('B2')).toBeLessThan(x('B1'));
  });

  it('reorders siblings by barycenter to remove crossings', () => {
    const model = layoutLayered({
      nodes: [
        { id: 'A', label: 'A' },
        { id: 'B', label: 'B' },
        { id: 'C', label: 'C' },
        { id: 'D', label: 'D' },
      ],
      edges: [
        { id: 'e1', from: 'A', to: 'D' },
        { id: 'e2', from: 'B', to: 'C' },
      ],
    });
    const x = (id: string) => model.nodes.find((n) => n.id === id)!.x!;
    // A sits left of B, so A's child D must land left of B's child C.
    expect(x('A')).toBeLessThan(x('B'));
    expect(x('D')).toBeLessThan(x('C'));
  });
});

describe('fitViewport', () => {
  it('centers content with capped upscale', () => {
    const fit = fitViewport({ width: 100, height: 100 }, { width: 200, height: 200 });
    expect(fit.zoom).toBe(1.5);
    expect(fit.x).toBe(25);
    expect(fit.y).toBe(25);
  });

  it('scales large content down to fit the host', () => {
    const fit = fitViewport({ width: 1000, height: 500 }, { width: 516, height: 266 });
    expect(fit.zoom).toBeCloseTo(0.468, 3);
  });
});

describe('Flowchart', () => {
  it('renders an accessible application with labeled nodes', () => {
    render(<Flowchart mermaid={'flowchart TD\n A[Ask] --> B{Gate?}'} label="Map" />);
    expect(screen.getByRole('application', { name: 'Map' })).toBeDefined();
    expect(screen.getByRole('img', { name: 'Ask' })).toBeDefined();
    expect(screen.getByRole('img', { name: 'Gate?' })).toBeDefined();
  });

  it('renders store nodes as cylinders in every theme grammar', () => {
    const { container } = render(
      <Flowchart mermaid={'flowchart TD\n A[Start] --> C[(Store)]'} label="Store" />,
    );
    const paths = [...container.querySelectorAll('path')].map((p) => p.getAttribute('d') ?? '');
    expect(paths.some((d) => d.includes('A') && d.includes('Z M'))).toBe(true);
  });
});

describe('draggable nodes', () => {
  afterEach(() => localStorage.clear());

  const parseX = (transform: string | null) =>
    Number(transform?.match(/translate\((-?[\d.]+),/)?.[1]);

  it('announces movable nodes and mounts the toolbar', () => {
    render(<Flowchart mermaid={'flowchart TD\n A-->B'} draggable label="A11y" />);
    expect(screen.getByRole('toolbar', { name: 'Diagram controls' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'A' }).getAttribute('aria-roledescription')).toBe(
      'movable node',
    );
  });

  it('drags a node, persists the position, and restores it on remount', () => {
    const source = 'flowchart TD\n A-->B';
    const { unmount } = render(
      <Flowchart mermaid={source} draggable persistKey="t-drag" label="Drag" />,
    );
    const node = screen.getByRole('button', { name: 'A' });
    const before = node.getAttribute('transform');
    fireEvent.pointerDown(node, { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
    fireEvent.pointerMove(node, { pointerId: 1, clientX: 50, clientY: 34 });
    fireEvent.pointerUp(node, { pointerId: 1 });
    const after = screen.getByRole('button', { name: 'A' }).getAttribute('transform');
    expect(after).not.toBe(before);
    const stored = JSON.parse(localStorage.getItem('cy-diagram:t-drag') ?? '{}');
    expect(stored.A).toBeDefined();
    unmount();
    render(<Flowchart mermaid={source} draggable persistKey="t-drag" label="Drag again" />);
    expect(screen.getByRole('button', { name: 'A' }).getAttribute('transform')).toBe(after);
  });

  it('moves a focused node with arrow keys', () => {
    render(<Flowchart mermaid={'flowchart TD\n A-->B'} draggable label="Kbd" />);
    const node = screen.getByRole('button', { name: 'A' });
    const before = parseX(node.getAttribute('transform'));
    fireEvent.keyDown(node, { key: 'ArrowRight' });
    const after = parseX(screen.getByRole('button', { name: 'A' }).getAttribute('transform'));
    expect(after - before).toBe(8);
  });

  it('reset layout clears persisted positions', () => {
    render(
      <Flowchart mermaid={'flowchart TD\n A-->B'} draggable persistKey="t-reset" label="Reset" />,
    );
    fireEvent.keyDown(screen.getByRole('button', { name: 'A' }), { key: 'ArrowDown' });
    expect(localStorage.getItem('cy-diagram:t-reset')).toContain('A');
    fireEvent.click(screen.getByRole('button', { name: 'Reset layout' }));
    expect(localStorage.getItem('cy-diagram:t-reset')).toBeNull();
  });
});

describe('TopologyMap', () => {
  it('announces node status', () => {
    render(
      <TopologyMap
        label="Fleet"
        model={{
          nodes: [
            { id: 'h', label: 'host', status: 'ok' },
            { id: 'g', label: 'gbrain', status: 'error' },
          ],
          edges: [{ id: 'e', from: 'h', to: 'g' }],
        }}
      />,
    );
    expect(screen.getByRole('img', { name: 'gbrain, error' })).toBeDefined();
  });
});

describe('minimap', () => {
  afterEach(() => localStorage.clear());

  const source = 'flowchart TD\n A[Ingest] --> B[Plan]\n B --> C{Judge}\n C --> D[Act]';

  const minimapSvg = (container: HTMLElement) =>
    container.querySelector('div[aria-hidden="true"] svg');

  const contentSvg = (container: HTMLElement) =>
    container.querySelector('svg[data-cy-content]') as SVGSVGElement;

  const numbers = (raw: string | null) => raw!.split(' ').map(Number);

  const xform = (element: Element) =>
    element
      .getAttribute('transform')!
      .match(/-?[\d.]+/g)!
      .map(Number);

  it('mounts a pinned ghost with one rect per node (only when interactive)', () => {
    const { container, rerender } = render(<Flowchart mermaid={source} minimap label="Static" />);
    // minimap is a pointer convenience over pan — suppressed on a static diagram.
    expect(minimapSvg(container)).toBeNull();

    rerender(<Flowchart mermaid={source} minimap interactive label="Live" />);
    const svg = minimapSvg(container);
    expect(svg).not.toBeNull();
    // four node ghosts + the viewport window rect.
    expect(svg!.querySelectorAll('rect').length).toBe(5);
    expect(svg!.getAttribute('aria-hidden')).toBeNull();
  });

  it('pans the main viewport when dragged', () => {
    const { container } = render(<Flowchart mermaid={source} minimap interactive label="Pan" />);
    const viewport = container.querySelector('[data-cy-viewport]')!;
    const before = viewport.getAttribute('transform');
    const svg = minimapSvg(container)!;
    fireEvent.pointerDown(svg, { pointerId: 1, clientX: 4, clientY: 4 });
    expect(container.querySelector('[data-cy-viewport]')!.getAttribute('transform')).not.toBe(
      before,
    );
  });

  it('rebases minimap node positions by the content origin', () => {
    localStorage.setItem('cy-diagram:flow-mini', '{"A":{"x":-300,"y":-200}}');
    const { container } = render(
      <Flowchart mermaid={source} persistKey="flow-mini" minimap draggable label="Mini" />,
    );
    const svg = minimapSvg(container)!;
    const originX = numbers(contentSvg(container).getAttribute('data-cy-content-origin'))[0]!;
    expect(originX).toBeLessThan(0);
    const cw = numbers(contentSvg(container).getAttribute('data-cy-content'))[0]!;
    const ch = numbers(contentSvg(container).getAttribute('data-cy-content'))[1]!;
    const scale = Math.min(132 / Math.max(cw, 1), 96 / Math.max(ch, 1));
    const rect = svg.querySelector('[data-cy-minimap-node="A"]')!;
    const gw = Number(rect.getAttribute('width'));
    // The persisted override value is the node's center position in content
    // coordinates; the minimap must rebase it by the current content origin.
    const centerX = -300;
    const expected = (centerX - originX) * scale - gw / 2;
    expect(Math.abs(Number(rect.getAttribute('x')) - expected)).toBeLessThan(0.75);
  });

  it('pans the main view to the content point under a minimap pointer', () => {
    localStorage.setItem('cy-diagram:flow-mini', '{"A":{"x":-300,"y":-200}}');
    const { container } = render(
      <Flowchart mermaid={source} persistKey="flow-mini" minimap interactive label="Mini" />,
    );
    const svg = minimapSvg(container)!;
    fireEvent.pointerDown(svg, { pointerId: 1, clientX: 0, clientY: 0 });
    const vxAttr = xform(container.querySelector('[data-cy-viewport]')!)[0]!;
    const hostW = Number(contentSvg(container).getAttribute('viewBox')!.split(' ')[2]);
    expect(Math.abs(vxAttr - hostW / 2)).toBeLessThan(6);
  });
});
