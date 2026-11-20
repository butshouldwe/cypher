import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SourceContext } from 'prop-for-that';
import {
  IDLE_PAUSE_CONTROL_ATTR,
  deviceIdleCeiling,
  idleTheatre,
  useIdleTheatre,
} from './use-idle-theatre';

/*
 * The source is tested directly against a fake SourceContext — the batched
 * writer and rAF loop belong to prop-for-that, not to this contract. Fake
 * timers drive Date + setInterval; thresholds are set inline on :root
 * (--cy-idle-first / --cy-idle-theatre), the tokenized path.
 */

const root = () => document.documentElement;

const startIdle = () => {
  const writes: Array<[string, number | string]> = [];
  const ctx = {
    target: root(),
    config: {},
    write: (name: string, value: number | string) => writes.push([name, value]),
  } as unknown as SourceContext;
  const dispose = idleTheatre.start(ctx);
  return { writes, dispose };
};

const lastIdleWrite = (writes: Array<[string, number | string]>) =>
  writes.filter(([name]) => name === 'idle').at(-1)?.[1];

describe('idleTheatre source', () => {
  let dispose: (() => void) | undefined;

  beforeEach(() => {
    vi.useFakeTimers();
    root().style.setProperty('--cy-idle-first', '2');
    root().style.setProperty('--cy-idle-theatre', '4');
  });

  afterEach(() => {
    dispose?.();
    dispose = undefined;
    root().style.cssText = '';
    delete root().dataset['idle'];
    document.body.innerHTML = '';
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('progresses none → first → theatre at the tokenized thresholds', () => {
    const idle = startIdle();
    dispose = idle.dispose;
    expect(root().dataset['idle']).toBe('none');

    vi.advanceTimersByTime(2000);
    expect(root().dataset['idle']).toBe('first');
    expect(lastIdleWrite(idle.writes)).toBe(2);

    vi.advanceTimersByTime(2000);
    expect(root().dataset['idle']).toBe('theatre');
    expect(lastIdleWrite(idle.writes)).toBe(4);
  });

  it('wakes synchronously on input: stage none + --live-idle 0, no tick needed', () => {
    const idle = startIdle();
    dispose = idle.dispose;
    vi.advanceTimersByTime(5000);
    expect(root().dataset['idle']).toBe('theatre');

    window.dispatchEvent(new Event('pointerdown'));
    expect(root().dataset['idle']).toBe('none');
    expect(lastIdleWrite(idle.writes)).toBe(0);
  });

  it('does not wake when the input targets the pause control (operable without dismissing the theatre)', () => {
    const control = document.createElement('button');
    control.setAttribute(IDLE_PAUSE_CONTROL_ATTR, '');
    document.body.append(control);
    const idle = startIdle();
    dispose = idle.dispose;
    vi.advanceTimersByTime(5000);
    expect(root().dataset['idle']).toBe('theatre');

    control.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(root().dataset['idle']).toBe('theatre');
    control.dispatchEvent(new Event('keydown', { bubbles: true }));
    expect(root().dataset['idle']).toBe('theatre');

    // A descendant of the marked control is exempt too (closest(), not ===).
    const glyph = document.createElement('span');
    control.append(glyph);
    glyph.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(root().dataset['idle']).toBe('theatre');

    // The exemption is scoped to the control — input anywhere else still wakes.
    window.dispatchEvent(new Event('pointerdown'));
    expect(root().dataset['idle']).toBe('none');
  });

  it('preserves theatre through Tab focus navigation so the pause control stays reachable', () => {
    const precedingControl = document.createElement('button');
    const pauseControl = document.createElement('button');
    pauseControl.setAttribute(IDLE_PAUSE_CONTROL_ATTR, '');
    document.body.append(precedingControl, pauseControl);
    const idle = startIdle();
    dispose = idle.dispose;
    vi.advanceTimersByTime(5000);
    expect(root().dataset['idle']).toBe('theatre');

    precedingControl.focus();
    precedingControl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    expect(root().dataset['idle']).toBe('theatre');

    pauseControl.focus();
    expect(document.activeElement).toBe(pauseControl);
    pauseControl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(root().dataset['idle']).toBe('theatre');
  });

  it('clamps --live-idle at the ceiling', () => {
    const idle = startIdle();
    dispose = idle.dispose;
    vi.advanceTimersByTime(700_000);
    expect(lastIdleWrite(idle.writes)).toBe(600);
  });

  it('never stages while a form control has focus', () => {
    const input = document.createElement('input');
    document.body.append(input);
    const idle = startIdle();
    dispose = idle.dispose;
    input.focus();
    vi.advanceTimersByTime(6000);
    expect(root().dataset['idle']).toBe('none');
    input.blur();
    vi.advanceTimersByTime(4000);
    expect(root().dataset['idle']).toBe('theatre');
  });

  it('never stages while media is playing', () => {
    const video = document.createElement('video');
    Object.defineProperty(video, 'paused', { value: false, configurable: true });
    document.body.append(video);
    const idle = startIdle();
    dispose = idle.dispose;
    vi.advanceTimersByTime(6000);
    expect(root().dataset['idle']).toBe('none');
  });

  it('never stages while text is selected', () => {
    vi.spyOn(document, 'getSelection').mockReturnValue({
      isCollapsed: false,
    } as Selection);
    const idle = startIdle();
    dispose = idle.dispose;
    vi.advanceTimersByTime(6000);
    expect(root().dataset['idle']).toBe('none');
  });

  it('never stages while printing; re-arms after', () => {
    const idle = startIdle();
    dispose = idle.dispose;
    window.dispatchEvent(new Event('beforeprint'));
    vi.advanceTimersByTime(6000);
    expect(root().dataset['idle']).toBe('none');
    window.dispatchEvent(new Event('afterprint'));
    vi.advanceTimersByTime(2000);
    expect(root().dataset['idle']).toBe('first');
  });

  it('pauses all work while the document is hidden, wakes on return', () => {
    const idle = startIdle();
    dispose = idle.dispose;
    vi.advanceTimersByTime(5000);
    expect(root().dataset['idle']).toBe('theatre');

    const visibility = vi.spyOn(document, 'visibilityState', 'get');
    visibility.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(root().dataset['idle']).toBe('none');
    const writesWhileHidden = idle.writes.length;
    vi.advanceTimersByTime(10_000);
    expect(idle.writes.length).toBe(writesWhileHidden);

    visibility.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    vi.advanceTimersByTime(2000);
    expect(root().dataset['idle']).toBe('first');
  });

  it('caps at first sign under prefers-reduced-motion', () => {
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener() {},
      removeEventListener() {},
    })) as unknown as typeof matchMedia;
    try {
      const idle = startIdle();
      dispose = idle.dispose;
      vi.advanceTimersByTime(6000);
      expect(root().dataset['idle']).toBe('first');
    } finally {
      window.matchMedia = original;
    }
  });

  it('throttles theatre to first on the machine vitals (--live-battery-*, --live-cpu-pressure)', () => {
    root().style.setProperty('--live-battery-level', '0.1');
    root().style.setProperty('--live-battery-charging', '0');
    const idle = startIdle();
    dispose = idle.dispose;
    vi.advanceTimersByTime(6000);
    expect(root().dataset['idle']).toBe('first');

    root().style.setProperty('--live-battery-level', '0.9');
    root().style.setProperty('--live-cpu-pressure', '2');
    vi.advanceTimersByTime(1000);
    expect(root().dataset['idle']).toBe('first');

    root().style.setProperty('--live-cpu-pressure', '0');
    vi.advanceTimersByTime(1000);
    expect(root().dataset['idle']).toBe('theatre');
  });

  it('critical device state steps the ambient tier further down, to none — not just first', () => {
    root().style.setProperty('--live-cpu-pressure', '3');
    const idle = startIdle();
    dispose = idle.dispose;
    vi.advanceTimersByTime(4000); // past the theatre threshold (--cy-idle-theatre: 4)
    expect(root().dataset['idle']).toBe('none');

    root().style.setProperty('--live-cpu-pressure', '0');
    root().style.setProperty('--live-battery-level', '0.05');
    root().style.setProperty('--live-battery-charging', '0');
    vi.advanceTimersByTime(1000);
    expect(root().dataset['idle']).toBe('none');
  });

  it('disposer removes the stage attribute and stops the clock', () => {
    const idle = startIdle();
    idle.dispose;
    vi.advanceTimersByTime(5000);
    idle.dispose();
    expect(root().dataset['idle']).toBeUndefined();
    const writes = idle.writes.length;
    vi.advanceTimersByTime(5000);
    expect(idle.writes.length).toBe(writes);
  });
});

describe('useIdleTheatre', () => {
  it('binds and unbinds without crashing (best-effort contract)', () => {
    const { unmount } = renderHook(() => useIdleTheatre());
    window.dispatchEvent(new Event('pointermove'));
    unmount();
    delete root().dataset['idle'];
  });
});

describe('deviceIdleCeiling (the ordinal-tier consumer, tested directly)', () => {
  afterEach(() => {
    root().style.cssText = '';
  });

  it('a missing reading never gates: no cap without a positive signal', () => {
    expect(deviceIdleCeiling(root())).toBe('theatre');
  });

  it('reads Compute Pressure as its own ordinal, not one collapsed cutoff: nominal/fair stay uncapped, serious caps at first, critical caps at none', () => {
    root().style.setProperty('--live-cpu-pressure', '0');
    expect(deviceIdleCeiling(root())).toBe('theatre');
    root().style.setProperty('--live-cpu-pressure', '1');
    expect(deviceIdleCeiling(root())).toBe('theatre');
    root().style.setProperty('--live-cpu-pressure', '2');
    expect(deviceIdleCeiling(root())).toBe('first');
    root().style.setProperty('--live-cpu-pressure', '3');
    expect(deviceIdleCeiling(root())).toBe('none');
  });

  it('reads battery the same way: low-and-unplugged caps at first, near-dead-and-unplugged caps at none, charging always exempts it', () => {
    root().style.setProperty('--live-battery-level', '0.15');
    root().style.setProperty('--live-battery-charging', '0');
    expect(deviceIdleCeiling(root())).toBe('first');

    root().style.setProperty('--live-battery-level', '0.05');
    expect(deviceIdleCeiling(root())).toBe('none');

    root().style.setProperty('--live-battery-charging', '1');
    expect(deviceIdleCeiling(root())).toBe('theatre');
  });
});
