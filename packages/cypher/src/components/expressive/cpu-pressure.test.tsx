import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CpuPressure } from './cpu-pressure';

/*
 * jsdom (like most non-Chromium browsers, and Chromium outside a secure
 * context) carries no PressureObserver global — the "unknown" path is what
 * CpuPressure renders with zero setup. The "live" path is exercised by
 * stubbing the global present, mirroring prop-for-that's own source check.
 */
const mockPressureObserverSupported = () => {
  class FakePressureObserver {
    observe() {
      return Promise.resolve();
    }
    disconnect() {}
  }
  Object.defineProperty(globalThis, 'PressureObserver', {
    value: FakePressureObserver,
    configurable: true,
  });
};

describe('CpuPressure', () => {
  afterEach(() => {
    delete (globalThis as typeof globalThis & { PressureObserver?: unknown }).PressureObserver;
  });

  describe('Compute Pressure API absent (the honest-absence state)', () => {
    it('renders unknown, not a fabricated nominal reading', () => {
      const { container } = render(<CpuPressure />);
      const badge = container.firstElementChild as HTMLElement;
      expect(badge.getAttribute('role')).toBe('status');
      expect(badge.getAttribute('aria-label')).toBe('System pressure: unknown');
      expect(container.querySelector('[style*="--live-cpu-pressure"]')).toBeNull();
      expect(badge.textContent).toContain('?');
    });

    it('folds an optional label into the unknown accessible name, distinguishing it from nominal', () => {
      render(<CpuPressure label="worker" />);
      expect(
        screen.getByRole('status', { name: 'System pressure: worker — unknown' }),
      ).toBeTruthy();
    });
  });

  describe('Compute Pressure API present', () => {
    it('lights four steps from the live cpu-pressure var', () => {
      mockPressureObserverSupported();
      const { container } = render(<CpuPressure />);
      const badge = container.firstElementChild as HTMLElement;
      expect(badge.getAttribute('role')).toBe('status');
      const steps = container.querySelectorAll('[aria-hidden="true"] > span');
      expect(steps).toHaveLength(4);
      expect((steps[2] as HTMLElement).style.opacity).toContain('var(--live-cpu-pressure, 0) - 2');
      expect((steps[2] as HTMLElement).style.backgroundColor).toContain('--cpu-tint');
    });

    it('alarms the tint to flag at serious and critical via equality style queries', () => {
      mockPressureObserverSupported();
      const { container } = render(<CpuPressure />);
      const badge = container.firstElementChild as HTMLElement;
      expect(badge.className).toContain('[--cpu-tint:var(--cy-accent)]');
      expect(badge.className).toContain('@container_style(--live-cpu-pressure:2)');
      expect(badge.className).toContain('@container_style(--live-cpu-pressure:3)');
    });

    it('renders an optional label into the accessible name', () => {
      mockPressureObserverSupported();
      render(<CpuPressure label="worker" />);
      expect(screen.getByRole('status', { name: 'System pressure: worker' })).toBeDefined();
    });
  });
});
