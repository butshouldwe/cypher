import { forwardRef, useMemo, type ComponentPropsWithoutRef } from 'react';
import { DiagramCanvas, useDiagram } from './diagram-canvas';
import { DiagramEdge } from './diagram-edge';
import { layoutBounds, layoutLayered } from './layout';
import type { DiagramModel, DiagramNodeModel } from './model';

export interface EREntity {
  id: string;
  label: string;
  attributes: string[];
}
export interface ERRelation {
  from: string;
  to: string;
  label?: string;
}

export interface ERDiagramProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  entities: EREntity[];
  relations: ERRelation[];
  label?: string;
}

const ROW_H = 17;

function EntityTable({ entity, node }: { entity: EREntity; node: DiagramNodeModel }) {
  const { grammar } = useDiagram();
  const w = node.w ?? 168;
  const h = node.h ?? 40;
  const x = (node.x ?? 0) - w / 2;
  const y = (node.y ?? 0) - h / 2;
  return (
    <g role="img" aria-label={`Entity ${entity.label}`}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={grammar.nodeShape === 'sharp-rect' ? 0 : 5}
        fill="var(--cy-diagram-node-bg)"
        stroke="var(--cy-diagram-node-border)"
        strokeWidth={grammar.nodeBorderWidth}
      />
      <rect
        x={x}
        y={y}
        width={w}
        height={24}
        rx={grammar.nodeShape === 'sharp-rect' ? 0 : 5}
        fill="var(--cy-accent-soft)"
      />
      <text
        x={x + w / 2}
        y={y + 16}
        textAnchor="middle"
        fontFamily="var(--cy-diagram-node-font)"
        fontSize={11}
        fontWeight={600}
        fill="var(--cy-ink)"
      >
        {entity.label}
      </text>
      {entity.attributes.map((attribute, index) => (
        <text
          key={attribute}
          x={x + 10}
          y={y + 40 + index * ROW_H}
          fontFamily="var(--cy-font-mono)"
          fontSize={9.5}
          fill="var(--cy-ink-soft)"
        >
          {attribute}
        </text>
      ))}
    </g>
  );
}

/** D16 — entities as printed tables, relations in the theme's edge voice. */
export const ERDiagram = forwardRef<HTMLDivElement, ERDiagramProps>(
  ({ entities, relations, label = 'Entity relationships', ...props }, ref) => {
    const model = useMemo<DiagramModel>(() => {
      const base: DiagramModel = {
        direction: 'LR',
        nodes: entities.map((entity) => ({
          id: entity.id,
          label: entity.label,
          w: 168,
          h: 34 + entity.attributes.length * ROW_H,
        })),
        edges: relations.map((relation, index) => ({
          id: `er-${index}`,
          from: relation.from,
          to: relation.to,
          ...(relation.label !== undefined && { label: relation.label }),
        })),
      };
      return layoutLayered(base);
    }, [entities, relations]);
    const bounds = layoutBounds(model);
    const nodeMap = new Map(model.nodes.map((node) => [node.id, node]));
    return (
      <DiagramCanvas
        ref={ref}
        width={bounds.width}
        height={bounds.height}
        label={label}
        style={{ minHeight: Math.min(520, bounds.height + 20) }}
        {...props}
      >
        {model.edges.map((edge) => (
          <DiagramEdge key={edge.id} edge={edge} nodes={nodeMap} direction="LR" />
        ))}
        {model.nodes.map((node) => (
          <EntityTable
            key={node.id}
            node={node}
            entity={entities.find((entity) => entity.id === node.id)!}
          />
        ))}
      </DiagramCanvas>
    );
  },
);

ERDiagram.displayName = 'ERDiagram';
