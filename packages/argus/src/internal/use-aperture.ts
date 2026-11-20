import { flushSync } from 'react-dom';
import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import type { AperturePhase, PendingFlip } from './context';
import { prefersReducedMotion } from './reduced-motion';

/**
 * `view-transition-name` must be a valid CSS custom-ident; `useId` emits
 * colons (and a consumer's itemId could carry anything), so anything
 * outside `[A-Za-z0-9_-]` becomes `-`. Always instance+item scoped — never
 * a shared constant, or two live elements sharing a name throw.
 */
const sanitize = (value: string): string => value.replace(/[^a-zA-Z0-9_-]/g, '-');

export const apertureName = (instanceId: string, itemId: string): string =>
  `argus-${sanitize(instanceId)}-${sanitize(itemId)}`;

interface LiveTransition {
  transition: ViewTransition;
  thumb: HTMLElement;
}

export interface UseApertureOpenParams {
  instanceId: string;
  triggerRegistry: Map<string, HTMLElement>;
  setActive: (id: string | null) => void;
  setPhase: (phase: AperturePhase) => void;
  pendingFlipRef: RefObject<PendingFlip | null>;
}

/**
 * Root's half of the open morph (thumbnail → frame): View Transitions when
 * available, the FLIP fallback generalized from `lightbox.tsx:186-229`
 * otherwise, instant settle when reduced-motion or there's no registered
 * anchor. Also owns interruption (§7): closing mid-morph must never leave
 * a dangling `view-transition-name` or double-mount the frame.
 */
export const useApertureOpen = ({
  instanceId,
  triggerRegistry,
  setActive,
  setPhase,
  pendingFlipRef,
}: UseApertureOpenParams) => {
  const live = useRef<LiveTransition | null>(null);

  const openItem = useCallback(
    (id: string, alreadyOpen: boolean) => {
      // Paging (a Trigger click while the viewer is already open) is a
      // plain switch — the morph is only ever an opening move.
      if (alreadyOpen) {
        setActive(id);
        return;
      }
      const anchor = triggerRegistry.get(id);
      if (!anchor || prefersReducedMotion()) {
        setActive(id);
        setPhase('gaze');
        return;
      }
      const supportsVT =
        typeof document !== 'undefined' && typeof document.startViewTransition === 'function';
      if (supportsVT) {
        const name = apertureName(instanceId, id);
        // Old capture: name the thumbnail before the snapshot, clear it
        // inside the update callback — the frame picks the name back up
        // (Media, gated on phase) once it mounts named, so the two never
        // co-exist live.
        anchor.style.viewTransitionName = name;
        const transition = document.startViewTransition(() => {
          anchor.style.viewTransitionName = '';
          flushSync(() => {
            setActive(id);
            setPhase('aperture');
          });
        });
        live.current = { transition, thumb: anchor };
        transition.finished.finally(() => {
          anchor.style.viewTransitionName = '';
          // Only settle if a later interruption/open hasn't already
          // superseded this transition.
          if (live.current?.transition === transition) {
            live.current = null;
            setPhase('gaze');
          }
        });
        return;
      }
      const fromRect = anchor.getBoundingClientRect();
      pendingFlipRef.current = {
        id,
        fromRect: {
          left: fromRect.left,
          top: fromRect.top,
          width: fromRect.width,
          height: fromRect.height,
        },
      };
      setActive(id);
      setPhase('aperture');
    },
    [instanceId, pendingFlipRef, setActive, setPhase, triggerRegistry],
  );

  /** Rapid open→close: skip the live VT and clear its name, drop any
      queued FLIP — never a dangling name or a double mount. */
  const interrupt = useCallback(() => {
    const current = live.current;
    if (current) {
      live.current = null;
      current.transition.skipTransition();
      current.thumb.style.viewTransitionName = '';
    }
    pendingFlipRef.current = null;
    setPhase('gaze');
  }, [pendingFlipRef, setPhase]);

  return { openItem, interrupt };
};

export interface UseApertureFrameParams {
  instanceId: string;
  activeId: string | null;
  phase: AperturePhase;
  pendingFlipRef: RefObject<PendingFlip | null>;
  setPhase: (phase: AperturePhase) => void;
}

/**
 * Media's half: names the frame for the VT's "new" snapshot while the
 * morph runs (inert, and so harmless, when no transition is actually
 * live), and runs the FLIP fallback from a queued anchor rect — including
 * the callback-ref dance for a portal that mounts the frame a commit after
 * the open is observed (`lightbox.tsx`'s pendingFlip/runFlip/setFrameRef).
 */
export const useApertureFrame = ({
  instanceId,
  activeId,
  phase,
  pendingFlipRef,
  setPhase,
}: UseApertureFrameParams): ((node: HTMLElement | null) => void) => {
  const nodeRef = useRef<HTMLElement | null>(null);

  const runFlip = useCallback(
    (frame: HTMLElement, pending: PendingFlip) => {
      if (prefersReducedMotion() || typeof frame.animate !== 'function') {
        setPhase('gaze');
        return;
      }
      const to = frame.getBoundingClientRect();
      const from = pending.fromRect;
      if (!from.width || !to.width) {
        setPhase('gaze');
        return;
      }
      const dx = from.left + from.width / 2 - (to.left + to.width / 2);
      const dy = from.top + from.height / 2 - (to.top + to.height / 2);
      const animation = frame.animate(
        [
          {
            transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})`,
            opacity: 0.4,
          },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      );
      animation.onfinish = () => setPhase('gaze');
    },
    [setPhase],
  );

  const consumePendingFlip = useCallback(
    (frame: HTMLElement) => {
      const pending = pendingFlipRef.current;
      if (!pending) return;
      pendingFlipRef.current = null;
      runFlip(frame, pending);
    },
    [pendingFlipRef, runFlip],
  );

  const setFrame = useCallback(
    (node: HTMLElement | null) => {
      nodeRef.current = node;
      if (node) consumePendingFlip(node);
    },
    [consumePendingFlip],
  );

  // Portal-late-mount case: the frame node already existed (or React
  // re-rendered without remounting it) by the time a flip was queued.
  useEffect(() => {
    const node = nodeRef.current;
    if (node) consumePendingFlip(node);
  }, [activeId, consumePendingFlip]);

  // The VT's "new" snapshot target. Inert outside an actual live
  // transition — browsers with or without VT support both just ignore an
  // unmatched view-transition-name — so it's safe to always name/clear
  // purely off phase, regardless of which open path is in play.
  useLayoutEffect(() => {
    const node = nodeRef.current;
    if (!node) return;
    node.style.viewTransitionName =
      phase === 'aperture' && activeId ? apertureName(instanceId, activeId) : '';
  }, [phase, activeId, instanceId]);

  return setFrame;
};
