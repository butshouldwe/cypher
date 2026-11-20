import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { useArgusBaseContext } from '../internal/context';
import { useGestureEngine } from '../internal/use-gesture-engine';
import type { ArgusBaseItem } from '../types';

export interface MediaProps {
  className?: string;
  /** Explicit error slot — "broken media is a designed absence, not a broken icon." */
  renderError?: (item: ArgusBaseItem) => ReactNode;
}

/**
 * Functional-only: without `touch-action: none` a touch browser may resolve pinch/pan natively
 * before this component's own pointer-event gesture engine ever sees them, double-handling the
 * gesture. Not decorative — same doctrine as Viewer's `FUNCTIONAL_STYLE`.
 */
const STAGE_STYLE: CSSProperties = { touchAction: 'none' };

/** Functional-only: `will-change` hints the compositor to keep this element on its own layer
 * ahead of the first gesture, in service of PRD §6's transform/opacity-only 60fps budget — not a
 * decorative choice. */
const FRAME_STYLE: CSSProperties = { willChange: 'transform' };

/**
 * Renders the active item only. `±1` image neighbors are preloaded as hidden `<img>`s so
 * `Previous`/`Next` don't stall on decode.
 *
 * Owns the gesture engine: `[data-argus-base-media]` (below) is the pointer/wheel capture
 * surface ("the stage"), `[data-argus-base-frame]` is the transform target ("the frame"). Both
 * stamp truthfully: `data-zoomed` on the stage while `scale > 1`, `data-dismissing` (+
 * `--argus-base-dismiss-progress`) on the stage and, mirrored, on the ancestor `[data-argus-base-
 * viewer]` dialog while a swipe-down-to-dismiss drag is live — see `gesture-engine.ts` for why.
 */
export function Media({ className, renderError }: MediaProps) {
  const ctx = useArgusBaseContext('Media');
  const [erroredSources, setErroredSources] = useState<ReadonlySet<string>>(() => new Set());
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);
  const [frameEl, setFrameEl] = useState<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const item = ctx.activeItem;
  const sourceKey = item
    ? `${item.id}\0${item.kind}\0${item.src}\0${item.kind === 'image' ? (item.srcSet ?? '') : ''}`
    : '';

  // Composes the gesture engine's own state-tracked frame with the Aperture's — the ref callback
  // is the one place both need to observe this node attach/detach. A plain ref (not state) is
  // enough for the Aperture's side: it's read once, later, by Root's own effect (see
  // `use-aperture.ts`'s doc comment), never something a re-render needs to react to.
  const setFrameRef = useCallback(
    (node: HTMLDivElement | null) => {
      setFrameEl(node);
      ctx.apertureFrameRef.current = node;
    },
    [ctx.apertureFrameRef],
  );

  // Called unconditionally every render, ahead of the early return below — required by the rules
  // of hooks; only option values (not whether the hook runs) depend on context state.
  useGestureEngine({
    stageEl,
    frameEl,
    onDismiss: ctx.close,
    activeItemId: item?.id,
    open: ctx.open,
  });

  useEffect(() => {
    if (!ctx.open) videoRef.current?.pause();
  }, [ctx.open]);

  if (!item) return null;

  const hasError = erroredSources.has(sourceKey);
  const handleError = () => {
    setErroredSources((current) => new Set(current).add(sourceKey));
  };

  const previousItem = ctx.activeIndex > 0 ? ctx.items[ctx.activeIndex - 1] : undefined;
  const nextItem =
    ctx.activeIndex < ctx.items.length - 1 ? ctx.items[ctx.activeIndex + 1] : undefined;

  return (
    <div
      ref={setStageEl}
      className={className}
      data-argus-base-media=""
      data-kind={item.kind}
      data-error={hasError ? '' : undefined}
      style={STAGE_STYLE}
    >
      <div ref={setFrameRef} data-argus-base-frame="" style={FRAME_STYLE}>
        {hasError ? (
          (renderError?.(item) ?? <div data-argus-base-media-error="">Media failed to load.</div>)
        ) : item.kind === 'image' ? (
          <img
            src={item.src}
            srcSet={item.srcSet}
            sizes={item.sizes}
            alt={item.alt}
            draggable={false}
            decoding="async"
            onError={handleError}
          />
        ) : (
          // ArgusBaseVideoItem carries no track/WebVTT source in Batch A's scope (lint warning
          // below is expected and documented, not suppressed): a consumer adapter supplying real
          // caption tracks is a later concern, not a Media-primitive one.
          <video
            ref={videoRef}
            src={item.src}
            poster={item.poster}
            muted={item.muted}
            playsInline={item.playsInline}
            controls
            onError={handleError}
          />
        )}
      </div>
      {previousItem?.kind === 'image' ? (
        <img
          key={previousItem.id}
          src={previousItem.src}
          alt=""
          aria-hidden="true"
          decoding="async"
          hidden
          data-argus-base-preload=""
        />
      ) : null}
      {nextItem?.kind === 'image' ? (
        <img
          key={nextItem.id}
          src={nextItem.src}
          alt=""
          aria-hidden="true"
          decoding="async"
          hidden
          data-argus-base-preload=""
        />
      ) : null}
    </div>
  );
}
