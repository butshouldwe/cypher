/*
 * D4/D5/D6/D7/D8 — the small parts: Group (collapsible plate), Label,
 * Legend, Minimap, Toolbar. Kept in one module; each is a few dozen lines.
 */
import {
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import { useDiagram, useDiagramParts } from './diagram-canvas';
import { exportSVG } from './exporter';
import type { DiagramModel, LegendEntry } from './model';

/* D5 — a placed label with the theme's plate behind it. */
export function DiagramLabel({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  const text = String(children);
  const width = text.length * 6.4 + 14;
  return (
    <g transform={`translate(${x - width / 2},${y - 11})`}>
      <rect
        width={width}
        height={20}
        rx={4}
        fill="var(--cy-diagram-label-bg)"
        stroke="var(--cy-line)"
      />
      <text
        x={width / 2}
        y={13.5}
        textAnchor="middle"
        fontFamily="var(--cy-diagram-label-font)"
        fontSize={9.5}
        letterSpacing="0.06em"
        fill="var(--cy-ink-muted)"
      >
        {text}
      </text>
    </g>
  );
}

/* D4 — collapsible node group (SVG-level). */
export function DiagramGroup({
  x,
  y,
  width,
  height,
  label,
  defaultCollapsed = false,
  children,
}: {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  defaultCollapsed?: boolean;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  return (
    <g transform={`translate(${x},${y})`}>
      <rect
        width={collapsed ? 190 : width}
        height={collapsed ? 40 : height}
        rx={9}
        fill="var(--cy-surface-paper-raised)"
        fillOpacity={collapsed ? 1 : 0.45}
        stroke="var(--cy-line-strong)"
        strokeDasharray="6 5"
        style={{ transition: 'all var(--cy-dur-base) var(--cy-ease)' }}
      />
      <g
        style={{ cursor: 'pointer' }}
        onClick={() => setCollapsed((prev) => !prev)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setCollapsed((prev) => !prev);
          }
        }}
        tabIndex={0}
        role="button"
        aria-expanded={!collapsed}
        aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${label}`}
      >
        <text
          x={12}
          y={22}
          fontFamily="var(--cy-diagram-label-font)"
          fontSize={9.5}
          letterSpacing="0.12em"
          fill="var(--cy-ink-muted)"
        >
          {collapsed ? '▸' : '▾'} {label.toUpperCase()}
        </text>
      </g>
      {!collapsed && children}
    </g>
  );
}

/* D6 — auto legend from a model's node kinds + statuses. */
export function DiagramLegend({
  model,
  extra = [],
  className,
  ...props
}: { model?: DiagramModel; extra?: LegendEntry[] } & ComponentPropsWithoutRef<'div'>) {
  const entries: LegendEntry[] = [...extra];
  if (model) {
    const statuses = [
      ...new Set(model.nodes.map((node) => node.status).filter(Boolean)),
    ] as string[];
    for (const status of statuses)
      entries.push({
        swatch: 'status',
        label: status,
        status: status as Exclude<LegendEntry['status'], undefined>,
      });
    if (model.edges.some((edge) => edge.kind === 'weak'))
      entries.push({ swatch: 'edge', label: 'weak link' });
  }
  const statusColor: Record<string, string> = {
    ok: 'var(--cy-affirm)',
    warn: 'var(--cy-status-proposed)',
    error: 'var(--cy-flag)',
    idle: 'var(--cy-ink-faint)',
  };
  return (
    <div className={cn('flex flex-wrap items-center gap-x-5 gap-y-1.5', className)} {...props}>
      {entries.map((entry, index) => (
        <span
          key={index}
          className="inline-flex items-center gap-1.5 font-mono text-[0.64rem] tracking-[0.08em] text-ink-muted uppercase"
        >
          {entry.swatch === 'status' ? (
            <span
              className="size-2 rounded-full"
              style={{ background: statusColor[entry.status ?? 'idle'] }}
            />
          ) : entry.swatch === 'edge' ? (
            <span className="h-0 w-5 border-t border-dashed border-line-strong" />
          ) : (
            <span className="size-2.5 rounded-[2px] border border-line-strong bg-paper-raised" />
          )}
          {entry.label}
        </span>
      ))}
    </div>
  );
}

/*
 * D8 — zoom / fit / reset-layout / export controls. An HTML overlay
 * floated over the sheet — pass it to DiagramCanvas via `controls`.
 */
export function DiagramToolbar({
  exportable,
  onResetLayout,
  className,
}: {
  exportable?: boolean;
  onResetLayout?: (() => void) | undefined;
  className?: string;
}) {
  const { zoomBy, fit, svgRef } = useDiagramParts();
  // size-7 visual, 44px effective tap target via the ::after inset.
  const button =
    "relative inline-flex size-7 cursor-pointer items-center justify-center rounded-control border border-line-strong bg-paper-raised font-mono text-[0.72rem] text-ink-muted transition-colors duration-[var(--cy-dur-fast)] ease-cy after:absolute after:-inset-2 after:content-[''] hover:border-ink hover:text-ink";
  return (
    <div
      role="toolbar"
      aria-label="Diagram controls"
      className={cn('absolute top-2 right-2 flex gap-2', className)}
    >
      <button type="button" aria-label="Zoom in" className={button} onClick={() => zoomBy(1.15)}>
        +
      </button>
      <button type="button" aria-label="Zoom out" className={button} onClick={() => zoomBy(0.87)}>
        −
      </button>
      <button type="button" aria-label="Fit diagram to view" className={button} onClick={fit}>
        ⤢
      </button>
      {onResetLayout && (
        <button type="button" aria-label="Reset layout" className={button} onClick={onResetLayout}>
          ↺
        </button>
      )}
      {exportable && (
        <button
          type="button"
          aria-label="Export SVG"
          className={button}
          onClick={() => svgRef.current && exportSVG(svgRef.current)}
        >
          ↓
        </button>
      )}
    </div>
  );
}

/*
 * D7 — minimap: a pinned, scaled ghost of the whole sheet with a live
 * window showing the visible region. Drag (or click) anywhere on it to
 * pan the main view there. Rendered as an HTML overlay so it holds the
 * corner through pan and zoom, unlike the content it mirrors.
 *
 * It is a pointer convenience layered over the fully keyboard-accessible
 * pan (arrows) and the toolbar's fit control — nothing here that those
 * don't already do — so the whole overlay is aria-hidden and carries no
 * focusable target.
 */
export function DiagramMinimap({ model }: { model: DiagramModel }) {
  const { host, viewport, nudge, content } = useDiagram();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragging = useRef<number | null>(null);

  // The ghost covers the CURRENT content bounds region (it can shift when
  // nodes are dragged or differently positioned overrides load), so every
  // coordinate is rebased by the content origin before mapping to minimap units.
  const sheetW = Math.max(content.width, 1);
  const sheetH = Math.max(content.height, 1);
  const scale = Math.min(132 / sheetW, 96 / sheetH);
  const w = sheetW * scale;
  const h = sheetH * scale;

  // The visible content region, rebased into minimap units. The SVG viewBox
  // clips it, so an over-zoomed-out window simply fills the frame.
  const window = {
    x: (-viewport.x / viewport.zoom - content.x) * scale,
    y: (-viewport.y / viewport.zoom - content.y) * scale,
    w: (host.width / viewport.zoom) * scale,
    h: (host.height / viewport.zoom) * scale,
  };

  // Center the main viewport on the content point under a minimap pointer.
  const panTo = (event: ReactPointerEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = (event.clientX - rect.left) / scale + content.x;
    const cy = (event.clientY - rect.top) / scale + content.y;
    nudge((prev) => ({
      ...prev,
      x: host.width / 2 - cx * prev.zoom,
      y: host.height / 2 - cy * prev.zoom,
    }));
  };
  const endDrag = (event: ReactPointerEvent<SVGSVGElement>) => {
    event.stopPropagation();
    if (dragging.current === event.pointerId) dragging.current = null;
  };

  return (
    <div aria-hidden className="absolute right-2 bottom-2">
      <svg
        ref={svgRef}
        data-cy-minimap=""
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        className="cursor-pointer touch-none rounded-plate border border-line-strong bg-paper-raised shadow-[var(--cy-shadow-raised)]"
        onPointerDown={(event) => {
          event.stopPropagation();
          if (event.button !== 0) return;
          dragging.current = event.pointerId;
          event.currentTarget.setPointerCapture?.(event.pointerId);
          panTo(event);
        }}
        onPointerMove={(event) => {
          event.stopPropagation();
          if (dragging.current !== event.pointerId) return;
          if (event.buttons === 0) {
            dragging.current = null;
            return;
          }
          panTo(event);
        }}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
      >
        {model.nodes.map((node) => {
          const gw = Math.max(3.5, (node.w ?? 120) * scale);
          const gh = Math.max(2, (node.h ?? 34) * scale);
          return (
            <rect
              key={node.id}
              data-cy-minimap-node={node.id}
              x={((node.x ?? 0) - content.x) * scale - gw / 2}
              y={((node.y ?? 0) - content.y) * scale - gh / 2}
              width={gw}
              height={gh}
              rx={1}
              fill="var(--cy-accent)"
              opacity={0.85}
            />
          );
        })}
        <rect
          data-cy-minimap-window=""
          x={window.x}
          y={window.y}
          width={window.w}
          height={window.h}
          fill="var(--cy-ink)"
          fillOpacity={0.08}
          stroke="var(--cy-ink)"
          strokeWidth={1}
        />
      </svg>
    </div>
  );
}
