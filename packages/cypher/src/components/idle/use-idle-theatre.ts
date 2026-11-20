import type { Source } from 'prop-for-that';
import { useLiveProps } from '@/lib/live-props';

/** Stage enum mirrored onto `data-idle` on :root. */
export type IdleStageName = 'none' | 'first' | 'theatre';

/** Ceiling for --live-idle so CSS math never sees runaway values. */
const IDLE_CLAMP_SECONDS = 600;

const ACTIVITY_EVENTS = [
  'pointermove',
  'pointerdown',
  'wheel',
  'touchstart',
  'keydown',
  'scroll',
] as const;

const FORM_CONTROLS = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/*
 * IdleStage's system pause control carries this marker so the wake gate can
 * carve it out deliberately: input that targets the control itself must be
 * operable without dismissing the theatre it controls (WCAG 2.2.2 — the
 * pause mechanism can't require surviving the thing it's meant to stop).
 */
export const IDLE_PAUSE_CONTROL_ATTR = 'data-cy-idle-pause';

const isPauseControlEvent = (event: Event): boolean => {
  const target = event.target;
  return target instanceof Element && target.closest(`[${IDLE_PAUSE_CONTROL_ATTR}]`) !== null;
};

/*
 * Threshold tokens are tokenized (axis 11): --cy-idle-first / --cy-idle-theatre,
 * seconds, emitted on :root by the token pipeline and overridable per theme or
 * per surface. Computed style first (stylesheet tokens), inline style as the
 * jsdom-safe fallback, contract defaults last.
 */
export const readNumberProp = (root: HTMLElement, name: string): number => {
  let raw = '';
  try {
    raw = getComputedStyle(root).getPropertyValue(name);
  } catch {
    // jsdom without a computed-style implementation for custom props
  }
  if (!raw.trim()) raw = root.style.getPropertyValue(name);
  return parseFloat(raw);
};

const readThreshold = (root: HTMLElement, name: string, fallback: number): number => {
  const value = readNumberProp(root, name);
  return Number.isFinite(value) && value > 0 ? value : fallback;
};

/** Stage enum ordered low → high so a device ceiling can cap the natural stage. */
const STAGE_ORDER: readonly IdleStageName[] = ['none', 'first', 'theatre'];

const capStage = (natural: IdleStageName, ceiling: IdleStageName): IdleStageName => {
  const index = Math.min(STAGE_ORDER.indexOf(natural), STAGE_ORDER.indexOf(ceiling));
  return STAGE_ORDER[index] ?? 'none';
};

/*
 * deviceIdleCeiling — the device-vitals gate (axis 11's own step-down
 * consumer), exported and pure so it's independently testable. Reads Compute
 * Pressure as the ordinal it actually is (nominal=0/fair=1/serious=2/
 * critical=3), not a single collapsed cutoff, and maps it onto the stage
 * enum this contract already owns — the report's "shader → painted still →
 * flat token" ladder, spent as "theatre → first → none": serious pressure or
 * a low, unplugged battery caps the reachable stage at 'first' (the CSS-only
 * sign — no shader, no canvas); critical pressure or a near-dead unplugged
 * battery caps it at 'none' (flat — nothing renders, nothing runs). A
 * missing reading never gates: only a positive signal steps the tier down.
 */
export function deviceIdleCeiling(root: HTMLElement): IdleStageName {
  const level = readNumberProp(root, '--live-battery-level');
  const charging = readNumberProp(root, '--live-battery-charging');
  const pressure = readNumberProp(root, '--live-cpu-pressure');
  const unplugged = Number.isFinite(level) && charging !== 1;
  const lowBattery = unplugged && level < 0.2;
  const criticalBattery = unplugged && level < 0.08;
  if (pressure === 3 || criticalBattery) return 'none';
  if ((Number.isFinite(pressure) && pressure >= 2) || lowBattery) return 'first';
  return 'theatre';
}

/*
 * idleTheatre — the prop-for-that source behind axis 11 (idle metaphor).
 *
 * Emits idle seconds to `--live-idle` (clamped, integer) and the stage enum to
 * `data-idle="none|first|theatre"` on :root. First signs are pure CSS keyed off
 * those two; full theatre mounts through <IdleStage>, which owns the wake
 * contract. The never-list lives HERE, centrally, so themes author visuals only
 * and can never break the guardrails:
 *
 *   - text selected · form control focused · media playing · printing → no staging
 *   - document hidden → all work pauses (zero background CPU)
 *   - prefers-reduced-motion → stage caps at 'first' (at most a slow static dim)
 *   - machine vitals via prop-for-that (--live-battery-*, --live-cpu-pressure,
 *     when a host binds those sources) → deviceIdleCeiling steps the ambient
 *     tier down by the read ordinal (serious/low-battery caps at 'first',
 *     critical/near-dead caps at 'none')
 *
 * Wake: any input resets the stage synchronously in the event listener — the
 * overlay never intercepts events, so the page is interactive the whole time.
 * The one deliberate carve-out is IdleStage's own pause control: input whose
 * target carries IDLE_PAUSE_CONTROL_ATTR never wakes (isPauseControlEvent) —
 * the pause mechanism has to survive pressing it.
 */
export const idleTheatre: Source = {
  key: 'idle',
  scope: 'global',
  props: { idle: { syntax: '<number>', initial: '0' } },
  start(ctx) {
    const root = ctx.target;
    const doc = root.ownerDocument;
    const win = doc.defaultView;
    if (!win) return () => {};

    let lastActivity = Date.now();
    let printing = false;
    let written = -1;
    let stage: IdleStageName | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;

    const write = (seconds: number) => {
      const clamped = Math.max(0, Math.min(IDLE_CLAMP_SECONDS, Math.floor(seconds)));
      if (clamped === written) return;
      written = clamped;
      ctx.write('idle', clamped);
    };

    const setStage = (next: IdleStageName) => {
      if (next === stage) return;
      stage = next;
      doc.documentElement.dataset['idle'] = next;
    };

    const gated = (): boolean => {
      if (printing) return true;
      try {
        const selection = doc.getSelection();
        if (selection && !selection.isCollapsed) return true;
      } catch {
        // Selection API absent — nothing to guard
      }
      const active = doc.activeElement;
      if (active && active.matches(FORM_CONTROLS)) return true;
      for (const media of doc.querySelectorAll<HTMLMediaElement>('video, audio')) {
        if (!media.paused && !media.ended) return true;
      }
      return false;
    };

    // Reduced motion is its own ceiling (never lower than 'first' — at most a
    // slow static dim), combined with deviceIdleCeiling's ordinal read below.
    const motionCeiling = (): IdleStageName => {
      try {
        if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'first';
      } catch {
        // no matchMedia — assume motion is fine
      }
      return 'theatre';
    };

    const wake = () => {
      lastActivity = Date.now();
      write(0);
      setStage('none');
    };

    // The pause control is exempt (see IDLE_PAUSE_CONTROL_ATTR): pressing it
    // must not wake the theatre it's meant to stop. Tab is also exempt while
    // theatre is active so keyboard focus can reach that control.
    const onActivity = (event: Event) => {
      if (isPauseControlEvent(event)) return;
      if (stage === 'theatre' && event instanceof KeyboardEvent && event.key === 'Tab') return;
      wake();
    };

    const tick = () => {
      if (doc.visibilityState === 'hidden') return;
      if (gated()) {
        wake();
        return;
      }
      const seconds = (Date.now() - lastActivity) / 1000;
      write(seconds);
      const first = readThreshold(root, '--cy-idle-first', 45);
      const theatre = readThreshold(root, '--cy-idle-theatre', 120);
      const natural: IdleStageName =
        seconds >= theatre ? 'theatre' : seconds >= first ? 'first' : 'none';
      const ceiling = capStage(motionCeiling(), deviceIdleCeiling(root));
      setStage(capStage(natural, ceiling));
    };

    const startTimer = () => {
      timer ??= setInterval(tick, 1000);
    };
    const stopTimer = () => {
      if (timer === undefined) return;
      clearInterval(timer);
      timer = undefined;
    };

    const onVisibility = () => {
      if (doc.visibilityState === 'hidden') {
        stopTimer();
        wake();
      } else {
        wake();
        startTimer();
      }
    };

    const onBeforePrint = () => {
      printing = true;
      wake();
    };
    const onAfterPrint = () => {
      printing = false;
      lastActivity = Date.now();
    };

    for (const type of ACTIVITY_EVENTS) {
      win.addEventListener(type, onActivity, { capture: true, passive: true });
    }
    doc.addEventListener('visibilitychange', onVisibility);
    win.addEventListener('beforeprint', onBeforePrint);
    win.addEventListener('afterprint', onAfterPrint);

    wake();
    if (doc.visibilityState !== 'hidden') startTimer();

    return () => {
      stopTimer();
      for (const type of ACTIVITY_EVENTS) {
        win.removeEventListener(type, onActivity, { capture: true });
      }
      doc.removeEventListener('visibilitychange', onVisibility);
      win.removeEventListener('beforeprint', onBeforePrint);
      win.removeEventListener('afterprint', onAfterPrint);
      delete doc.documentElement.dataset['idle'];
    };
  },
};

/*
 * useIdleTheatre — a surface's opt-in to idle theatre (axis 11). Mount once
 * per document (app shell, lab page, Storybook preview). Binding rides the
 * house live-props hook: best-effort, degrades to nothing rather than crash.
 */
export function useIdleTheatre(): void {
  useLiveProps(['idle'], { plugins: [idleTheatre], global: true });
}
