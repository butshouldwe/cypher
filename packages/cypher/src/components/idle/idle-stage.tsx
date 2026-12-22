import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';
import { IDLE_PAUSE_CONTROL_ATTR, readNumberProp, type IdleStageName } from './use-idle-theatre';

const PAUSE_STORAGE_KEY = 'cy-idle-paused';

/*
 * Ramp-then-settle length, ms — cosmetic (the still already fully covers the
 * live visuals once its opacity transition lands; this only schedules when
 * the live theatre actually unmounts). Keep in sync with the literal 480ms
 * baked into the Tailwind arbitrary-value class below — Tailwind's build-time
 * scanner needs the class name to appear verbatim in source, so it can't be
 * templated from this constant.
 */
const PAUSE_RAMP_MS = 480;

function readStoredPaused(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(PAUSE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeStoredPaused(paused: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (paused) window.localStorage.setItem(PAUSE_STORAGE_KEY, '1');
    else window.localStorage.removeItem(PAUSE_STORAGE_KEY);
  } catch {
    // Storage full or blocked (private browsing) — the session keeps the in-memory preference.
  }
}

function PauseGlyph() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <rect x="1.5" y="0.5" width="2.4" height="9" rx="0.7" fill="currentColor" />
      <rect x="6.1" y="0.5" width="2.4" height="9" rx="0.7" fill="currentColor" />
    </svg>
  );
}

function PlayGlyph() {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
      <path
        d="M1.2 0.6v8.8a.6.6 0 0 0 .93.5l6.9-4.4a.6.6 0 0 0 0-1L2.13.1a.6.6 0 0 0-.93.5Z"
        fill="currentColor"
      />
    </svg>
  );
}

export interface IdleStageProps {
  /** Theatre visuals. Themes author these; the stage owns the guardrails. */
  children?: ReactNode;
  /**
   * Force a stage (stories, capture rigs — §6 captures idle by override,
   * never by waiting). Omit to observe `data-idle` on :root.
   */
  stage?: IdleStageName;
  /** Wake exit choreography length, ms (≤400 per contract). Cosmetic only. */
  exitMs?: number;
  className?: string;
}

/*
 * IdleStage — the portal overlay full theatre mounts through. It owns the
 * wake contract centrally so theme visuals can never break it:
 *
 *   - pointer-events: none, always — the overlay never gates input, so wake
 *     is < 100ms by construction (the page underneath never stopped being
 *     interactive) and scroll/selection/focus/form state are untouched
 *   - position: fixed — zero CLS; nothing in the layout moves
 *   - aria-hidden — decoration, invisible to the accessibility tree
 *   - on wake the visuals get `data-state="waking"` for exitMs (embers snuff,
 *     dust reassembles — cosmetic), then unmount and all work stops
 *
 * Stage state arrives via the `data-idle` attribute useIdleTheatre maintains
 * on :root, observed with a MutationObserver — which is also why a test-only
 * `data-idle` override works end-to-end without waiting out the thresholds.
 *
 * It also owns the one system-level pause (WCAG 2.2.2 + house Principle 5):
 * a real <button>, sibling to the aria-hidden visuals (never inside — an
 * aria-hidden ancestor can't be un-hidden by a descendant), so it stays in
 * the accessibility tree and keyboard-reachable while the overlay itself
 * stays inert. Pausing ramps the theatre to a painted still (crossfade
 * gated by --cy-motion, instant under reduced motion) and, once settled,
 * unmounts the live visuals entirely — there is nothing left to schedule a
 * frame, so every rAF/canvas loop a theatre started stops with it. The
 * preference persists to localStorage, so a paused theatre stays paused
 * across idle re-triggers (and reloads) until the same control un-pauses
 * it. The control carries IDLE_PAUSE_CONTROL_ATTR so the wake gate in
 * use-idle-theatre.ts can carve it out: operating it must never itself
 * count as the wake that would dismiss the thing it's trying to pause.
 */
/** @summary Displays idle visuals in a portal without blocking page input. */
export function IdleStage({ children, stage: forced, exitMs = 400, className }: IdleStageProps) {
  const [observed, setObserved] = useState<IdleStageName>('none');

  useEffect(() => {
    if (forced !== undefined) return;
    const root = document.documentElement;
    const read = () => setObserved((root.dataset['idle'] as IdleStageName | undefined) ?? 'none');
    read();
    const observer = new MutationObserver(read);
    observer.observe(root, { attributes: true, attributeFilter: ['data-idle'] });
    return () => observer.disconnect();
  }, [forced]);

  const stage = forced ?? observed;

  const [waking, setWaking] = useState(false);
  const wasTheatre = useRef(false);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (stage === 'theatre') {
      if (exitTimer.current !== undefined) clearTimeout(exitTimer.current);
      exitTimer.current = undefined;
      wasTheatre.current = true;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Cancel the outgoing transition on theatre re-entry without an extra timer.
      setWaking(false);
      return;
    }
    if (!wasTheatre.current) return;
    wasTheatre.current = false;
    setWaking(true);
    exitTimer.current = setTimeout(() => {
      exitTimer.current = undefined;
      setWaking(false);
    }, exitMs);
  }, [stage, exitMs]);
  useEffect(
    () => () => {
      if (exitTimer.current !== undefined) clearTimeout(exitTimer.current);
    },
    [],
  );

  const [paused, setPaused] = useState(readStoredPaused);
  // Settles PAUSE_RAMP_MS after `paused` flips true — the live theatre stays
  // mounted (and animating) through the ramp, then unmounts once settled.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!paused) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Clear the prior pause ramp before a subsequent pause.
      setSettled(false);
      return;
    }
    const motion = readNumberProp(document.documentElement, '--cy-motion');
    if (Number.isFinite(motion) && motion <= 0) {
      setSettled(true);
      return;
    }
    const timer = setTimeout(() => setSettled(true), PAUSE_RAMP_MS);
    return () => clearTimeout(timer);
  }, [paused]);

  const togglePaused = () => {
    setPaused((prev) => {
      const next = !prev;
      writeStoredPaused(next);
      return next;
    });
  };

  if (stage !== 'theatre' && !waking) return null;

  // The still fully replaces the live visuals once settled — that unmount IS
  // the "all rAF/canvas work stops" guarantee (nothing is left to schedule a
  // frame). Through the ramp both are mounted, crossfading.
  const liveMounted = !paused || !settled;

  return createPortal(
    <>
      <div
        aria-hidden="true"
        data-state={stage === 'theatre' ? 'on' : 'waking'}
        className={cn('cy-idle-stage pointer-events-none fixed inset-0 z-40', className)}
      >
        {liveMounted && children}
        <div
          aria-hidden="true"
          className={cn(
            'cy-idle-stage-still pointer-events-none absolute inset-0',
            'transition-opacity duration-[calc(480ms*var(--cy-motion,1))] ease-cy motion-reduce:transition-none',
            paused ? 'opacity-100' : 'opacity-0',
          )}
          style={{ background: 'color-mix(in srgb, var(--cy-surface-canvas) 78%, transparent)' }}
        />
      </div>
      {stage === 'theatre' && (
        <button
          type="button"
          {...{ [IDLE_PAUSE_CONTROL_ATTR]: '' }}
          onClick={togglePaused}
          aria-pressed={paused}
          aria-label={paused ? 'Resume idle scene' : 'Pause idle scene'}
          className={cn(
            'cy-idle-pause pointer-events-auto fixed right-4 z-50',
            'bottom-[max(1rem,env(safe-area-inset-bottom))]',
            'grid min-h-[var(--cy-target-min)] min-w-[var(--cy-target-min)] place-items-center',
            'cursor-pointer rounded-control border border-line bg-paper text-ink-muted shadow-overlay',
            'outline-none transition-colors duration-[var(--cy-dur-fast)] ease-cy motion-reduce:transition-none',
            'hover:bg-pressed hover:text-ink focus-visible:shadow-[var(--cy-focus-ring)]',
          )}
        >
          {paused ? <PlayGlyph /> : <PauseGlyph />}
        </button>
      )}
    </>,
    document.body,
  );
}
