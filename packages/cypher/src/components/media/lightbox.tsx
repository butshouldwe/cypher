import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { cn } from '@/lib/cn';
import { lightbox } from './lightbox.variants';

export interface LightboxItem {
  id: string;
  src: string;
  alt?: string;
  /** Filmstrip thumbnail; defaults to src. */
  thumb?: string;
  caption?: ReactNode;
  credit?: ReactNode;
}

export interface LightboxProps {
  items: LightboxItem[];
  /** Controlled: the id of the open item, or null. Omit for uncontrolled. */
  open?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** Deep link: ?<param>=<id> — read at mount (uncontrolled), kept in sync. */
  urlParam?: string | undefined;
  label?: string | undefined;
  className?: string;
}

const reducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Dismiss when the pull passes this, … */
const DISMISS_DISTANCE = 160;
/** …or when it's a genuine flick: fast AND already meaningfully displaced. */
const DISMISS_FLICK = { velocity: 0.6, distance: 48 };
const ZOOM_MAX = 4;
const DOUBLE_TAP_ZOOM = 2.5;

/** SSR-safe ?param=<id> read — Gallery seeds its controlled state with this. */
export const readLightboxDeepLink = (
  param: string | undefined,
  items: LightboxItem[],
): string | null => {
  if (!param || typeof window === 'undefined') return null;
  try {
    const id = new URLSearchParams(window.location.search).get(param);
    return id && items.some((item) => item.id === id) ? id : null;
  } catch {
    return null;
  }
};

/*
 * Lightbox — the crown of the media suite (§4). Base UI Dialog owns the WAI
 * dialog contract (focus trap, inert background, scroll lock, Esc); this
 * component owns the physics: FLIP zoom from the exact thumbnail (any
 * element marked data-media-id=<id>), drag-down dismiss with velocity and
 * interruptibility, double-tap / pinch / cursor-anchored wheel zoom — all
 * hand-rolled pointer math on transform only. Neighbors preload, ?media=<id>
 * deep-links, and the chrome is themed via --cy-lb-* vars in styles.css.
 */
/** @summary Shows an enlarged media item in a modal viewer. */
export const Lightbox = forwardRef<HTMLDivElement, LightboxProps>(
  ({ items, open, onOpenChange, urlParam, label = 'Media lightbox', className }, ref) => {
    const slots = lightbox();
    const controlled = open !== undefined;
    const [internalId, setInternalId] = useState<string | null>(() =>
      controlled ? null : readLightboxDeepLink(urlParam, items),
    );
    const activeId = controlled ? open : internalId;
    const index = items.findIndex((item) => item.id === activeId);
    const item = index >= 0 ? items[index] : null;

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
      if (!urlParam || typeof window === 'undefined') return;
      try {
        const url = new URL(window.location.href);
        if (activeId) url.searchParams.set(urlParam, activeId);
        else url.searchParams.delete(urlParam);
        window.history.replaceState(window.history.state, '', url);
      } catch {
        // URL not writable (about:blank frames) — the lightbox still works
      }
    }, [activeId, urlParam]);

    // ——— the view: one transform on the frame, written directly (60fps) ———
    const popupRef = useRef<HTMLDivElement | null>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const frameRef = useRef<HTMLDivElement>(null);
    const view = useRef({ s: 1, x: 0, y: 0 });

    const setPopupRef = (node: HTMLDivElement | null) => {
      popupRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    };

    const applyView = useCallback(() => {
      const frame = frameRef.current;
      if (!frame) return;
      const { s, x, y } = view.current;
      frame.style.transform =
        s === 1 && x === 0 && y === 0 ? '' : `translate(${x}px, ${y}px) scale(${s})`;
      frame.dataset['zoomed'] = s > 1 ? 'true' : 'false';
    }, []);

    const zoomAt = useCallback(
      (next: number, clientX: number, clientY: number) => {
        const clamped = Math.min(ZOOM_MAX, Math.max(1, next));
        const { s, x, y } = view.current;
        let px = 0;
        let py = 0;
        const rect = stageRef.current?.getBoundingClientRect();
        if (rect?.width) {
          px = clientX - (rect.left + rect.width / 2);
          py = clientY - (rect.top + rect.height / 2);
        }
        // keep the anchor point stationary: t' = q − (q − t)·(s'/s)
        const k = clamped / s;
        view.current =
          clamped === 1
            ? { s: 1, x: 0, y: 0 }
            : { s: clamped, x: px - (px - x) * k, y: py - (py - y) * k };
        applyView();
      },
      [applyView],
    );

    // Fresh item, fresh view; also clears any half-finished dismiss styling.
    // Paging between two plates gets a directional cross-fade so the change
    // reads as movement, not a jump-cut; open and close are owned by the FLIP
    // and the Dialog transition, so this only fires when both the previous and
    // next ids are real and different. Neighbors are preloaded, so the incoming
    // plate is decoded before the fade lands on it.
    const prevActiveRef = useRef<string | null>(activeId);
    const lastIndexRef = useRef(index);
    useEffect(() => {
      const prevActive = prevActiveRef.current;
      const prevIndex = lastIndexRef.current;
      prevActiveRef.current = activeId;
      lastIndexRef.current = index;

      view.current = { s: 1, x: 0, y: 0 };
      const frame = frameRef.current;
      if (frame) {
        frame.style.transition = '';
        delete frame.dataset['dismissing'];
      }
      applyView();
      const popup = popupRef.current;
      if (popup) popup.style.opacity = '';

      const paged = Boolean(prevActive) && Boolean(activeId) && prevActive !== activeId;
      if (paged && frame && !reducedMotion() && typeof frame.animate === 'function') {
        const dir = index >= prevIndex ? 1 : -1;
        frame.animate(
          [
            { opacity: 0, transform: `translateX(${dir * 28}px)` },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
        );
      }
    }, [activeId, index, applyView]);

    // FLIP open: from the exact thumbnail (data-media-id) into the stage.
    // Split across an effect and the frame's callback ref because the portal
    // may mount the frame a commit after the open transition is observed.
    const pendingFlip = useRef<string | null>(null);
    const runFlip = useCallback((frame: HTMLElement, id: string) => {
      if (reducedMotion() || typeof frame.animate !== 'function') return;
      const escaped = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(id) : id;
      const source = document.querySelector(`[data-media-id="${escaped}"]`);
      if (!source) return;
      const from = source.getBoundingClientRect();
      const to = frame.getBoundingClientRect();
      if (!from.width || !to.width) return;
      const dx = from.left + from.width / 2 - (to.left + to.width / 2);
      const dy = from.top + from.height / 2 - (to.top + to.height / 2);
      frame.animate(
        [
          {
            transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width})`,
            opacity: 0.4,
          },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      );
    }, []);

    const wasOpen = useRef(false);
    useEffect(() => {
      const opened = Boolean(item);
      const justOpened = opened && !wasOpen.current;
      wasOpen.current = opened;
      if (!opened) pendingFlip.current = null;
      if (!justOpened || !item) return;
      const frame = frameRef.current;
      if (frame) runFlip(frame, item.id);
      else pendingFlip.current = item.id;
    }, [item, runFlip]);

    const setFrameRef = useCallback(
      (node: HTMLDivElement | null) => {
        frameRef.current = node;
        if (node && pendingFlip.current) {
          const id = pendingFlip.current;
          pendingFlip.current = null;
          runFlip(node, id);
        }
      },
      [runFlip],
    );

    // Wheel zoom anchored at the cursor — attached manually because React
    // delegates wheel passively and the stage must eat the scroll. A callback
    // ref (not an effect) because the portal mounts the stage after effects
    // for this render have already run.
    const wheelCleanup = useRef<(() => void) | null>(null);
    const setStageRef = useCallback(
      (node: HTMLDivElement | null) => {
        stageRef.current = node;
        wheelCleanup.current?.();
        wheelCleanup.current = null;
        if (!node) return;
        const onWheel = (event: WheelEvent) => {
          event.preventDefault();
          zoomAt(view.current.s * Math.exp(-event.deltaY * 0.0022), event.clientX, event.clientY);
        };
        node.addEventListener('wheel', onWheel, { passive: false });
        wheelCleanup.current = () => node.removeEventListener('wheel', onWheel);
      },
      [zoomAt],
    );

    // ——— pointer gestures: pan/dismiss drag, pinch, double-tap ———
    const pointers = useRef(new Map<number, { x: number; y: number }>());
    const pinch = useRef<{ dist: number; midX: number; midY: number } | null>(null);
    const drag = useRef<{
      startX: number;
      startY: number;
      lastX: number;
      lastY: number;
      samples: { y: number; t: number }[];
      mode: 'pan' | 'dismiss';
    } | null>(null);
    const tap = useRef<{ t: number; x: number; y: number } | null>(null);

    const beginDrag = (x: number, y: number) => {
      drag.current = {
        startX: x,
        startY: y,
        lastX: x,
        lastY: y,
        samples: [{ y, t: performance.now() }],
        mode: view.current.s > 1 ? 'pan' : 'dismiss',
      };
    };

    const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
      const stage = stageRef.current;
      if (!stage) return;
      stage.setPointerCapture?.(event.pointerId);
      pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const frame = frameRef.current;
      if (frame) frame.style.transition = ''; // interruptible: grab it mid-springback
      if (pointers.current.size === 2) {
        const [a, b] = [...pointers.current.values()];
        if (a && b) {
          pinch.current = {
            dist: Math.hypot(b.x - a.x, b.y - a.y),
            midX: (a.x + b.x) / 2,
            midY: (a.y + b.y) / 2,
          };
        }
        drag.current = null;
      } else if (pointers.current.size === 1) {
        beginDrag(event.clientX, event.clientY);
      }
    };

    const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
      const point = pointers.current.get(event.pointerId);
      if (!point) return;
      point.x = event.clientX;
      point.y = event.clientY;
      if (pinch.current && pointers.current.size >= 2) {
        const [a, b] = [...pointers.current.values()];
        if (a && b) {
          const dist = Math.hypot(b.x - a.x, b.y - a.y);
          const midX = (a.x + b.x) / 2;
          const midY = (a.y + b.y) / 2;
          if (pinch.current.dist > 0)
            zoomAt(view.current.s * (dist / pinch.current.dist), midX, midY);
          view.current.x += midX - pinch.current.midX;
          view.current.y += midY - pinch.current.midY;
          applyView();
          pinch.current = { dist, midX, midY };
        }
        return;
      }
      const gesture = drag.current;
      const frame = frameRef.current;
      if (!gesture || !frame) return;
      if (gesture.mode === 'pan') {
        view.current.x += event.clientX - gesture.lastX;
        view.current.y += event.clientY - gesture.lastY;
        applyView();
      } else {
        const pull = Math.max(0, event.clientY - gesture.startY);
        const progress = Math.min(pull / 240, 1);
        frame.style.transform = pull ? `translateY(${pull}px) scale(${1 - progress * 0.08})` : '';
        frame.dataset['dismissing'] = pull > 0 ? 'true' : 'false';
        const popup = popupRef.current;
        if (popup) popup.style.opacity = String(1 - progress * 0.35);
      }
      gesture.lastX = event.clientX;
      gesture.lastY = event.clientY;
      gesture.samples.push({ y: event.clientY, t: performance.now() });
      if (gesture.samples.length > 6) gesture.samples.shift();
    };

    const endPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
      const stage = stageRef.current;
      pointers.current.delete(event.pointerId);
      stage?.releasePointerCapture?.(event.pointerId);
      if (pinch.current) {
        if (pointers.current.size >= 2) return;
        pinch.current = null;
        // the remaining finger carries on as a drag
        const rest = [...pointers.current.values()][0];
        if (rest) beginDrag(rest.x, rest.y);
        return;
      }
      const gesture = drag.current;
      drag.current = null;
      if (!gesture) return;
      const dx = event.clientX - gesture.startX;
      const dy = event.clientY - gesture.startY;
      const now = performance.now();
      // a still tap; two of them within 300ms is the double-tap zoom
      if (Math.hypot(dx, dy) < 10) {
        const last = tap.current;
        tap.current = { t: now, x: event.clientX, y: event.clientY };
        if (
          last &&
          now - last.t < 300 &&
          Math.hypot(event.clientX - last.x, event.clientY - last.y) < 32
        ) {
          tap.current = null;
          zoomAt(view.current.s > 1 ? 1 : DOUBLE_TAP_ZOOM, event.clientX, event.clientY);
          return;
        }
      }
      if (gesture.mode !== 'dismiss') return;
      const popup = popupRef.current;
      const frame = frameRef.current;
      const pull = Math.max(0, dy);
      const first = gesture.samples[0];
      const latest = gesture.samples[gesture.samples.length - 1];
      const velocity = first && latest ? (latest.y - first.y) / Math.max(1, latest.t - first.t) : 0;
      if (
        pull > DISMISS_DISTANCE ||
        (velocity > DISMISS_FLICK.velocity && pull > DISMISS_FLICK.distance)
      ) {
        if (popup) popup.style.opacity = '';
        setActive(null);
        return;
      }
      if (frame) {
        // spring back — interruptible: the next pointerdown clears the transition
        frame.style.transition =
          'transform var(--cy-dur-base, 220ms) var(--cy-ease-settle, ease-out)';
        frame.style.transform = '';
        delete frame.dataset['dismissing'];
      }
      if (popup) popup.style.opacity = '';
    };

    const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
      const go = (i: number) => {
        const next = items[i];
        if (next) setActive(next.id);
      };
      const keys: Record<string, () => void> = {
        ArrowLeft: () => go(index - 1),
        ArrowRight: () => go(index + 1),
        Home: () => go(0),
        End: () => go(items.length - 1),
      };
      const action = keys[event.key];
      if (action) {
        event.preventDefault();
        action();
      }
    };

    // The active thumb keeps itself in view on the filmstrip rail.
    useEffect(() => {
      popupRef.current
        ?.querySelector('[aria-current="true"]')
        ?.scrollIntoView?.({ inline: 'center', block: 'nearest' });
    }, [activeId]);

    if (items.length === 0) return null;
    const neighbors = item
      ? [items[index - 1], items[index + 1]].filter((n): n is LightboxItem => Boolean(n))
      : [];

    return (
      <BaseDialog.Root
        open={Boolean(item)}
        onOpenChange={(openState) => {
          if (!openState) setActive(null);
        }}
      >
        <BaseDialog.Portal>
          <BaseDialog.Backdrop className={slots.backdrop()} />
          <BaseDialog.Popup
            ref={setPopupRef}
            aria-label={label}
            className={cn(slots.popup(), className)}
            onKeyDown={onKeyDown}
          >
            {item ? (
              <>
                <div className={slots.chrome()}>
                  <span className={slots.counter()} aria-live="polite">
                    {String(index + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
                  </span>
                  <button
                    type="button"
                    aria-label="Close"
                    className={slots.close()}
                    onClick={() => setActive(null)}
                  >
                    ✕
                  </button>
                </div>
                <div
                  ref={setStageRef}
                  data-lightbox-stage=""
                  className={slots.stage()}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={endPointer}
                  onPointerCancel={endPointer}
                >
                  <button
                    type="button"
                    aria-label="Previous media"
                    disabled={index <= 0}
                    className={cn(slots.arrow(), 'left-3')}
                    onClick={() => {
                      const prev = items[index - 1];
                      if (prev) setActive(prev.id);
                    }}
                  >
                    ←
                  </button>
                  <div ref={setFrameRef} className={slots.frame()}>
                    <img
                      className={slots.img()}
                      src={item.src}
                      alt={item.alt ?? ''}
                      draggable={false}
                    />
                  </div>
                  <button
                    type="button"
                    aria-label="Next media"
                    disabled={index >= items.length - 1}
                    className={cn(slots.arrow(), 'right-3')}
                    onClick={() => {
                      const next = items[index + 1];
                      if (next) setActive(next.id);
                    }}
                  >
                    →
                  </button>
                </div>
                <div className={slots.apparatus()}>
                  {item.caption ? (
                    <span className={slots.apparatusTitle()}>{item.caption}</span>
                  ) : null}
                  {item.credit ? (
                    <span className={slots.apparatusCredit()}>· {item.credit}</span>
                  ) : null}
                </div>
                {items.length > 1 ? (
                  <div className={slots.filmstrip()} role="group" aria-label="All media">
                    {items.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        aria-label={`Show ${entry.alt || entry.id}`}
                        aria-current={entry.id === activeId}
                        className={slots.thumb()}
                        onClick={() => setActive(entry.id)}
                      >
                        <img
                          className={slots.thumbImg()}
                          loading={entry.id === activeId ? 'eager' : 'lazy'}
                          src={entry.thumb ?? entry.src}
                          alt=""
                        />
                      </button>
                    ))}
                  </div>
                ) : null}
                {neighbors.map((neighbor) => (
                  <img
                    key={neighbor.id}
                    className={slots.preload()}
                    src={neighbor.src}
                    alt=""
                    aria-hidden="true"
                  />
                ))}
              </>
            ) : null}
          </BaseDialog.Popup>
        </BaseDialog.Portal>
      </BaseDialog.Root>
    );
  },
);

Lightbox.displayName = 'Lightbox';
