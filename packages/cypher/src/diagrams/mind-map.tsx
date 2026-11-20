import { forwardRef, useMemo, type ComponentPropsWithoutRef } from 'react';
import { DiagramCanvas } from './diagram-canvas';
import { DiagramNode } from './diagram-node';
import { useDiagram } from './diagram-canvas';
import type { DiagramNodeModel } from './model';

export interface MindMapNode {
  label: string;
  children?: MindMapNode[];
}

export interface MindMapProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  root: MindMapNode;
  label?: string;
}

interface Placed {
  node: DiagramNodeModel;
  parent?: DiagramNodeModel;
}

/** D18 — the radial question: center topic, branches fan out. */
export const MindMap = forwardRef<HTMLDivElement, MindMapProps>(
  ({ root, label = 'Mind map', ...props }, ref) => {
    const placed = useMemo<Placed[]>(() => {
      const out: Placed[] = [];
      const cx = 380;
      const cy = 260;
      const center: DiagramNodeModel = {
        id: 'root',
        label: root.label,
        x: cx,
        y: cy,
        w: 150,
        h: 48,
      };
      out.push({ node: center });
      const branches = root.children ?? [];
      branches.forEach((branch, index) => {
        const angle = (index / branches.length) * Math.PI * 2 - Math.PI / 2;
        const bx = cx + Math.cos(angle) * 210;
        const by = cy + Math.sin(angle) * 150;
        const branchNode: DiagramNodeModel = {
          id: `b${index}`,
          label: branch.label,
          x: bx,
          y: by,
          w: 128,
          h: 38,
        };
        out.push({ node: branchNode, parent: center });
        const leaves = branch.children ?? [];
        leaves.forEach((leaf, leafIndex) => {
          const spread = angle + (leafIndex - (leaves.length - 1) / 2) * 0.42;
          out.push({
            node: {
              id: `b${index}-l${leafIndex}`,
              label: leaf.label,
              x: bx + Math.cos(spread) * 150,
              y: by + Math.sin(spread) * 105,
              w: 112,
              h: 32,
            },
            parent: branchNode,
          });
        });
      });
      return out;
    }, [root]);

    return (
      <DiagramCanvas
        ref={ref}
        width={760}
        height={520}
        label={label}
        style={{ minHeight: 480 }}
        {...props}
      >
        <MindMapEdges placed={placed} />
        {placed.map(({ node }) => (
          <DiagramNode key={node.id} node={node} />
        ))}
      </DiagramCanvas>
    );
  },
);

function MindMapEdges({ placed }: { placed: Placed[] }) {
  useDiagram();
  return (
    <>
      {placed
        .filter((entry) => entry.parent)
        .map(({ node, parent }) => (
          <path
            key={node.id}
            d={`M${parent!.x},${parent!.y} Q${(parent!.x! + node.x!) / 2},${(parent!.y! + node.y!) / 2 - 14} ${node.x},${node.y}`}
            fill="none"
            stroke="var(--cy-diagram-edge)"
            strokeWidth={1.4}
            opacity={0.75}
          />
        ))}
    </>
  );
}

MindMap.displayName = 'MindMap';
