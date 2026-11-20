import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  ArgusContext,
  type ArgusContextValue,
  type ArgusPhysicsApi,
  type AperturePhase,
  type PendingFlip,
} from '../internal/context';
import { useApertureOpen } from '../internal/use-aperture';
import { readDeepLink, writeDeepLink } from '../internal/deep-link';
import { prefersReducedMotion } from '../internal/reduced-motion';
import type { ArgusItem } from '../types';

export interface ArgusRootProps {
  items: ArgusItem[];
  /** Controlled: the id of the open item, or null. Omit for uncontrolled. */
  open?: string | null;
  defaultOpen?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Default true — index wraps at the ends. */
  loop?: boolean | undefined;
  /** Deep link: ?<param>=<id> — read at mount (uncontrolled), kept in sync. */
  urlParam?: string;
  label?: string;
  children?: ReactNode;
}

/** Renders no DOM of its own: context + Base UI Dialog.Root only. */
export const Root = ({
  items,
  open,
  defaultOpen,
  onOpenChange,
  loop = true,
  urlParam,
  label = 'Media viewer',
  children,
}: ArgusRootProps) => {
  const controlled = open !== undefined;
  const [internalId, setInternalId] = useState<string | null>(() =>
    controlled ? null : (defaultOpen ?? readDeepLink(urlParam, items)),
  );
  const activeId = controlled ? open : internalId;

  const changeRef = useRef(onOpenChange);
  changeRef.current = onOpenChange;

  const setActive = useCallback(
    (id: string | null) => {
      if (!controlled) setInternalId(id);
      changeRef.current?.(id);
    },
    [controlled],
  );

  // Deep link stays truthful: ?param=<id> while open, gone when closed.
  useEffect(() => {
    writeDeepLink(urlParam, activeId ?? null);
  }, [activeId, urlParam]);

  const activeIndex = items.findIndex((item) => item.id === activeId);
  const activeItem = activeIndex >= 0 ? (items[activeIndex] ?? null) : null;

  const goTo = useCallback(
    (index: number) => {
      if (!activeItem || items.length === 0) return;
      const count = items.length;
      const wrapped = loop
        ? ((index % count) + count) % count
        : Math.min(Math.max(index, 0), count - 1);
      const next = items[wrapped];
      if (next) setActive(next.id);
    },
    [activeItem, items, loop, setActive],
  );

  const next = useCallback(() => goTo(activeIndex + 1), [goTo, activeIndex]);
  const previous = useCallback(() => goTo(activeIndex - 1), [goTo, activeIndex]);

  const viewerRef = useRef<HTMLElement | null>(null);
  const physicsRef = useRef<ArgusPhysicsApi | null>(null);

  // The Aperture (Batch 3): instance-scoped trigger registry + truthful
  // open-morph phase, both threaded through context.
  const instanceId = useId();
  const triggerRegistry = useRef(new Map<string, HTMLElement>()).current;
  const [phase, setPhase] = useState<AperturePhase>('gaze');
  const pendingFlipRef = useRef<PendingFlip | null>(null);

  const aperture = useApertureOpen({
    instanceId,
    triggerRegistry,
    setActive,
    setPhase,
    pendingFlipRef,
  });

  // Distinguishes an activeId transition Root's own choreography already
  // owns (a Trigger click via openItem, or our own close()) from one driven
  // purely by the controlled `open` prop (or any other external setActive
  // path) — the two branches below only ever react to the latter. Set right
  // before the state change that will cause the transition, consumed (and
  // reset) the moment that transition is actually observed. Separate refs
  // for open/close so consuming one never eats the other's flag.
  const internalOpenRef = useRef(false);
  const internalCloseRef = useRef(false);

  const openItem = useCallback(
    (id: string) => {
      internalOpenRef.current = true;
      aperture.openItem(id, activeItem != null);
    },
    [aperture, activeItem],
  );

  const close = useCallback(() => {
    internalCloseRef.current = true;
    aperture.interrupt();
    setActive(null);
  }, [aperture, setActive]);

  // Controlled-open morph (state-driven `open`, never a Trigger click):
  // View Transitions needs a click handler's flushSync-inside-
  // startViewTransition commit, which nothing here owns, so this rides the
  // FLIP fallback instead — same pendingFlipRef contract useApertureFrame
  // already consumes. Must run during render, not an effect: Media mounts
  // in this same commit and consumes any queued flip from its own
  // (child-first) layout phase, which always runs before an effect declared
  // here would — an effect would lose that race every time.
  const prevActiveIdRef = useRef<string | null>(activeId ?? null);
  if ((activeId ?? null) !== prevActiveIdRef.current) {
    const previousId = prevActiveIdRef.current;
    const currentId = activeId ?? null;
    prevActiveIdRef.current = currentId;
    if (!internalOpenRef.current && previousId === null && currentId !== null) {
      const anchor = triggerRegistry.get(currentId);
      if (anchor && !prefersReducedMotion()) {
        const fromRect = anchor.getBoundingClientRect();
        pendingFlipRef.current = {
          id: currentId,
          fromRect: {
            left: fromRect.left,
            top: fromRect.top,
            width: fromRect.width,
            height: fromRect.height,
          },
        };
        if (phase !== 'aperture') setPhase('aperture');
      } else if (phase !== 'gaze') {
        setPhase('gaze');
      }
    }
    internalOpenRef.current = false;
  }

  // Controlled-close interruption: a state-driven `open` going non-null ->
  // null bypasses close() (and so aperture.interrupt()) entirely — the
  // dialog just closes because Base UI's own `open` prop went false. Clean
  // up any live VT/queued FLIP the same way close() would; unlike the open
  // branch above, nothing needs this to beat a commit, so a plain effect is
  // enough.
  const prevActiveIdForCloseRef = useRef<string | null>(activeId ?? null);
  useEffect(() => {
    const previousId = prevActiveIdForCloseRef.current;
    const currentId = activeId ?? null;
    prevActiveIdForCloseRef.current = currentId;
    if (!internalCloseRef.current && previousId !== null && currentId === null) {
      aperture.interrupt();
    }
    internalCloseRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fires on the active id transition only, mirrors the render-phase branch above
  }, [activeId]);

  const value: ArgusContextValue = {
    items,
    activeId: activeId ?? null,
    activeIndex,
    activeItem,
    open: activeItem != null,
    loop,
    label,
    setActive,
    openItem,
    close,
    next,
    previous,
    goTo,
    viewerRef,
    physicsRef,
    triggerRegistry,
    instanceId,
    phase,
    setPhase,
    pendingFlipRef,
  };

  return (
    <ArgusContext.Provider value={value}>
      <BaseDialog.Root
        open={activeItem != null}
        onOpenChange={(openState) => {
          if (!openState) close();
        }}
      >
        {children}
      </BaseDialog.Root>
    </ArgusContext.Provider>
  );
};
