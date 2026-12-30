import { useEffect, useState } from 'react';
import { useDiagramParts } from './diagram-canvas';
import type { DiagramEdgeModel, DiagramNodeModel } from './model';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof matchMedia === 'function' && matchMedia(REDUCED_MOTION_QUERY).matches,
  );
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const media = matchMedia(REDUCED_MOTION_QUERY);
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener?.('change', sync);
    return () => media.removeEventListener?.('change', sync);
  }, []);
  return reduced;
}

export interface DiagramEdgeProps {
  edge: DiagramEdgeModel;
  nodes: Map<string, DiagramNodeModel>;
  /** 'radial' trims a straight center line at each node's boundary (ring layouts). */
  direction?: 'TD' | 'LR' | 'radial';
  treatment?: { color?: string; dim?: boolean } | null;
  emphasis?: 'normal' | 'active' | 'dim';
}

/*
 * D3 — the connection, in the theme's voice: solid ink (core), animated
 * flow dashes (cypher), strict dashed signal (architect), winged
 * route-trace (hermes), warm solid (teaching). Reduced motion omits the
 * indefinite SMIL timeline and follows live preference changes.
 */
export function DiagramEdge({
  edge,
  nodes,
  direction = 'TD',
  treatment,
  emphasis = 'normal',
}: DiagramEdgeProps) {
  const { grammar, ids } = useDiagramParts();
  const reducedMotion = usePrefersReducedMotion();
  const edgeColor = treatment?.color ?? 'var(--cy-diagram-edge)';
  const faded = emphasis === 'dim' || treatment?.dim;
  const active = emphasis === 'active';
  const from = nodes.get(edge.from);
  const to = nodes.get(edge.to);
  if (!from || !to) return null;
  const fh = (from.h ?? 46) / 2;
  const th = (to.h ?? 46) / 2;
  const fw = (from.w ?? 148) / 2;
  const tw = (to.w ?? 148) / 2;
  const fx = from.x ?? 0;
  const fy = from.y ?? 0;
  const tx = to.x ?? 0;
  const ty = to.y ?? 0;

  let path: string;
  let label = { x: 0, y: 0, anchor: 'start' as 'start' | 'middle' };

  if (direction === 'radial') {
    // Straight center-to-center line trimmed at each node's boundary so the
    // arrowhead lands on the node from any approach angle.
    const dx = tx - fx;
    const dy = ty - fy;
    const length = Math.hypot(dx, dy) || 1;
    const ux = dx / length;
    const uy = dy / length;
    const boundary = (halfW: number, halfH: number) =>
      Math.min(halfW / Math.max(Math.abs(ux), 1e-9), halfH / Math.max(Math.abs(uy), 1e-9));
    const start = boundary(fw, fh) + 2;
    const end = boundary(tw, th) + 9;
    const sx = fx + ux * start;
    const sy = fy + uy * start;
    const ex = tx - ux * end;
    const ey = ty - uy * end;
    path = `M${sx},${sy} L${ex},${ey}`;
    label = { x: (sx + ex) / 2, y: (sy + ey) / 2 - 6, anchor: 'middle' };
  } else if (direction === 'LR') {
    const sx1 = fx + fw;
    const sx2 = tx - tw - 8;
    if (Math.abs(fy - ty) < 1 && sx2 - sx1 > 120) {
      // Same-row skip edge: bow below the row so it never hides under the
      // spine of intermediate nodes; land on the target's bottom face so the
      // arrowhead never stacks on the straight edge's anchor.
      const bow = fh * 1.5 + 12;
      const ex = tx;
      const ey = ty + th + 9;
      path = `M${sx1},${fy} C${sx1 + (tx - sx1) * 0.3},${fy + bow} ${ex},${fy + bow} ${ex},${ey}`;
      label = { x: (sx1 + tx) / 2, y: fy + bow * 0.75 + 11, anchor: 'middle' };
    } else {
      path = `M${sx1},${fy} C${(sx1 + sx2) / 2},${fy} ${(sx1 + sx2) / 2},${ty} ${sx2},${ty}`;
      label = { x: (fx + tx) / 2, y: (fy + ty) / 2 - 6, anchor: 'middle' };
    }
  } else {
    const y1 = fy + fh;
    const y2 = ty - th - 8;
    if (Math.abs(fx - tx) < 1 && y2 - y1 > 120) {
      // Same-column skip edge: bow it sideways past the node silhouettes and
      // land on the target's right face so the arrowhead never stacks on the
      // straight edge's top-center anchor.
      const bow = fw * 1.5 + 12;
      const ex = tx + tw + 9;
      const ey = ty;
      path = `M${fx},${y1} C${fx + bow},${y1 + (ey - y1) * 0.3} ${fx + bow},${ey} ${ex},${ey}`;
      label = { x: fx + bow * 0.75 + 8, y: (y1 + ey) / 2, anchor: 'start' };
    } else {
      path = `M${fx},${y1} C${fx},${(y1 + y2) / 2} ${tx},${(y1 + y2) / 2} ${tx},${y2}`;
      label = { x: (fx + tx) / 2 + 8, y: (y1 + y2) / 2 - 6, anchor: 'start' };
    }
  }

  const dashed = grammar.edgeStyle === 'dashed' || edge.kind === 'weak';
  const animated = !reducedMotion && grammar.edgeAnimation !== 'none' && edge.kind !== 'weak';
  const width = edge.kind === 'strong' ? 2.2 : 1.5;

  return (
    <g>
      <path
        d={path}
        fill="none"
        stroke={edgeColor}
        strokeWidth={active ? width + 0.8 : width}
        opacity={faded ? 0.18 : edge.kind === 'weak' ? 0.55 : 1}
        strokeDasharray={
          animated && grammar.edgeAnimation === 'flow'
            ? '7 5'
            : animated && grammar.edgeAnimation === 'route-trace'
              ? '1.5 7'
              : dashed
                ? '6 5'
                : undefined
        }
        strokeLinecap={grammar.edgeAnimation === 'route-trace' ? 'round' : undefined}
        markerEnd={`url(#${ids.arrow})`}
      >
        {animated && (
          <animate
            attributeName="stroke-dashoffset"
            from={grammar.edgeAnimation === 'route-trace' ? 17 : 24}
            to="0"
            dur={grammar.edgeAnimation === 'route-trace' ? '1.1s' : '1.6s'}
            repeatCount="indefinite"
          />
        )}
      </path>
      {edge.label && (
        <text
          x={label.x}
          y={label.y}
          textAnchor={label.anchor}
          fontFamily="var(--cy-diagram-label-font)"
          fontSize={9.5}
          letterSpacing="0.08em"
          fill="var(--cy-ink-muted)"
        >
          {edge.label.toUpperCase()}
        </text>
      )}
    </g>
  );
}

DiagramEdge.displayName = 'DiagramEdge';
