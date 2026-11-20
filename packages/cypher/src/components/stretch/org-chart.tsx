import { Group } from '@visx/group';
import { hierarchy, Tree } from '@visx/hierarchy';
import { type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { ChartContainer } from '../charts/chart-container';

export interface OrgNode {
  id: string;
  label: string;
  meta?: ReactNode;
  children?: OrgNode[];
}

export interface OrgChartProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  root: OrgNode;
  height?: number;
  onNodeClick?: (id: string) => void;
}

const NODE_W = 128;
const NODE_H = 44;

/** Reporting topology: visx tree layout, plate-styled nodes, trace edges. */
export function OrgChart({ root, height = 360, onNodeClick, className, ...props }: OrgChartProps) {
  return (
    <ChartContainer
      height={height}
      className={cn('rounded-surface border border-line bg-paper', className)}
      {...props}
    >
      {({ width, height: h }) => (
        <svg width={width} height={h} role="img" aria-label={`Org chart rooted at ${root.label}`}>
          <Tree root={hierarchy(root)} size={[width - 32, h - NODE_H - 32]}>
            {(tree) => (
              <Group left={16} top={20}>
                {tree.links().map((link, index) => (
                  <path
                    key={index}
                    d={`M${link.source.x},${link.source.y + NODE_H / 2} C${link.source.x},${
                      (link.source.y + link.target.y) / 2
                    } ${link.target.x},${(link.source.y + link.target.y) / 2} ${link.target.x},${
                      link.target.y - NODE_H / 2
                    }`}
                    fill="none"
                    stroke="var(--cy-line-strong)"
                    strokeWidth={1.2}
                  />
                ))}
                {tree.descendants().map((node) => (
                  <Group key={node.data.id} left={node.x} top={node.y}>
                    <rect
                      x={-NODE_W / 2}
                      y={-NODE_H / 2}
                      width={NODE_W}
                      height={NODE_H}
                      rx={4}
                      fill="var(--cy-surface-paper-raised)"
                      stroke="var(--cy-line-strong)"
                      strokeWidth={1.2}
                      className={onNodeClick ? 'cursor-pointer' : undefined}
                      onClick={() => onNodeClick?.(node.data.id)}
                    />
                    <text
                      textAnchor="middle"
                      dy={node.data.meta ? -2 : 4}
                      fontFamily="var(--cy-font-mono)"
                      fontSize={11}
                      fontWeight={600}
                      fill="var(--cy-ink)"
                      pointerEvents="none"
                    >
                      {node.data.label}
                    </text>
                    {node.data.meta && (
                      <text
                        textAnchor="middle"
                        dy={12}
                        fontFamily="var(--cy-font-mono)"
                        fontSize={9}
                        letterSpacing="0.08em"
                        fill="var(--cy-ink-muted)"
                        pointerEvents="none"
                      >
                        {node.data.meta}
                      </text>
                    )}
                  </Group>
                ))}
              </Group>
            )}
          </Tree>
        </svg>
      )}
    </ChartContainer>
  );
}

OrgChart.displayName = 'OrgChart';
