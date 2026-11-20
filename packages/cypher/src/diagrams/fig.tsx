/*
 * D20–D24 — the FIG. hand-drawn family: the Phase 0 landing pattern as
 * components. Wobble is a seeded jitter on path sampling — deterministic
 * per node id, so renders are stable. No rough.js dependency.
 */
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

function seeded(seed: string): () => number {
  let h = 2166136261;
  for (const ch of seed) h = (h ^ ch.charCodeAt(0)) * 16777619;
  return () => {
    h = (h * 1103515245 + 12345) & 0x7fffffff;
    return (h / 0x7fffffff - 0.5) * 2;
  };
}

function wobbleRect(x: number, y: number, w: number, h: number, seed: string, amp = 1.6): string {
  const rand = seeded(seed);
  const points: [number, number][] = [];
  const per = 4;
  for (let i = 0; i <= per; i++) points.push([x + (w * i) / per, y]);
  for (let i = 1; i <= per; i++) points.push([x + w, y + (h * i) / per]);
  for (let i = 1; i <= per; i++) points.push([x + w - (w * i) / per, y + h]);
  for (let i = 1; i < per; i++) points.push([x, y + h - (h * i) / per]);
  const jittered = points.map(([px, py]) => [px + rand() * amp, py + rand() * amp]);
  return `M${jittered.map((point) => point.join(',')).join(' L')} Z`;
}

export function wobbleLine(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  seed: string,
  amp = 1.8,
): string {
  const rand = seeded(seed);
  const steps = 6;
  const points = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    const edge = i === 0 || i === steps ? 0 : 1;
    return [x1 + (x2 - x1) * t + rand() * amp * edge, y1 + (y2 - y1) * t + rand() * amp * edge];
  });
  return `M${points.map((point) => point.join(',')).join(' L')}`;
}

export interface FIGCanvasProps extends ComponentPropsWithoutRef<'svg'> {
  width: number;
  height: number;
  label: string;
  children: ReactNode;
}

/** D20 — the hand-drawn sheet. */
export const FIGCanvas = forwardRef<SVGSVGElement, FIGCanvasProps>(
  ({ width, height, label, className, children, ...props }, ref) => (
    <svg
      ref={ref}
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      role="img"
      aria-label={label}
      className={cn('block', className)}
      style={{ maxWidth: width }}
      {...props}
    >
      <defs>
        <marker
          id="cy-fig-arrow"
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="8"
          markerHeight="8"
          orient="auto-start-reverse"
        >
          <path
            d="M1,1 L9,5 L1,9"
            fill="none"
            stroke="var(--cy-accent)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </marker>
      </defs>
      {children}
    </svg>
  ),
);
FIGCanvas.displayName = 'FIGCanvas';

export interface FIGNodeProps {
  id: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  label: string;
  accent?: boolean;
}

/** D21 — a sketched box that never renders the same wobble twice per id. */
export function FIGNode({ id, x, y, w = 132, h = 44, label, accent }: FIGNodeProps) {
  return (
    <g>
      <path
        d={wobbleRect(x, y, w, h, id)}
        fill="var(--cy-surface-paper-raised)"
        stroke={accent ? 'var(--cy-accent)' : 'var(--cy-ink)'}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
      <text
        x={x + w / 2}
        y={y + h / 2}
        dy="0.34em"
        textAnchor="middle"
        fontFamily="var(--cy-font-mono)"
        fontSize={10.5}
        letterSpacing="0.05em"
        fill="var(--cy-ink)"
      >
        {label}
      </text>
    </g>
  );
}

/** D22 — a wobbling connector with the hand-drawn arrow. */
export function FIGEdge({
  id,
  x1,
  y1,
  x2,
  y2,
  dashed,
}: {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  dashed?: boolean;
}) {
  return (
    <path
      d={wobbleLine(x1, y1, x2, y2, id)}
      fill="none"
      stroke="var(--cy-accent)"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeDasharray={dashed ? '6 5' : undefined}
      markerEnd="url(#cy-fig-arrow)"
    />
  );
}

/** D23 — the margin scribble: callout line + annotation text. */
export function FIGAnnotation({
  id,
  x,
  y,
  targetX,
  targetY,
  children,
}: {
  id: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  children: ReactNode;
}) {
  return (
    <g>
      <path
        d={wobbleLine(x, y, targetX, targetY, `${id}-line`, 1.2)}
        fill="none"
        stroke="var(--cy-ink-faint)"
        strokeWidth={1}
        strokeDasharray="2 4"
      />
      <text
        x={x}
        y={y - 6}
        fontFamily="var(--cy-font-body)"
        fontStyle="italic"
        fontSize={12}
        fill="var(--cy-ink-muted)"
        transform={`rotate(-2 ${x} ${y})`}
      >
        {children}
      </text>
    </g>
  );
}

/** D24 — the sketch legend plate. */
export function FIGKey({
  x,
  y,
  entries,
}: {
  x: number;
  y: number;
  entries: { label: string; accent?: boolean }[];
}) {
  const height = entries.length * 20 + 26;
  return (
    <g>
      <path
        d={wobbleRect(x, y, 148, height, 'fig-key')}
        fill="var(--cy-surface-paper)"
        stroke="var(--cy-ink)"
        strokeWidth={1.2}
      />
      <text
        x={x + 10}
        y={y + 17}
        fontFamily="var(--cy-font-mono)"
        fontSize={8.5}
        letterSpacing="0.14em"
        fill="var(--cy-ink-muted)"
      >
        KEY
      </text>
      {entries.map((entry, index) => (
        <g key={index} transform={`translate(${x + 10},${y + 32 + index * 20})`}>
          <path
            d={wobbleLine(0, 0, 18, 0, `key-${index}`)}
            stroke={entry.accent ? 'var(--cy-accent)' : 'var(--cy-ink)'}
            strokeWidth={1.4}
            fill="none"
          />
          <text x={26} y={3.5} fontFamily="var(--cy-font-mono)" fontSize={9} fill="var(--cy-ink)">
            {entry.label}
          </text>
        </g>
      ))}
    </g>
  );
}
