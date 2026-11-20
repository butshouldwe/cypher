import { sankey, sankeyLinkHorizontal } from 'd3-sankey';
import { forwardRef, useMemo, type ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';
import { chartColor } from '../components/charts/chart-color-scale';

export interface SankeyNodeModel {
  id: string;
  label?: string;
}
export interface SankeyLinkModel {
  from: string;
  to: string;
  value: number;
}

export interface SankeyDiagramProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  nodes: SankeyNodeModel[];
  links: SankeyLinkModel[];
  height?: number;
  label?: string;
  format?: (value: number) => string;
}

/*
 * D17 — flow volumes: d3-sankey geometry under theme paints. Built for
 * the dash ProviderUsage token-flow view.
 */
export const SankeyDiagram = forwardRef<HTMLDivElement, SankeyDiagramProps>(
  (
    {
      nodes,
      links,
      height = 320,
      label = 'Flow diagram',
      format = (value) => value.toLocaleString(),
      className,
      ...props
    },
    ref,
  ) => {
    const width = 720;
    const layout = useMemo(() => {
      const generator = sankey<{ id: string; label?: string }, { value: number }>()
        .nodeId((node) => node.id)
        .nodeWidth(14)
        .nodePadding(18)
        .extent([
          [8, 8],
          [width - 8, height - 8],
        ]);
      return generator({
        nodes: nodes.map((node) => ({ ...node })),
        links: links.map((link) => ({ source: link.from, target: link.to, value: link.value })),
      });
    }, [nodes, links, height]);
    const path = sankeyLinkHorizontal();
    return (
      <div
        ref={ref}
        role="img"
        aria-label={label}
        className={cn(
          'w-full overflow-x-auto rounded-surface border border-line bg-paper p-3',
          className,
        )}
        {...props}
      >
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" style={{ display: 'block' }}>
          {layout.links.map((link, index) => (
            <path
              key={index}
              d={path(link) ?? ''}
              fill="none"
              stroke={chartColor((link.source as { index?: number }).index ?? 0)}
              strokeOpacity={0.35}
              strokeWidth={Math.max(1.5, link.width ?? 1)}
            />
          ))}
          {layout.nodes.map((node, index) => (
            <g key={node.id}>
              <rect
                x={node.x0}
                y={node.y0}
                width={(node.x1 ?? 0) - (node.x0 ?? 0)}
                height={Math.max(2, (node.y1 ?? 0) - (node.y0 ?? 0))}
                fill={chartColor(index)}
                rx={1}
              />
              <text
                x={(node.x0 ?? 0) < width / 2 ? (node.x1 ?? 0) + 7 : (node.x0 ?? 0) - 7}
                y={((node.y0 ?? 0) + (node.y1 ?? 0)) / 2}
                dy="0.35em"
                textAnchor={(node.x0 ?? 0) < width / 2 ? 'start' : 'end'}
                fontFamily="var(--cy-diagram-label-font)"
                fontSize={10}
                fill="var(--cy-ink)"
              >
                {node.label ?? node.id}
                <tspan fill="var(--cy-ink-faint)"> {format(node.value ?? 0)}</tspan>
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  },
);

SankeyDiagram.displayName = 'SankeyDiagram';
