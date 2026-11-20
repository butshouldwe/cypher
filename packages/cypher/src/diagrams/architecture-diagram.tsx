import { forwardRef, useMemo, type ComponentPropsWithoutRef } from 'react';
import { DiagramCanvas } from './diagram-canvas';
import { DiagramEdge } from './diagram-edge';
import { DiagramNode } from './diagram-node';
import { DiagramToolbar } from './diagram-parts';
import { layoutBounds, layoutLayered } from './layout';
import type { DiagramModel } from './model';
import { applyNodeOverrides, useNodeOverrides } from './use-node-overrides';

export interface ArchitectureDiagramProps extends Omit<
  ComponentPropsWithoutRef<'div'>,
  'children'
> {
  model: DiagramModel;
  label?: string;
  onNodeSelect?: (id: string) => void;
  /** Drag nodes to rearrange (arrow keys when a node is focused). */
  draggable?: boolean;
  /** Persist dragged positions to localStorage under this key. */
  persistKey?: string;
  /** Show the floating zoom/fit/export toolbar (default: on when draggable). */
  toolbar?: boolean;
}

/*
 * D10 — services in zones: the layered layout plus dashed zone plates
 * drawn around each group. Health dots ride the nodes; live probes feed
 * `status` (see the dash FleetMonitor). Zone plates follow dragged nodes.
 */
export const ArchitectureDiagram = forwardRef<HTMLDivElement, ArchitectureDiagramProps>(
  (
    {
      model: modelProp,
      label = 'Architecture',
      onNodeSelect,
      draggable,
      persistKey,
      toolbar,
      ...props
    },
    ref,
  ) => {
    const laid = useMemo(() => layoutLayered(modelProp), [modelProp]);
    const { overrides, move, commit, reset } = useNodeOverrides(persistKey);
    const model = useMemo(() => applyNodeOverrides(laid, overrides), [laid, overrides]);
    const bounds = layoutBounds(laid);
    const nodeMap = new Map(model.nodes.map((node) => [node.id, node]));
    const showToolbar = toolbar ?? Boolean(draggable);
    const zones = (model.groups ?? []).map((group) => {
      const members = model.nodes.filter((node) => node.group === group.id);
      if (members.length === 0) return null;
      const xs = members.map((node) => node.x ?? 0);
      const ys = members.map((node) => node.y ?? 0);
      const pad = 34;
      return {
        ...group,
        x: Math.min(...xs) - (148 / 2 + pad),
        y: Math.min(...ys) - (46 / 2 + pad),
        w: Math.max(...xs) - Math.min(...xs) + 148 + pad * 2,
        h: Math.max(...ys) - Math.min(...ys) + 46 + pad * 2,
      };
    });
    const contentBounds = layoutBounds(
      model,
      zones.flatMap((zone) =>
        zone ? [{ x: zone.x, y: zone.y, width: zone.w, height: zone.h }] : [],
      ),
    );
    return (
      <DiagramCanvas
        ref={ref}
        width={bounds.width}
        height={bounds.height}
        contentBounds={contentBounds}
        label={label}
        controls={
          showToolbar ? (
            <DiagramToolbar exportable onResetLayout={draggable ? reset : undefined} />
          ) : undefined
        }
        {...props}
      >
        {zones.map(
          (zone) =>
            zone && (
              <g key={zone.id}>
                <rect
                  x={zone.x}
                  y={zone.y}
                  width={zone.w}
                  height={zone.h}
                  rx={10}
                  fill="var(--cy-accent-soft)"
                  fillOpacity={0.25}
                  stroke="var(--cy-line-strong)"
                  strokeDasharray="7 6"
                />
                <text
                  x={zone.x + 12}
                  y={zone.y + 18}
                  fontFamily="var(--cy-diagram-label-font)"
                  fontSize={9}
                  letterSpacing="0.14em"
                  fill="var(--cy-ink-muted)"
                >
                  {zone.label.toUpperCase()}
                </text>
              </g>
            ),
        )}
        {model.edges.map((edge) => (
          <DiagramEdge
            key={edge.id}
            edge={edge}
            nodes={nodeMap}
            {...(model.direction !== undefined && { direction: model.direction })}
          />
        ))}
        {model.nodes.map((node) => (
          <DiagramNode
            key={node.id}
            node={node}
            onSelect={onNodeSelect}
            movable={draggable}
            onMove={move}
            onMoveEnd={commit}
          />
        ))}
      </DiagramCanvas>
    );
  },
);

ArchitectureDiagram.displayName = 'ArchitectureDiagram';
