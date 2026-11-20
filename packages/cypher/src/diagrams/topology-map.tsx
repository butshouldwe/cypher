import { forwardRef, useMemo, type ComponentPropsWithoutRef } from 'react';
import { DiagramCanvas } from './diagram-canvas';
import { DiagramEdge } from './diagram-edge';
import { DiagramNode } from './diagram-node';
import { DiagramToolbar } from './diagram-parts';
import { layoutBounds, layoutRing } from './layout';
import type { DiagramModel } from './model';
import { applyNodeOverrides, useNodeOverrides } from './use-node-overrides';

export interface TopologyMapProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  model: DiagramModel;
  /** Hub node id; defaults to the first node. */
  center?: string;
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
 * D12 — the operations-room view: hub-and-ring placement, health dots on
 * every waypoint, edges in the theme's signal voice. Built for the dash's
 * FleetMonitor.
 */
export const TopologyMap = forwardRef<HTMLDivElement, TopologyMapProps>(
  (
    {
      model: modelProp,
      center,
      label = 'Topology',
      onNodeSelect,
      draggable,
      persistKey,
      toolbar,
      ...props
    },
    ref,
  ) => {
    const laid = useMemo(() => layoutRing(modelProp, center), [modelProp, center]);
    const { overrides, move, commit, reset } = useNodeOverrides(persistKey);
    const model = useMemo(() => applyNodeOverrides(laid, overrides), [laid, overrides]);
    const bounds = layoutBounds(laid);
    const contentBounds = layoutBounds(model);
    const nodeMap = new Map(model.nodes.map((node) => [node.id, node]));
    const showToolbar = toolbar ?? Boolean(draggable);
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
        {model.edges.map((edge) => (
          <DiagramEdge key={edge.id} edge={edge} nodes={nodeMap} direction="radial" />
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

TopologyMap.displayName = 'TopologyMap';
