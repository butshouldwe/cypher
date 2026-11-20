import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArgusBaseContext, type ArgusBaseContextValue } from '../internal/context';
import { GestureContext, type GestureHandle } from '../internal/gesture-context';
import { useAperture } from '../internal/use-aperture';
import { readDeepLinkIndex, writeDeepLink } from '../internal/deep-link';
import type { ArgusBaseItem } from '../types';

export interface RootProps {
  items: readonly ArgusBaseItem[];
  /** Controlled open state. Omit for uncontrolled (`defaultOpen`/internal state). */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * Wraparound navigation. Defaults to `true` (PRD §11.B item 6 — reversed from an earlier
   * no-wraparound default). `Previous`/`Next` disable at bounds only when this is `false`.
   */
  loop?: boolean;
  /**
   * Optional deep link: reading `?<urlParam>=<item id>` at mount seeds the initially-open item
   * (uncontrolled only — a controlled `open` is fully owned by the caller). Whenever the gallery
   * is open, the same param is kept truthful via `history.replaceState` — present while open,
   * removed once closed. SSR-safe; omit for no URL involvement at all.
   */
  urlParam?: string;
  children?: ReactNode;
}

export function Root({
  items,
  open,
  defaultOpen = false,
  onOpenChange,
  loop = true,
  urlParam,
  children,
}: RootProps) {
  const isControlled = open !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(
    () =>
      defaultOpen ||
      readDeepLinkIndex(
        urlParam,
        items.map((item) => item.id),
      ) >= 0,
  );
  const [activeIndex, setActiveIndex] = useState(() => {
    const deepLinkIndex = readDeepLinkIndex(
      urlParam,
      items.map((item) => item.id),
    );
    return deepLinkIndex >= 0 ? deepLinkIndex : 0;
  });
  // Stable for Root's lifetime — see GestureContext's doc comment for why the ref itself, not a
  // handle value, is what's provided.
  const gestureHandleRef = useRef<GestureHandle | null>(null);

  const requestedOpen = isControlled ? open : uncontrolledOpen;
  // A gallery with nothing in it cannot be open — "renders nothing, doesn't error" (PRD §7).
  const resolvedOpen = items.length > 0 && requestedOpen;
  const safeIndex = items.length === 0 ? -1 : Math.min(activeIndex, items.length - 1);
  const activeItem = safeIndex >= 0 ? items[safeIndex] : undefined;

  const aperture = useAperture(resolvedOpen);

  useEffect(() => {
    writeDeepLink(urlParam, resolvedOpen ? (activeItem?.id ?? null) : null);
  }, [urlParam, resolvedOpen, activeItem]);

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange],
  );

  // Distinguishes an `openItem` (Trigger-driven) transition — which already queued its own FLIP
  // below — from one driven purely by the controlled `open` prop (or any other external path to
  // `resolvedOpen` flipping true), which the render-phase branch further down handles instead. Set
  // right before the state change that will cause the transition, consumed (and reset) the moment
  // that transition is actually observed — a ref, so it survives however many renders it takes for
  // `resolvedOpen` to actually flip (immediately in uncontrolled mode, one tick later once a
  // controlled consumer's `onOpenChange` round-trips in controlled mode).
  const internalOpenRef = useRef(false);
  const internalCloseRef = useRef(false);

  const openItem = useCallback(
    (index: number) => {
      if (items.length === 0) return;
      const clamped = Math.min(Math.max(index, 0), items.length - 1);
      if (!resolvedOpen) {
        // A genuine closed→open move — queue the FLIP from this item's registered anchor (if
        // any) before flipping state. Paging (a Trigger click while already open) skips this
        // branch entirely: it's a plain switch, never a morph.
        internalOpenRef.current = true;
        aperture.queueOpen(items[clamped]?.id);
      }
      setActiveIndex(clamped);
      setOpen(true);
    },
    [items, resolvedOpen, setOpen, aperture],
  );

  const close = useCallback(() => {
    internalCloseRef.current = true;
    aperture.interrupt();
    setOpen(false);
  }, [setOpen, aperture]);

  // Controlled-open morph (state-driven `open`, never a Trigger click, per the APERTURE.1
  // lesson): must run during render, not an effect — the anchor's rect needs measuring before
  // Viewer's scroll-lock effect can shift page layout. Guarded by the ref-diff check, this is
  // naturally StrictMode-idempotent: a throwaway double-render sees `prevOpenRef.current` already
  // updated by the first pass and takes neither branch again.
  const prevOpenRef = useRef(resolvedOpen);
  if (resolvedOpen !== prevOpenRef.current) {
    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = resolvedOpen;
    if (!internalOpenRef.current && !wasOpen && resolvedOpen) {
      aperture.queueOpen(activeItem?.id);
    }
    internalOpenRef.current = false;
  }

  // Controlled-close interruption: a state-driven `open` going true -> false bypasses `close()`
  // (and so `aperture.interrupt()`) entirely when it's driven purely by the controlled `open`
  // prop. Clean up any live/queued FLIP the same way `close()` would; unlike the open branch
  // above, nothing needs this to beat a commit, so a plain effect is enough.
  const prevOpenForCloseRef = useRef(resolvedOpen);
  useEffect(() => {
    const wasOpen = prevOpenForCloseRef.current;
    prevOpenForCloseRef.current = resolvedOpen;
    if (!internalCloseRef.current && wasOpen && !resolvedOpen) {
      aperture.interrupt();
    }
    internalCloseRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fires on the resolvedOpen transition only, mirrors the render-phase branch above
  }, [resolvedOpen]);

  const goTo = useCallback(
    (index: number) => {
      if (items.length === 0) return;
      setActiveIndex(Math.min(Math.max(index, 0), items.length - 1));
    },
    [items.length],
  );

  const previous = useCallback(() => {
    if (items.length === 0) return;
    setActiveIndex((current) => {
      const clamped = Math.min(current, items.length - 1);
      if (clamped > 0) return clamped - 1;
      return loop ? items.length - 1 : clamped;
    });
  }, [items.length, loop]);

  const next = useCallback(() => {
    if (items.length === 0) return;
    setActiveIndex((current) => {
      const clamped = Math.min(current, items.length - 1);
      if (clamped < items.length - 1) return clamped + 1;
      return loop ? 0 : clamped;
    });
  }, [items.length, loop]);

  const canGoPrevious = items.length > 0 && (loop || safeIndex > 0);
  const canGoNext = items.length > 0 && (loop || safeIndex < items.length - 1);

  const contextValue = useMemo<ArgusBaseContextValue>(
    () => ({
      items,
      open: resolvedOpen,
      activeIndex: safeIndex,
      activeItem,
      loop,
      openItem,
      close,
      goTo,
      previous,
      next,
      canGoPrevious,
      canGoNext,
      triggerRegistry: aperture.triggerRegistry,
      apertureFrameRef: aperture.frameRef,
      phase: aperture.phase,
    }),
    [
      items,
      resolvedOpen,
      safeIndex,
      activeItem,
      loop,
      openItem,
      close,
      goTo,
      previous,
      next,
      canGoPrevious,
      canGoNext,
      aperture.triggerRegistry,
      aperture.frameRef,
      aperture.phase,
    ],
  );

  return (
    <ArgusBaseContext.Provider value={contextValue}>
      <GestureContext.Provider value={gestureHandleRef}>{children}</GestureContext.Provider>
    </ArgusBaseContext.Provider>
  );
}
