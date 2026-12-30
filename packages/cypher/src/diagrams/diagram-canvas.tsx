import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type PointerEvent,
  type ReactNode,
  type WheelEvent,
} from 'react';
import { cn } from '@/lib/cn';
import { grammarFor, liveThemeOf, type DiagramGrammar } from './grammar';
import { fitViewport } from './layout';

export interface DiagramViewport {
  x: number;
  y: number;
  zoom: number;
}

interface CanvasContextValue {
  grammar: DiagramGrammar;
  ids: { arrow: string; grid: string };
  viewport: DiagramViewport;
  setViewport: (next: DiagramViewport | ((prev: DiagramViewport) => DiagramViewport)) => void;
  /** Set the viewport by hand and keep it — auto-fit stops overriding it. */
  nudge: (next: DiagramViewport | ((prev: DiagramViewport) => DiagramViewport)) => void;
  /** Zoom around the canvas center (toolbar / keyboard). */
  zoomBy: (factor: number) => void;
  /** Re-frame the content inside the host and resume auto-fit. */
  fit: () => void;
  size: { width: number; height: number };
  /** The resolved content bounds (origin + extent) the canvas frames. */
  content: { x: number; y: number; width: number; height: number };
  /** The framed host box in CSS px (the SVG viewBox): width tracks the host. */
  host: { width: number; height: number };
  svgRef: React.RefObject<SVGSVGElement | null>;
}

type DiagramParts = Pick<CanvasContextValue, 'grammar' | 'ids' | 'zoomBy' | 'fit' | 'svgRef'> & {
  zoomRef: React.RefObject<number>;
};
const PartsContext = createContext<DiagramParts | null>(null);
export function useDiagramParts(): DiagramParts {
  const parts = useContext(PartsContext);
  if (!parts) throw new Error('Diagram parts must render inside <DiagramCanvas>');
  return parts;
}

const CanvasContext = createContext<CanvasContextValue | null>(null);
export const useDiagram = () => {
  const value = useContext(CanvasContext);
  if (!value) throw new Error('Diagram parts must render inside <DiagramCanvas>');
  return value;
};

export interface DiagramCanvasProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** Logical drawing size; the viewport frames it inside the host. */
  width: number;
  height: number;
  contentBounds?: { x: number; y: number; width: number; height: number };
  label: string;
  /** Disable wheel-zoom / drag-pan. */
  static?: boolean;
  /** HTML overlay (toolbar etc.) floated over the sheet. */
  controls?: ReactNode;
  children: ReactNode;
}

const clampZoom = (zoom: number) => Math.min(3, Math.max(0.2, zoom));
type ContentBounds = { x: number; y: number; width: number; height: number };
const frameBounds = (bounds: ContentBounds, host: { width: number; height: number }) => {
  const next = fitViewport(bounds, host);
  return {
    ...next,
    x: next.x - bounds.x * next.zoom,
    y: next.y - bounds.y * next.zoom,
  };
};

/*
 * D1 — the sheet every diagram draws on: theme grid, pan (drag), zoom
 * (wheel / toolbar), grammar context for all child parts. The viewBox
 * tracks the host's real width (1 SVG unit = 1 CSS px) and the content
 * auto-fits into it — small diagrams scale up (capped), large ones scale
 * down, nothing strands in a corner. Manual pan/zoom suspends auto-fit;
 * `0` / the fit control resumes it. Keyboard: arrows pan, +/- zoom,
 * 0 fits.
 */
export const DiagramCanvas = forwardRef<HTMLDivElement, DiagramCanvasProps>(
  (
    {
      width,
      height,
      contentBounds,
      label,
      static: isStatic,
      controls,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const svgRef = useRef<SVGSVGElement | null>(null);
    const [grammar, setGrammar] = useState<DiagramGrammar>(() => grammarFor('core'));
    const [hostWidth, setHostWidth] = useState(0);
    const hostW = hostWidth || Math.max(width, 320);
    // Memoized so the context value and the auto-fit effect can depend on the
    // object; callers memoize their bounds, and a fresh-but-equal object from a
    // caller at worst refits to the same values.
    const content = useMemo(
      () => contentBounds ?? { x: 0, y: 0, width, height },
      [contentBounds, width, height],
    );
    const contentRef = useRef(content);
    useLayoutEffect(() => {
      contentRef.current = content;
    }, [content]);
    const [viewport, setViewport] = useState<DiagramViewport>(() =>
      frameBounds(content, { width: Math.max(width, 320), height }),
    );
    const userAdjusted = useRef(false);
    // True between a descendant pointerdown and the next pointerup/cancel: a
    // user-driven gesture (e.g. node drag) must not re-frame the viewport
    // mid-gesture. Bounds updates arriving while interacting are DEFERRED and
    // replayed once the gesture ends (a programmatic update must not be lost).
    const interacting = useRef(false);
    const deferredFit = useRef(false);
    // Pointer that owns the current interaction when no canvas drag is stored
    // (e.g. a descendant node drag that stopped propagation) — reviews 862/871/872.
    const activePointer = useRef<number | undefined>(undefined);
    const [fitEpoch, setFitEpoch] = useState(0);
    const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
    const ids = useMemo(() => ({ arrow: `cy-dg-arrow-${uid}`, grid: `cy-dg-grid-${uid}` }), [uid]);
    const dragRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
    const panning = useRef(false);

    useEffect(() => {
      const host = hostRef.current;
      if (!host) return;
      const apply = () => setGrammar(grammarFor(liveThemeOf(host)));
      apply();
      const observer = new MutationObserver(apply);
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['data-theme'],
        subtree: true,
      });
      return () => observer.disconnect();
    }, []);

    useEffect(() => {
      const host = hostRef.current;
      if (!host || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver((entries) => {
        const w = entries[0]?.contentRect.width;
        if (w) setHostWidth(w);
      });
      observer.observe(host);
      return () => observer.disconnect();
    }, []);

    // Ends the active gesture through identity-aware cleanup — shared by the
    // window listeners and lost-pointer-capture (reviews 862/867). Replays a
    // deferred bounds fit so a programmatic update is never lost.
    const endGesture = useCallback((event: Event | { pointerId?: number }) => {
      const drag = dragRef.current;
      const pointerId = (event as unknown as { pointerId?: number }).pointerId;
      // Only the gesture's own pointer ends it — whether the canvas owns the
      // drag or a descendant does (reviews 862/867/871/872).
      const owner = drag ? drag.pointerId : activePointer.current;
      if (owner !== undefined && pointerId !== undefined && pointerId !== owner) return;
      activePointer.current = undefined;
      dragRef.current = null;
      panning.current = false;
      interacting.current = false;
      if (deferredFit.current) {
        deferredFit.current = false;
        // Replay the deferred fit after the gesture ends — a programmatic
        // bounds update must not be lost (review 847).
        setFitEpoch((epoch) => epoch + 1);
      }
    }, []);

    useEffect(() => {
      const host = hostRef.current;
      if (!host) return;
      const mark = (event: Event) => {
        interacting.current = true;
        const pointerId = (event as unknown as { pointerId?: number }).pointerId;
        const target = (event as { target?: unknown }).target;
        // Only descendant-originated gestures claim the owner ref; canvas
        // presses are owned by the drag ref (reviews 872/873).
        if (
          target !== host &&
          activePointer.current === undefined &&
          dragRef.current === null &&
          pointerId !== undefined
        ) {
          activePointer.current = pointerId;
        }
      };
      // Capture phase: sees descendant gestures even when children stop propagation.
      host.addEventListener('pointerdown', mark, true);
      window.addEventListener('pointerup', endGesture, true);
      window.addEventListener('pointercancel', endGesture, true);
      return () => {
        host.removeEventListener('pointerdown', mark, true);
        window.removeEventListener('pointerup', endGesture, true);
        window.removeEventListener('pointercancel', endGesture, true);
      };
    }, [endGesture]);

    // Auto-fit on mount, host resize, and content change — until the user
    // takes the viewport over by panning/zooming, or while a pointer
    // gesture on the canvas is still active.
    useEffect(() => {
      if (userAdjusted.current) return;
      if (interacting.current) {
        deferredFit.current = true;
        return;
      }
      setViewport(frameBounds(content, { width: hostW, height }));
    }, [width, height, hostW, content, fitEpoch]);

    const fit = useCallback(() => {
      userAdjusted.current = false;
      setViewport(frameBounds(contentRef.current, { width: hostW, height }));
    }, [height, hostW]);

    const nudge = useCallback<CanvasContextValue['nudge']>((next) => {
      userAdjusted.current = true;
      setViewport(next);
    }, []);

    const zoomAt = useCallback((px: number, py: number, factor: number) => {
      userAdjusted.current = true;
      setViewport((prev) => {
        const zoom = clampZoom(prev.zoom * factor);
        const scale = zoom / prev.zoom;
        return { zoom, x: px - (px - prev.x) * scale, y: py - (py - prev.y) * scale };
      });
    }, []);

    const zoomBy = useCallback(
      (factor: number) => zoomAt(hostW / 2, height / 2, factor),
      [zoomAt, hostW, height],
    );

    /*
     * Pan engages only after the pointer actually moves past a threshold, and
     * we don't capture the pointer until then — so a click reaches the node
     * underneath (click-to-trace) instead of being swallowed by pan-drag.
     */
    const onPointerDown = (event: PointerEvent) => {
      if (isStatic || event.button !== 0) return;
      // Keep the first active pointer; a press that reaches the canvas is
      // canvas-owned though — a same-press descendant claim is provisional
      // until the child stops propagation (reviews 862/872/873/874).
      if (dragRef.current) return;
      if (activePointer.current !== undefined && activePointer.current !== event.pointerId) return;
      activePointer.current = undefined;
      dragRef.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
    };
    const onPointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      if (event.buttons === 0) {
        // Mouse released outside the window: recover through the same
        // identity-aware teardown so the deferred fit replays (review 871).
        endGesture(event);
        return;
      }
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!panning.current && Math.hypot(dx, dy) < 5) return;
      if (!panning.current) {
        panning.current = true;
        userAdjusted.current = true;
        event.currentTarget.setPointerCapture?.(event.pointerId);
      }
      dragRef.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
      setViewport((prev) => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
    };
    const onWheel = (event: WheelEvent) => {
      if (isStatic || !event.ctrlKey) return;
      event.preventDefault();
      const rect = hostRef.current?.getBoundingClientRect();
      const px = rect ? event.clientX - rect.left : hostW / 2;
      const py = rect ? event.clientY - rect.top : height / 2;
      zoomAt(px, py, event.deltaY < 0 ? 1.12 : 0.9);
    };

    // The SVG transform moves the whole sheet. Only drag events need the
    // committed zoom; reading it while rendering would subscribe every node.
    const zoomRef = useRef(viewport.zoom);
    useLayoutEffect(() => {
      zoomRef.current = viewport.zoom;
    }, [viewport.zoom]);
    const parts = useMemo(
      () => ({ grammar, ids, zoomRef, zoomBy, fit, svgRef }),
      [grammar, ids, zoomBy, fit],
    );
    const context = useMemo<CanvasContextValue>(
      () => ({
        grammar,
        ids,
        viewport,
        setViewport,
        nudge,
        zoomBy,
        fit,
        size: { width, height },
        content,
        host: { width: hostW, height },
        svgRef,
      }),
      [grammar, ids, viewport, nudge, zoomBy, fit, width, height, hostW, content],
    );

    const gridDefs = gridPattern(grammar, ids.grid);

    return (
      <CanvasContext.Provider value={context}>
        <div
          ref={(node) => {
            hostRef.current = node;
            if (typeof ref === 'function') ref(node);
            else if (ref) ref.current = node;
          }}
          role="application"
          aria-label={label}
          tabIndex={0}
          onKeyDown={(event) => {
            const step = 32;
            const moves: Record<string, () => void> = {
              ArrowLeft: () => nudge((v) => ({ ...v, x: v.x + step })),
              ArrowRight: () => nudge((v) => ({ ...v, x: v.x - step })),
              ArrowUp: () => nudge((v) => ({ ...v, y: v.y + step })),
              ArrowDown: () => nudge((v) => ({ ...v, y: v.y - step })),
              '+': () => zoomBy(1.15),
              '-': () => zoomBy(0.87),
              '0': fit,
            };
            const move = moves[event.key];
            if (move) {
              event.preventDefault();
              move();
            }
          }}
          className={cn(
            'relative w-full touch-none overflow-hidden rounded-surface border border-line bg-paper select-none',
            !isStatic && 'cursor-grab active:cursor-grabbing',
            className,
          )}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onLostPointerCapture={(event) => endGesture(event.nativeEvent)}
          onWheel={onWheel}
          {...props}
        >
          <svg
            ref={svgRef}
            width="100%"
            height={height}
            viewBox={`0 0 ${hostW} ${height}`}
            data-cy-content={`${content.width} ${content.height}`}
            data-cy-content-origin={`${content.x} ${content.y}`}
            style={{ display: 'block' }}
          >
            <defs>
              {gridDefs}
              <marker
                id={ids.arrow}
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="7.5"
                markerHeight="7.5"
                orient="auto-start-reverse"
              >
                {grammar.arrowHead === 'open' ? (
                  <path
                    d="M1,1 L9,5 L1,9"
                    fill="none"
                    stroke="var(--cy-diagram-edge)"
                    strokeWidth="1.6"
                  />
                ) : (
                  <path d="M0,0 L10,5 L0,10 Z" fill="var(--cy-diagram-edge)" />
                )}
              </marker>
            </defs>
            <rect width="100%" height="100%" fill={`url(#${ids.grid})`} />
            <g
              data-cy-viewport=""
              transform={`translate(${viewport.x + content.x * viewport.zoom},${viewport.y + content.y * viewport.zoom}) scale(${viewport.zoom})`}
            >
              <g data-cy-content-frame="" transform={`translate(${-content.x},${-content.y})`}>
                <PartsContext.Provider value={parts}>{children}</PartsContext.Provider>
              </g>
            </g>
          </svg>
          <PartsContext.Provider value={parts}>{controls}</PartsContext.Provider>
        </div>
      </CanvasContext.Provider>
    );
  },
);

function gridPattern(grammar: DiagramGrammar, gridId: string) {
  const size = grammar.gridSize;
  const color = 'var(--cy-diagram-grid)';
  switch (grammar.grid) {
    case 'bar':
      return (
        <pattern id={gridId} width="100%" height={size} patternUnits="userSpaceOnUse">
          <rect width="100%" height="1" fill={color} />
        </pattern>
      );
    case 'notebook-rule':
      return (
        <pattern id={gridId} width="100%" height={size} patternUnits="userSpaceOnUse">
          <rect width="100%" height="1.2" y={size - 1.2} fill={color} />
        </pattern>
      );
    case 'route-map':
      return (
        <pattern id={gridId} width={size} height={size} patternUnits="userSpaceOnUse">
          <circle cx="1.2" cy="1.2" r="1.2" fill={color} />
          <path d={`M0,${size} L${size},0`} stroke={color} strokeWidth="0.5" opacity="0.5" />
        </pattern>
      );
    case 'dot-matrix':
      return (
        <pattern id={gridId} width={size} height={size} patternUnits="userSpaceOnUse">
          <circle cx="1.4" cy="1.4" r="1.4" fill={color} />
        </pattern>
      );
    default:
      return (
        <pattern id={gridId} width={size} height={size} patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill={color} />
        </pattern>
      );
  }
}

DiagramCanvas.displayName = 'DiagramCanvas';
