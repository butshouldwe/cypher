import { forwardRef, useMemo, useState, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { DiagramCanvas } from './diagram-canvas';
import { DiagramEdge } from './diagram-edge';
import { DiagramNode } from './diagram-node';
import { DiagramMinimap, DiagramToolbar } from './diagram-parts';
import { layoutBounds, layoutLayered } from './layout';
import type { DiagramLens } from './lens';
import { parseMermaidFlowchart } from './mermaid';
import type { DiagramModel } from './model';
import { applyNodeOverrides, useNodeOverrides } from './use-node-overrides';

const MAX_MERMAID_SOURCE = 200_000;

export interface FlowchartProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** Preserves each finite center coordinate. Layered layout fills missing axes. */
  model?: DiagramModel;
  mermaid?: string;
  label?: string;
  onNodeSelect?: (id: string) => void;
  interactive?: boolean;
  /** Lenses the viewer can toggle (risk, PII, cost…). */
  lenses?: DiagramLens[];
  /** Click a node to trace its upstream + downstream path. */
  traceable?: boolean;
  /** Drag nodes to rearrange (arrow keys when a node is focused). */
  draggable?: boolean;
  /** Persist dragged positions to localStorage under this key. */
  persistKey?: string;
  /** Show the floating zoom/fit/export toolbar (default: on when interactive). */
  toolbar?: boolean;
  /** Show a pinned minimap with a drag-to-pan viewport window (interactive only). */
  minimap?: boolean;
}

/** Ancestors + descendants of a node (the blast radius, both directions). */
function connectedTo(id: string, model: DiagramModel): { nodes: Set<string>; edges: Set<string> } {
  const nodes = new Set<string>([id]);
  const edges = new Set<string>();
  const walk = (from: string, dir: 'down' | 'up', visited: Set<string>) => {
    if (visited.has(from)) return;
    visited.add(from);
    for (const edge of model.edges) {
      const [a, b] = dir === 'down' ? [edge.from, edge.to] : [edge.to, edge.from];
      if (a === from) {
        nodes.add(b);
        edges.add(edge.id);
        walk(b, dir, visited);
      }
    }
  };
  walk(id, 'down', new Set());
  walk(id, 'up', new Set());
  return { nodes, edges };
}

/*
 * D9 — the directed graph, laid out and voiced by the live theme, with
 * three architect tools: lenses (re-read the graph through risk/PII/cost),
 * click-to-trace (highlight everything a node touches, both directions),
 * and a draggable workspace whose positions can persist per `persistKey`.
 */
export const Flowchart = forwardRef<HTMLDivElement, FlowchartProps>(
  (
    {
      model: modelProp,
      mermaid,
      label = 'Flowchart',
      onNodeSelect,
      interactive,
      lenses,
      traceable,
      draggable,
      persistKey,
      toolbar,
      minimap,
      className,
      ...props
    },
    ref,
  ) => {
    const [selected, setSelected] = useState<string | null>(null);
    const [lensId, setLensId] = useState<string | null>(null);
    const { laid, edgeDirection } = useMemo(() => {
      if (!modelProp && mermaid && mermaid.length > MAX_MERMAID_SOURCE) {
        throw new RangeError(`Flowchart Mermaid source exceeds ${MAX_MERMAID_SOURCE} characters`);
      }
      const layout = layoutLayered(modelProp ?? parseMermaidFlowchart(mermaid ?? 'flowchart TD'));
      // layoutLayered returns fresh nodes in input order. Restore coordinates
      // after padding so zero and negative centers stay in the caller's frame.
      let positioned = false;
      if (modelProp) {
        for (const [index, node] of layout.nodes.entries()) {
          const { x, y } = modelProp.nodes[index]!;
          if (x !== undefined && Number.isFinite(x)) {
            node.x = x;
            positioned = true;
          }
          if (y !== undefined && Number.isFinite(y)) {
            node.y = y;
            positioned = true;
          }
        }
      }
      // A positioned edge can approach any side, even in a top-down model.
      return {
        laid: layout,
        edgeDirection: positioned ? ('radial' as const) : (layout.direction ?? 'TD'),
      };
    }, [modelProp, mermaid]);
    const { overrides, move, commit, reset } = useNodeOverrides(persistKey);
    const model = useMemo(() => applyNodeOverrides(laid, overrides), [laid, overrides]);
    // Bounds come from the layout, not the drag overrides — a mid-drag
    // bounds change would refit the viewport under the pointer.
    const bounds = useMemo(() => layoutBounds(laid), [laid]);
    const contentBounds = useMemo(() => layoutBounds(model), [model]);
    const nodeMap = useMemo(() => new Map(model.nodes.map((node) => [node.id, node])), [model]);
    const lens = lenses?.find((l) => l.id === lensId) ?? null;
    const canInteract = interactive || traceable || draggable || Boolean(onNodeSelect);
    const showToolbar = toolbar ?? canInteract;

    const path = useMemo(
      () => (traceable && selected ? connectedTo(selected, model) : null),
      [traceable, selected, model],
    );

    const nodeEmphasis = (id: string): 'normal' | 'active' | 'dim' =>
      path ? (path.nodes.has(id) ? 'active' : 'dim') : 'normal';
    const edgeEmphasis = (id: string): 'normal' | 'active' | 'dim' =>
      path ? (path.edges.has(id) ? 'active' : 'dim') : 'normal';

    const hint = [
      draggable ? 'drag nodes to rearrange' : null,
      traceable
        ? selected
          ? 'click empty space to clear the trace'
          : 'click a node to trace what it touches'
        : null,
    ]
      .filter(Boolean)
      .join(' · ');

    return (
      <div ref={ref} className={cn('flex flex-col gap-3', className)} {...props}>
        {(lenses?.length || traceable || draggable) && (
          <div className="flex flex-wrap items-center gap-2">
            {lenses && lenses.length > 0 && (
              <>
                <span className="font-mono text-[0.6rem] tracking-[0.1em] text-ink-faint uppercase">
                  lens
                </span>
                <button
                  type="button"
                  onClick={() => setLensId(null)}
                  aria-pressed={lensId === null}
                  className={cn(
                    'cursor-pointer rounded-control border px-2.5 py-1 font-mono text-[0.62rem] tracking-[0.06em] uppercase transition-colors',
                    lensId === null
                      ? 'border-transparent bg-accent text-on-accent'
                      : 'border-line-strong text-ink-muted hover:border-ink hover:text-ink',
                  )}
                >
                  none
                </button>
                {lenses.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLensId(l.id)}
                    aria-pressed={lensId === l.id}
                    title={l.hint}
                    className={cn(
                      'cursor-pointer rounded-control border px-2.5 py-1 font-mono text-[0.62rem] tracking-[0.06em] uppercase transition-colors',
                      lensId === l.id
                        ? 'border-transparent bg-accent text-on-accent'
                        : 'border-line-strong text-ink-muted hover:border-ink hover:text-ink',
                    )}
                  >
                    {l.label}
                  </button>
                ))}
              </>
            )}
            {hint && (
              <span className="ml-auto font-mono text-[0.58rem] tracking-[0.06em] text-ink-faint">
                {hint}
              </span>
            )}
          </div>
        )}

        <DiagramCanvas
          width={bounds.width}
          height={bounds.height}
          contentBounds={contentBounds}
          label={label}
          static={!canInteract}
          onClick={() => traceable && setSelected(null)}
          controls={
            showToolbar || (minimap && canInteract) ? (
              <>
                {showToolbar && (
                  <DiagramToolbar exportable onResetLayout={draggable ? reset : undefined} />
                )}
                {minimap && canInteract && <DiagramMinimap model={model} />}
              </>
            ) : undefined
          }
        >
          {model.edges.map((edge) => (
            <DiagramEdge
              key={edge.id}
              edge={edge}
              nodes={nodeMap}
              direction={edgeDirection}
              {...(lens?.edge?.(edge, nodeMap) !== undefined && {
                treatment: lens.edge(edge, nodeMap),
              })}
              emphasis={edgeEmphasis(edge.id)}
            />
          ))}
          {model.nodes.map((node) => (
            <g
              key={node.id}
              onClick={(event) => {
                if (traceable) {
                  event.stopPropagation();
                  if (!(onNodeSelect || interactive)) {
                    setSelected((prev) => (prev === node.id ? null : node.id));
                  }
                }
              }}
            >
              <DiagramNode
                node={node}
                selected={selected === node.id}
                treatment={lens?.node?.(node)}
                emphasis={nodeEmphasis(node.id)}
                movable={draggable}
                onMove={move}
                onMoveEnd={commit}
                onSelect={
                  onNodeSelect || interactive
                    ? (id) => {
                        setSelected((prev) => (prev === id ? null : id));
                        onNodeSelect?.(id);
                      }
                    : undefined
                }
              />
            </g>
          ))}
        </DiagramCanvas>

        {lens?.legend && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="font-mono text-[0.58rem] tracking-[0.1em] text-ink-faint uppercase">
              {lens.label}
            </span>
            {lens.legend.map((entry, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1.5 font-mono text-[0.62rem] text-ink-muted"
              >
                <span className="size-2.5 rounded-[2px]" style={{ background: entry.swatch }} />
                {entry.label}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  },
);

Flowchart.displayName = 'Flowchart';
