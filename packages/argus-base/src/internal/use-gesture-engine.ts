import { useContext, useEffect, useRef } from 'react';
import { createGestureEngine } from './gesture-engine';
import { GestureContext } from './gesture-context';

export interface UseGestureEngineOptions {
  /** The mounted stage/frame DOM nodes — state, not refs (see the callback-ref note on Media's
   * `useState<HTMLDivElement | null>`): the engine must attach exactly when these nodes actually
   * exist, including the empty-gallery-then-populated transition, which a `RefObject` wouldn't
   * signal since its `.current` mutating doesn't re-run an effect. */
  stageEl: HTMLElement | null;
  frameEl: HTMLElement | null;
  onDismiss: () => void;
  /** Zoom/pan state resets whenever this changes — it belongs to one item, not the gallery. */
  activeItemId: string | undefined;
  /** Reset the reused mounted frame across viewer close/open transitions. */
  open: boolean;
}

/**
 * Owns one `GestureEngine` instance for the lifetime of a mounted stage/frame pair, resets it when
 * item or viewer-open identity changes, and publishes its `zoomIn`/`zoomOut` onto the shared
 * `GestureContext` ref so Viewer's keyboard handler can reach it without either part re-rendering.
 */
export function useGestureEngine({
  stageEl,
  frameEl,
  onDismiss,
  activeItemId,
  open,
}: UseGestureEngineOptions): void {
  // "Latest ref" for onDismiss: the engine's identity is tied to the stage/frame DOM nodes, not
  // to onDismiss's own identity (which may change if a consumer passes an inline onOpenChange) —
  // recreating the engine on every such change would tear down an in-progress gesture.
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  const gestureHandleRef = useContext(GestureContext);
  const engineRef = useRef<ReturnType<typeof createGestureEngine> | null>(null);

  useEffect(() => {
    if (!stageEl || !frameEl) return undefined;
    const engine = createGestureEngine({
      stage: stageEl,
      frame: frameEl,
      onDismiss: () => onDismissRef.current(),
    });
    engineRef.current = engine;
    if (gestureHandleRef)
      gestureHandleRef.current = { zoomIn: engine.zoomIn, zoomOut: engine.zoomOut };
    return () => {
      engine.destroy();
      engineRef.current = null;
      if (gestureHandleRef) gestureHandleRef.current = null;
    };
  }, [stageEl, frameEl, gestureHandleRef]);

  useEffect(() => {
    engineRef.current?.reset();
  }, [activeItemId, open]);
}
