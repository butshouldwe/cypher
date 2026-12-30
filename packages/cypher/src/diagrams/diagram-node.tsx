import {
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { nodePath } from './shapes';
import { useDiagramParts } from './diagram-canvas';
import type { LensTreatment } from './lens';
import type { DiagramNodeModel } from './model';

const STATUS_COLOR: Record<string, string> = {
  ok: 'var(--cy-affirm)',
  warn: 'var(--cy-status-proposed)',
  error: 'var(--cy-flag)',
  idle: 'var(--cy-ink-faint)',
};

export interface DiagramNodeProps extends Omit<ComponentPropsWithoutRef<'g'>, 'onSelect'> {
  node: DiagramNodeModel;
  selected?: boolean;
  onSelect?: ((id: string) => void) | undefined;
  /** Lens overlay treatment. */
  treatment?: LensTreatment | null | undefined;
  /** Path-trace emphasis: 'active' on-path, 'dim' off-path. */
  emphasis?: 'normal' | 'active' | 'dim';
  /** Allow repositioning: pointer drag, or arrow keys when focused (Shift = coarse). */
  movable?: boolean | undefined;
  /** Receives the node's new center while it moves. */
  onMove?: (id: string, x: number, y: number) => void;
  /** Fires when a move gesture settles — persist positions here. */
  onMoveEnd?: () => void;
}

/*
 * D2 — the waypoint. Its silhouette comes from the live theme's grammar:
 * rounded (core), sharp-rect (cypher), chamfered (architect), hexagon
 * (hermes), pill (teaching). Decisions render as diamonds everywhere —
 * a gate is a gate in any world.
 */
export function DiagramNode({
  node,
  selected,
  onSelect,
  treatment,
  emphasis = 'normal',
  movable,
  onMove,
  onMoveEnd,
  ...props
}: DiagramNodeProps) {
  const { grammar, zoomRef } = useDiagramParts();
  const [focused, setFocused] = useState(false);
  const drag = useRef<{
    pointer: number;
    clientX: number;
    clientY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const canMove = Boolean(movable && onMove);
  const dimmed = emphasis === 'dim' || treatment?.dim;
  const active = selected || emphasis === 'active' || (canMove && focused);
  const stroke =
    treatment?.color ?? (active ? 'var(--cy-accent)' : 'var(--cy-diagram-node-border)');
  const fill = treatment?.fill ?? 'var(--cy-diagram-node-bg)';
  const w = node.w ?? 148;
  const h = node.h ?? 46;
  const shape =
    node.kind === 'decision' ? 'diamond' : node.kind === 'store' ? 'cylinder' : grammar.nodeShape;
  // Wrap by what actually fits at the theme's font size, not a fixed count.
  const maxChars = Math.max(8, Math.floor((w - 14) / (grammar.nodeFontSize * 0.58)));
  const rows = wrap(node.label, maxChars).slice(0, 2);

  const onPointerDown = canMove
    ? (event: PointerEvent<SVGGElement>) => {
        if (event.button !== 0) return;
        event.stopPropagation();
        event.currentTarget.setPointerCapture?.(event.pointerId);
        drag.current = {
          pointer: event.pointerId,
          clientX: event.clientX,
          clientY: event.clientY,
          originX: node.x ?? 0,
          originY: node.y ?? 0,
          moved: false,
        };
      }
    : undefined;
  const onPointerMove = canMove
    ? (event: PointerEvent<SVGGElement>) => {
        const state = drag.current;
        if (!state || state.pointer !== event.pointerId) return;
        const dx = event.clientX - state.clientX;
        const dy = event.clientY - state.clientY;
        if (!state.moved && Math.hypot(dx, dy) < 3) return;
        state.moved = true;
        onMove!(
          node.id,
          state.originX + dx / zoomRef.current,
          state.originY + dy / zoomRef.current,
        );
      }
    : undefined;
  const endDrag = canMove
    ? (event: PointerEvent<SVGGElement>) => {
        const state = drag.current;
        if (!state) return;
        drag.current = null;
        if (event.currentTarget.hasPointerCapture?.(state.pointer)) {
          event.currentTarget.releasePointerCapture(state.pointer);
        }
        if (state.moved) {
          suppressClick.current = true;
          onMoveEnd?.();
        }
      }
    : undefined;
  const onKeyDown = canMove
    ? (event: KeyboardEvent<SVGGElement>) => {
        const step = event.shiftKey ? 32 : 8;
        const deltas: Record<string, [number, number]> = {
          ArrowLeft: [-step, 0],
          ArrowRight: [step, 0],
          ArrowUp: [0, -step],
          ArrowDown: [0, step],
        };
        const delta = deltas[event.key];
        if (delta) {
          event.preventDefault();
          event.stopPropagation();
          onMove!(node.id, (node.x ?? 0) + delta[0], (node.y ?? 0) + delta[1]);
          onMoveEnd?.();
        } else if ((event.key === 'Enter' || event.key === ' ') && onSelect) {
          event.preventDefault();
          onSelect(node.id);
        }
      }
    : undefined;

  return (
    <g
      transform={`translate(${(node.x ?? 0) - w / 2},${(node.y ?? 0) - h / 2})`}
      role={canMove ? 'button' : 'img'}
      tabIndex={canMove ? 0 : undefined}
      aria-roledescription={canMove ? 'movable node' : undefined}
      aria-label={`${node.label}${node.status ? `, ${node.status}` : ''}`}
      style={{
        cursor: canMove ? 'grab' : onSelect ? 'pointer' : undefined,
        opacity: dimmed ? 0.28 : 1,
        transition: 'opacity var(--cy-dur-base) var(--cy-ease)',
      }}
      className="outline-none"
      onClick={() => onSelect?.(node.id)}
      onClickCapture={(event) => {
        // A completed drag must not read as a click (select / trace).
        if (suppressClick.current) {
          suppressClick.current = false;
          event.stopPropagation();
          event.preventDefault();
        }
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKeyDown}
      onFocus={canMove ? () => setFocused(true) : undefined}
      onBlur={canMove ? () => setFocused(false) : undefined}
      {...props}
    >
      {treatment?.intensity != null && (
        <path
          d={nodePath(shape, w, h)}
          fill={stroke}
          fillOpacity={0.1 + treatment.intensity * 0.28}
        />
      )}
      <path
        d={nodePath(shape, w, h)}
        fill={fill}
        stroke={stroke}
        strokeWidth={active ? grammar.nodeBorderWidth + 1 : grammar.nodeBorderWidth}
      />
      {treatment?.badge && (
        <g transform={`translate(${w - 4},${-6})`}>
          <rect
            x={-16}
            y={-2}
            width={20}
            height={13}
            rx={3}
            fill={treatment.color ?? 'var(--cy-flag)'}
          />
          <text
            x={-6}
            y={7.5}
            textAnchor="middle"
            fontFamily="var(--cy-font-mono)"
            fontSize={7}
            fontWeight={700}
            fill="var(--cy-surface-paper)"
            letterSpacing="0.04em"
          >
            {treatment.badge}
          </text>
        </g>
      )}
      {node.status && (
        <circle cx={w - 9} cy={9} r={4} fill={STATUS_COLOR[node.status]}>
          {node.status === 'error' && (
            <animate attributeName="opacity" values="1;0.3;1" dur="1.2s" repeatCount="indefinite" />
          )}
        </circle>
      )}
      {rows.map((row, index) => (
        <text
          key={index}
          x={w / 2}
          y={h / 2 + (index - (rows.length - 1) / 2) * (grammar.nodeFontSize + 3)}
          dy="0.34em"
          textAnchor="middle"
          fontFamily="var(--cy-diagram-node-font)"
          fontSize={grammar.nodeFontSize}
          fill="var(--cy-ink)"
          style={{ pointerEvents: 'none' }}
        >
          {row}
        </text>
      ))}
      {node.meta && (
        <text
          x={w / 2}
          y={h + 13}
          textAnchor="middle"
          fontFamily="var(--cy-diagram-label-font)"
          fontSize={9}
          letterSpacing="0.08em"
          fill="var(--cy-ink-faint)"
        >
          {node.meta.toUpperCase()}
        </text>
      )}
    </g>
  );
}

function wrap(text: string, max: number): string[] {
  const words = text.split(/\s+/);
  const rows: string[] = [];
  for (const word of words) {
    const last = rows[rows.length - 1];
    if (last && (last + ' ' + word).length <= max) rows[rows.length - 1] = `${last} ${word}`;
    else rows.push(word);
  }
  return rows;
}

DiagramNode.displayName = 'DiagramNode';
