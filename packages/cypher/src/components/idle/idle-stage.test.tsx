import { useEffect } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { IdleStage } from './idle-stage';

/** Stands in for a real theatre's canvas rig: one self-perpetuating rAF loop. */
function FakeTheatre() {
  useEffect(() => {
    let frame = requestAnimationFrame(function loop() {
      frame = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return <div data-testid="fx" />;
}

describe('IdleStage', () => {
  afterEach(() => {
    delete document.documentElement.dataset['idle'];
  });

  it('renders nothing outside theatre', () => {
    render(
      <IdleStage stage="none">
        <div data-testid="fx" />
      </IdleStage>,
    );
    expect(screen.queryByTestId('fx')).toBeNull();
  });

  it('mounts visuals into a body portal that can never gate input', () => {
    render(
      <IdleStage stage="theatre">
        <div data-testid="fx" />
      </IdleStage>,
    );
    const overlay = document.body.querySelector('.cy-idle-stage');
    expect(overlay).not.toBeNull();
    expect(overlay?.parentElement).toBe(document.body);
    expect(overlay?.getAttribute('aria-hidden')).toBe('true');
    expect(overlay?.className).toContain('pointer-events-none');
    expect(overlay?.className).toContain('fixed');
    expect(overlay?.getAttribute('data-state')).toBe('on');
    expect(screen.getByTestId('fx')).toBeTruthy();
  });

  it('observes data-idle on :root when no stage is forced (capture-override path)', async () => {
    render(
      <IdleStage>
        <div data-testid="fx" />
      </IdleStage>,
    );
    expect(screen.queryByTestId('fx')).toBeNull();

    await act(async () => {
      document.documentElement.dataset['idle'] = 'theatre';
      await Promise.resolve();
    });
    await waitFor(() => expect(screen.getByTestId('fx')).toBeTruthy());

    await act(async () => {
      document.documentElement.dataset['idle'] = 'none';
      await Promise.resolve();
    });
    await waitFor(() =>
      expect(document.body.querySelector('.cy-idle-stage')?.getAttribute('data-state')).toBe(
        'waking',
      ),
    );
  });

  describe('wake choreography', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('keeps visuals mounted as data-state=waking for exitMs, then unmounts', () => {
      const { rerender } = render(
        <IdleStage stage="theatre" exitMs={400}>
          <div data-testid="fx" />
        </IdleStage>,
      );
      expect(screen.getByTestId('fx')).toBeTruthy();

      rerender(
        <IdleStage stage="none" exitMs={400}>
          <div data-testid="fx" />
        </IdleStage>,
      );
      const overlay = document.body.querySelector('.cy-idle-stage');
      expect(overlay?.getAttribute('data-state')).toBe('waking');

      act(() => vi.advanceTimersByTime(400));
      expect(screen.queryByTestId('fx')).toBeNull();
    });

    it('finishes the theatre exit when the stage changes again during waking', () => {
      const { rerender } = render(
        <IdleStage stage="theatre" exitMs={400}>
          <div data-testid="fx" />
        </IdleStage>,
      );

      rerender(
        <IdleStage stage="none" exitMs={400}>
          <div data-testid="fx" />
        </IdleStage>,
      );
      act(() => vi.advanceTimersByTime(200));
      rerender(
        <IdleStage stage="first" exitMs={400}>
          <div data-testid="fx" />
        </IdleStage>,
      );
      act(() => vi.advanceTimersByTime(200));

      expect(screen.queryByTestId('fx')).toBeNull();
      expect(document.body.querySelector('.cy-idle-stage')).toBeNull();
    });

    it('never enters waking if theatre was never reached', () => {
      const { rerender } = render(
        <IdleStage stage="first">
          <div data-testid="fx" />
        </IdleStage>,
      );
      rerender(
        <IdleStage stage="none">
          <div data-testid="fx" />
        </IdleStage>,
      );
      expect(document.body.querySelector('.cy-idle-stage')).toBeNull();
    });
  });

  describe('pause control', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => {
      vi.useRealTimers();
      window.localStorage.removeItem('cy-idle-paused');
    });

    it('is a real, keyboard-reachable, labelled button — not swallowed by the aria-hidden visuals', () => {
      render(
        <IdleStage stage="theatre">
          <FakeTheatre />
        </IdleStage>,
      );
      const button = screen.getByRole('button', { name: 'Pause idle scene' });
      expect(button.tagName).toBe('BUTTON');
      expect(button.closest('[aria-hidden="true"]')).toBeNull();
      expect(button.getAttribute('aria-pressed')).toBe('false');
    });

    it('does not render while there is no theatre to pause', () => {
      render(
        <IdleStage stage="none">
          <FakeTheatre />
        </IdleStage>,
      );
      expect(screen.queryByRole('button', { name: /idle scene/ })).toBeNull();
    });

    it('pausing ramps the theatre to a painted still and, once settled, stops its rAF loop entirely', () => {
      const raf = vi.spyOn(window, 'requestAnimationFrame');
      const cancel = vi.spyOn(window, 'cancelAnimationFrame');
      render(
        <IdleStage stage="theatre">
          <FakeTheatre />
        </IdleStage>,
      );
      expect(screen.getByTestId('fx')).toBeTruthy();
      expect(raf).toHaveBeenCalled();
      const callsBeforePause = raf.mock.calls.length;

      fireEvent.click(screen.getByRole('button', { name: 'Pause idle scene' }));
      // Ramp: the live theatre (and its loop) is still mounted mid-transition.
      expect(screen.getByTestId('fx')).toBeTruthy();

      act(() => vi.advanceTimersByTime(480));
      // Settled: the live theatre unmounted, cancelling its in-flight frame —
      // nothing is left to schedule another one.
      expect(screen.queryByTestId('fx')).toBeNull();
      expect(cancel).toHaveBeenCalled();
      const callsAfterSettle = raf.mock.calls.length;

      act(() => vi.advanceTimersByTime(5000));
      expect(raf.mock.calls.length).toBe(callsAfterSettle);
      expect(raf.mock.calls.length).toBeGreaterThanOrEqual(callsBeforePause);
    });

    it('a paused theatre stays paused across an idle re-trigger, and the preference persists to localStorage', () => {
      const { unmount } = render(
        <IdleStage stage="theatre">
          <FakeTheatre />
        </IdleStage>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Pause idle scene' }));
      act(() => vi.advanceTimersByTime(480));
      expect(window.localStorage.getItem('cy-idle-paused')).toBe('1');
      unmount();

      // A fresh mount (a later idle re-trigger) reads the stored preference:
      // it starts already paused (the resume label, not pause) and settles
      // on the still without any further action — the preference, not a
      // live animation frame, is what survived.
      render(
        <IdleStage stage="theatre">
          <FakeTheatre />
        </IdleStage>,
      );
      expect(screen.getByRole('button', { name: 'Resume idle scene' })).toBeTruthy();
      act(() => vi.advanceTimersByTime(480));
      expect(screen.queryByTestId('fx')).toBeNull();
    });

    it('unpausing (the same control) resumes the live theatre', () => {
      render(
        <IdleStage stage="theatre">
          <FakeTheatre />
        </IdleStage>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Pause idle scene' }));
      act(() => vi.advanceTimersByTime(480));
      expect(screen.queryByTestId('fx')).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Resume idle scene' }));
      expect(screen.getByTestId('fx')).toBeTruthy();
      expect(window.localStorage.getItem('cy-idle-paused')).toBeNull();
    });

    it('the wake contract is unaffected: pressing pause does not itself dismiss the theatre', () => {
      render(
        <IdleStage stage="theatre">
          <FakeTheatre />
        </IdleStage>,
      );
      // A pointerdown targeting the control (the real sequence a click fires)
      // must not have gated the click that follows — dispatched exactly like
      // fireEvent.click would, so this proves the same path a real press
      // takes never got intercepted upstream (use-idle-theatre.test.ts covers
      // the wake gate itself; this proves the control still works end to end).
      const button = screen.getByRole('button', { name: 'Pause idle scene' });
      fireEvent.pointerDown(button);
      fireEvent.click(button);
      expect(button.getAttribute('aria-pressed')).toBe('true');
    });

    it('is instant, not ramped, under reduced motion (--cy-motion: 0)', () => {
      document.documentElement.style.setProperty('--cy-motion', '0');
      render(
        <IdleStage stage="theatre">
          <FakeTheatre />
        </IdleStage>,
      );
      fireEvent.click(screen.getByRole('button', { name: 'Pause idle scene' }));
      // No timer advance at all — settles synchronously in the effect.
      expect(screen.queryByTestId('fx')).toBeNull();
      document.documentElement.style.removeProperty('--cy-motion');
    });

    it('axe: the pause control and the theatre it controls carry no violations', async () => {
      vi.useRealTimers(); // vitest-axe's internals rely on real timers
      render(
        <IdleStage stage="theatre">
          <FakeTheatre />
        </IdleStage>,
      );
      const results = await axe(document.body, {
        rules: { 'color-contrast': { enabled: false } },
      });
      expect(results.violations).toEqual([]);
    });
  });
});
