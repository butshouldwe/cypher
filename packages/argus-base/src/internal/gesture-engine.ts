import {
  clamp,
  clampTranslation,
  contentPointAt,
  dismissProgress,
  distanceBetween,
  midpointOf,
  parseTransformMatrix,
  shouldDismiss,
  translationFor,
  verticalVelocity,
  type Point,
  type VelocitySample,
} from './gesture-math';
import {
  DISMISS_DISTANCE,
  DISMISS_FLICK,
  DISMISS_SCALE_SHRINK,
  DOUBLE_TAP_POSITION_THRESHOLD,
  DOUBLE_TAP_WINDOW_MS,
  DOUBLE_TAP_ZOOM,
  KEYBOARD_ZOOM_FACTOR,
  TAP_MOVE_THRESHOLD,
  VELOCITY_WINDOW_MS,
  WHEEL_ZOOM_SENSITIVITY,
  ZOOM_EPSILON,
  ZOOM_MAX,
  ZOOM_MIN,
} from './gesture-constants';

export interface GestureEngineOptions {
  /** The pointer/wheel capture surface — Media's `[data-argus-base-media]` root. Bounds every
   * clamp; never itself transformed. */
  stage: HTMLElement;
  /** The element the engine writes `transform` to — Media's `[data-argus-base-frame]` wrapper. */
  frame: HTMLElement;
  /** Called once a dismiss gesture clears its verdict. The engine does not close anything itself
   * — Root owns open state; this is just the signal. */
  onDismiss: () => void;
}

export interface GestureEngine {
  /** Removes every listener this engine attached. Call on unmount. */
  destroy: () => void;
  /** Snaps back to `{ scale: 1, tx: 0, ty: 0 }` with no animation — called when the active item
   * changes, since zoom/pan state belongs to one item, not the gallery. */
  reset: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

interface SinglePointerGesture {
  pointerId: number;
  kind: 'pan' | 'dismiss';
  startX: number;
  startY: number;
  startScale: number;
  startTx: number;
  startTy: number;
  samples: VelocitySample[];
  /** Set once total movement crosses TAP_MOVE_THRESHOLD — below that, pointerup is a tap, not a
   * drag, regardless of `kind`. */
  moved: boolean;
}

interface PinchGesture {
  pointerIds: readonly [number, number];
  startDistance: number;
  startScale: number;
  /** The content-space point under the pinch midpoint at gesture start — held fixed under the
   * LIVE midpoint every subsequent frame, which is what makes "zoom anchored at the midpoint" and
   * "pan with midpoint drift" the same formula instead of two features. */
  startContent: Point;
}

/**
 * Creates a framework-agnostic pointer/wheel/keyboard-zoom gesture engine bound to a stage/frame
 * pair. No React, no module-level state — every instance is fully independent, which is what lets
 * multiple `Root`s coexist on one page (PRD §7). All continuous (pointermove/wheel) writes go
 * straight to `frame.style.transform`; nothing here ever touches React state.
 */
export function createGestureEngine({
  stage,
  frame,
  onDismiss,
}: GestureEngineOptions): GestureEngine {
  let scale = ZOOM_MIN;
  let tx = 0;
  let ty = 0;

  const pointers = new Map<number, Point>();
  let singlePointer: SinglePointerGesture | null = null;
  let pinch: PinchGesture | null = null;
  let springingBack = false;
  let lastTap: { x: number; y: number; t: number } | null = null;
  let lastZoomedAttr = false;
  let lastDismissingAttr = false;
  let cancelPendingCompletion: (() => void) | null = null;

  // Cached once — the top-layer `<dialog>` this frame lives inside, if any, so the dismiss drag
  // can mirror its progress onto the Viewer's own `::backdrop` for the "viewer dim" feedback the
  // spec asks for. `closest()` rather than a second context: this is a pure DOM relationship
  // (Media is always rendered inside Viewer's dialog in every documented composition), and
  // reaching for it only when a dismiss actually starts avoids paying for it on every mount.
  let viewerDialog: HTMLElement | null | undefined;

  function findViewerDialog(): HTMLElement | null {
    if (viewerDialog === undefined) {
      viewerDialog = stage.closest<HTMLElement>('[data-argus-base-viewer]');
    }
    return viewerDialog;
  }

  function prefersReducedMotion(): boolean {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function isZoomed(): boolean {
    return scale > ZOOM_MIN + ZOOM_EPSILON;
  }

  function stageRect(): DOMRect {
    return stage.getBoundingClientRect();
  }

  /** Converts a viewport-absolute point to stage-center-relative coordinates (this engine's
   * coordinate convention throughout — see gesture-math.ts). */
  function toStageRelative(point: Point): Point {
    const rect = stageRect();
    return { x: point.x - (rect.left + rect.width / 2), y: point.y - (rect.top + rect.height / 2) };
  }

  function frameNaturalSize() {
    // offsetWidth/Height, not getBoundingClientRect — see ClampTranslationInput's doc comment.
    return { width: frame.offsetWidth, height: frame.offsetHeight };
  }

  function stageSize() {
    const rect = stageRect();
    return { width: rect.width, height: rect.height };
  }

  function clampCurrent() {
    const clamped = clampTranslation({
      translation: { x: tx, y: ty },
      scale,
      stageSize: stageSize(),
      frameNaturalSize: frameNaturalSize(),
    });
    tx = clamped.x;
    ty = clamped.y;
  }

  function setBooleanAttr(el: HTMLElement, name: string, value: boolean) {
    if (value) el.setAttribute(name, '');
    else el.removeAttribute(name);
  }

  /** Writes the current camera to the DOM: the frame's transform, plus the truthful data-zoomed /
   * data-dismissing contract on the stage (and, for dismissing, mirrored to the ancestor Viewer
   * dialog for the backdrop-dim recipe). `dismissRatio` is only non-zero mid-dismiss-drag. */
  function applyTransform(dismissRatio = 0) {
    frame.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;

    const zoomed = isZoomed();
    if (zoomed !== lastZoomedAttr) {
      setBooleanAttr(stage, 'data-zoomed', zoomed);
      lastZoomedAttr = zoomed;
    }

    const dismissing = dismissRatio > 0;
    if (dismissing !== lastDismissingAttr) {
      setBooleanAttr(stage, 'data-dismissing', dismissing);
      const dialog = findViewerDialog();
      if (dialog) setBooleanAttr(dialog, 'data-dismissing', dismissing);
      lastDismissingAttr = dismissing;
    }
    if (dismissing) {
      stage.style.setProperty('--argus-base-dismiss-progress', String(dismissRatio));
      findViewerDialog()?.style.setProperty('--argus-base-dismiss-progress', String(dismissRatio));
    } else {
      stage.style.removeProperty('--argus-base-dismiss-progress');
      findViewerDialog()?.style.removeProperty('--argus-base-dismiss-progress');
    }
  }

  /** Continuous handlers call this first — guarantees a hot-path write is never accidentally
   * caught mid-CSS-transition from a prior discrete action (spring-back, double-tap, keyboard). */
  function stopAnyTransition() {
    cancelPendingCompletion?.();
    cancelPendingCompletion = null;
    frame.style.transition = 'none';
  }

  function completeAfterTransition(timeoutMs: number, onDone: () => void) {
    cancelPendingCompletion?.();

    let settled = false;
    let timeoutId: number | undefined;
    const cleanup = () => {
      frame.removeEventListener('transitionend', finish);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
    const cancel = () => {
      if (settled) return;
      settled = true;
      cleanup();
    };
    const settle = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (cancelPendingCompletion === cancel) cancelPendingCompletion = null;
      onDone();
    };
    const finish = (event: TransitionEvent) => {
      // Settle only on the frame's OWN transform transition: a descendant's
      // bubbled transitionend must not dismiss before the frame animation ends.
      if (event.target !== frame || event.propertyName !== 'transform') return;
      settle();
    };

    cancelPendingCompletion = cancel;
    frame.addEventListener('transitionend', finish);
    timeoutId = window.setTimeout(settle, timeoutMs);
  }

  function animateTo(nextScale: number, nextTx: number, nextTy: number, onDone?: () => void) {
    stopAnyTransition();
    scale = nextScale;
    tx = nextTx;
    ty = nextTy;
    if (prefersReducedMotion()) {
      frame.style.transition = 'none';
      applyTransform();
      onDone?.();
      return;
    }
    frame.style.transition = 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)';
    applyTransform();
    completeAfterTransition(220, () => {
      frame.style.transition = 'none';
      onDone?.();
    });
  }

  function zoomToward(anchor: Point, nextScale: number) {
    const clampedScale = clamp(nextScale, ZOOM_MIN, ZOOM_MAX);
    const content = contentPointAt(anchor, scale, { x: tx, y: ty });
    const nextTranslation = translationFor(anchor, content, clampedScale);
    const clamped = clampTranslation({
      translation: nextTranslation,
      scale: clampedScale,
      stageSize: stageSize(),
      frameNaturalSize: frameNaturalSize(),
    });
    return { scale: clampedScale, tx: clamped.x, ty: clamped.y };
  }

  // ---- discrete zoom entry points (keyboard, double-tap) ----

  function zoomIn() {
    const next = zoomToward({ x: 0, y: 0 }, scale * KEYBOARD_ZOOM_FACTOR);
    animateTo(next.scale, next.tx, next.ty);
  }

  function zoomOut() {
    const next = zoomToward({ x: 0, y: 0 }, scale / KEYBOARD_ZOOM_FACTOR);
    animateTo(next.scale, next.tx, next.ty);
  }

  function toggleZoomAt(point: Point) {
    if (isZoomed()) {
      animateTo(ZOOM_MIN, 0, 0);
      return;
    }
    const anchor = toStageRelative(point);
    const next = zoomToward(anchor, DOUBLE_TAP_ZOOM);
    animateTo(next.scale, next.tx, next.ty);
  }

  function handleTapUp(point: Point, now: number) {
    if (
      lastTap &&
      now - lastTap.t <= DOUBLE_TAP_WINDOW_MS &&
      distanceBetween(lastTap, point) <= DOUBLE_TAP_POSITION_THRESHOLD
    ) {
      lastTap = null;
      toggleZoomAt(point);
    } else {
      lastTap = { x: point.x, y: point.y, t: now };
    }
  }

  // ---- single-pointer pan / dismiss ----

  function interruptSpringBackIfAny() {
    if (!springingBack) return;
    const parsed = parseTransformMatrix(getComputedStyle(frame).transform);
    frame.style.transition = 'none';
    if (parsed) {
      scale = parsed.scale;
      tx = parsed.tx;
      ty = parsed.ty;
    }
    springingBack = false;
  }

  function startSinglePointer(pointerId: number, point: Point) {
    interruptSpringBackIfAny();
    singlePointer = {
      pointerId,
      kind: isZoomed() ? 'pan' : 'dismiss',
      startX: point.x,
      startY: point.y,
      startScale: scale,
      startTx: tx,
      startTy: ty,
      samples: [{ x: point.x, y: point.y, t: Date.now() }],
      moved: false,
    };
  }

  function updateSinglePointer(point: Point) {
    const gesture = singlePointer;
    if (!gesture) return;
    const dx = point.x - gesture.startX;
    const dy = point.y - gesture.startY;
    if (!gesture.moved && Math.hypot(dx, dy) >= TAP_MOVE_THRESHOLD) gesture.moved = true;

    stopAnyTransition();

    if (gesture.kind === 'pan') {
      tx = gesture.startTx + dx;
      ty = gesture.startTy + dy;
      clampCurrent();
      applyTransform();
      return;
    }

    // dismiss. The verdict distance (`downward`) is measured from THIS drag's own start (`dy`)
    // regardless of where the frame visually sat when the drag began — but the visual position
    // (tx/ty) is offset from `gesture.startTx/startTy`, not reset to raw dx/dy, so a drag that
    // interrupts a still-in-flight spring-back continues from exactly where it was grabbed
    // instead of visually snapping to the drag's own delta.
    gesture.samples.push({ x: point.x, y: point.y, t: Date.now() });
    const downward = Math.max(0, dy);
    const progress = dismissProgress(downward, DISMISS_DISTANCE);
    const dragScale = 1 - progress * DISMISS_SCALE_SHRINK;
    scale = dragScale;
    tx = gesture.startTx + dx;
    ty = gesture.startTy + dy;
    applyTransform(progress);
  }

  function endSinglePointer(point: Point) {
    const gesture = singlePointer;
    singlePointer = null;
    if (!gesture) return;

    const now = Date.now();
    if (!gesture.moved) {
      // A tap, not a drag. If it had drifted into "dismiss" visuals at all (it didn't, since
      // moved is false) there'd be nothing to spring back from; still safe to fall through to a
      // no-op reset for the dismiss kind in case sub-threshold movement nudged the transform.
      if (gesture.kind === 'dismiss') snapBackToRest();
      handleTapUp(point, now);
      return;
    }

    if (gesture.kind === 'pan') return;

    const downward = Math.max(0, point.y - gesture.startY);
    const velocity = verticalVelocity(gesture.samples, now, VELOCITY_WINDOW_MS);
    const verdict = shouldDismiss(downward, velocity, {
      distance: DISMISS_DISTANCE,
      flickVelocity: DISMISS_FLICK.velocity,
      flickDistance: DISMISS_FLICK.distance,
    });

    if (verdict)
      triggerDismiss(
        gesture.startTx + (point.x - gesture.startX),
        gesture.startTy + (point.y - gesture.startY),
      );
    else snapBackToRest();
  }

  function snapBackToRest() {
    springingBack = true;
    animateTo(1, 0, 0, () => {
      springingBack = false;
      applyTransform(0);
    });
  }

  function triggerDismiss(dx: number, dy: number) {
    stopAnyTransition();
    if (prefersReducedMotion()) {
      applyTransform(0);
      onDismiss();
      return;
    }
    const rect = stageRect();
    frame.style.transition = 'transform 220ms cubic-bezier(0.32, 0.72, 0, 1)';
    tx = dx;
    ty = dy + rect.height;
    scale = Math.max(0.5, 1 - DISMISS_SCALE_SHRINK);
    frame.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
    // Same jsdom rationale as animateTo(): no transition engine there, this is the real path.
    completeAfterTransition(260, onDismiss);
  }

  // ---- two-pointer pinch ----

  function startPinch() {
    const ids = [...pointers.keys()];
    const idA = ids[0];
    const idB = ids[1];
    if (idA === undefined || idB === undefined) return;
    const a = pointers.get(idA);
    const b = pointers.get(idB);
    if (!a || !b) return;
    interruptSpringBackIfAny();
    const startDistance = distanceBetween(a, b);
    const midpoint = toStageRelative(midpointOf(a, b));
    pinch = {
      pointerIds: [idA, idB],
      startDistance,
      startScale: scale,
      startContent: contentPointAt(midpoint, scale, { x: tx, y: ty }),
    };
  }

  function updatePinch() {
    const gesture = pinch;
    if (!gesture) return;
    const a = pointers.get(gesture.pointerIds[0]);
    const b = pointers.get(gesture.pointerIds[1]);
    if (!a || !b) return;

    const currentDistance = distanceBetween(a, b);
    const ratio = gesture.startDistance > 0 ? currentDistance / gesture.startDistance : 1;
    const nextScale = clamp(gesture.startScale * ratio, ZOOM_MIN, ZOOM_MAX);
    const midpoint = toStageRelative(midpointOf(a, b));
    const nextTranslation = translationFor(midpoint, gesture.startContent, nextScale);
    const clamped = clampTranslation({
      translation: nextTranslation,
      scale: nextScale,
      stageSize: stageSize(),
      frameNaturalSize: frameNaturalSize(),
    });

    stopAnyTransition();
    scale = nextScale;
    tx = clamped.x;
    ty = clamped.y;
    applyTransform();
  }

  /** One finger lifts mid-pinch: the remaining pointer becomes a pan (or dismiss, if the pinch
   * ended back near 1×) baseline seeded from wherever the pinch left the camera — no jump. */
  function handoffPinchToSinglePointer(remainingId: number) {
    pinch = null;
    const point = pointers.get(remainingId);
    if (!point) return;
    startSinglePointer(remainingId, point);
  }

  // ---- DOM listeners ----

  function onPointerDown(event: PointerEvent) {
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    try {
      stage.setPointerCapture(event.pointerId);
    } catch {
      // Not implemented in every environment (notably jsdom) — window-level move/up listening
      // below is the real mechanism this engine relies on; capture is defense-in-depth only.
    }

    if (pointers.size === 2) {
      // A second finger landing mid-drag/dismiss supersedes it cleanly.
      singlePointer = null;
      startPinch();
    } else if (pointers.size === 1 && !pinch) {
      startSinglePointer(event.pointerId, { x: event.clientX, y: event.clientY });
    }
  }

  function onPointerMove(event: PointerEvent) {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pinch) updatePinch();
    else if (singlePointer && singlePointer.pointerId === event.pointerId) {
      updateSinglePointer({ x: event.clientX, y: event.clientY });
    }
  }

  function onPointerUp(event: PointerEvent) {
    if (!pointers.has(event.pointerId)) return;
    pointers.delete(event.pointerId);
    try {
      stage.releasePointerCapture(event.pointerId);
    } catch {
      // See onPointerDown.
    }

    if (pinch && pinch.pointerIds.includes(event.pointerId)) {
      const remainingId = pinch.pointerIds.find((id) => id !== event.pointerId);
      const remaining = remainingId !== undefined ? pointers.get(remainingId) : undefined;
      if (remainingId !== undefined && remaining) handoffPinchToSinglePointer(remainingId);
      else pinch = null;
      return;
    }

    if (singlePointer && singlePointer.pointerId === event.pointerId) {
      endSinglePointer({ x: event.clientX, y: event.clientY });
    }
  }

  function onPointerCancel(event: PointerEvent) {
    pointers.delete(event.pointerId);
    if (pinch?.pointerIds.includes(event.pointerId)) pinch = null;
    if (singlePointer?.pointerId === event.pointerId) {
      singlePointer = null;
      snapBackToRest();
    }
  }

  function onWheel(event: WheelEvent) {
    event.preventDefault();
    const anchor = toStageRelative({ x: event.clientX, y: event.clientY });
    const factor = Math.exp(-event.deltaY * WHEEL_ZOOM_SENSITIVITY);
    const next = zoomToward(anchor, scale * factor);
    stopAnyTransition();
    scale = next.scale;
    tx = next.tx;
    ty = next.ty;
    applyTransform();
  }

  function onResize() {
    stopAnyTransition();
    clampCurrent();
    applyTransform();
  }

  stage.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerCancel);
  // Non-passive, deliberately — this engine owns preventDefault so the page never scrolls under
  // a zoom gesture. A plain JSX onWheel prop cannot make this guarantee (React's synthetic wheel
  // listener is attached passive), so this is a real `addEventListener` from the start.
  stage.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);

  // ResizeObserver catches stage-size changes that aren't a viewport resize (e.g. a host layout
  // reflow) — a real gap in jsdom (unimplemented there, feature-detected below and flagged in the
  // batch report), so window 'resize' above is the mechanism this package's own tests can and do
  // exercise; ResizeObserver is additive coverage for real browsers, not the only path.
  let resizeObserver: ResizeObserver | undefined;
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(stage);
  }

  // touch-action: none is load-bearing, not decorative — without it, browsers may resolve pinch/
  // pan natively before this engine's pointer events even fire, double-handling the gesture.
  stage.style.touchAction = 'none';

  function reset() {
    stopAnyTransition();
    pointers.clear();
    singlePointer = null;
    pinch = null;
    springingBack = false;
    lastTap = null;
    scale = ZOOM_MIN;
    tx = 0;
    ty = 0;
    applyTransform(0);
  }

  reset();

  function destroy() {
    stopAnyTransition();
    stage.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerCancel);
    stage.removeEventListener('wheel', onWheel);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('orientationchange', onResize);
    resizeObserver?.disconnect();
  }

  return { destroy, reset, zoomIn, zoomOut };
}
