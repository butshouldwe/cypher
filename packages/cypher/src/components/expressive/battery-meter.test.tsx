import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BatteryMeter } from './battery-meter';

/*
 * jsdom carries no Battery Status API by default — the same absence real
 * users hit on most browsers — so the "unknown" path is what BatteryMeter
 * renders with zero setup. The "live" path is exercised by stubbing the API
 * present, mirroring what prop-for-that's own source checks (navigator.getBattery).
 */
const mockBatterySupported = () => {
  Object.defineProperty(navigator, 'getBattery', {
    value: () =>
      Promise.resolve({
        level: 1,
        charging: false,
        addEventListener() {},
        removeEventListener() {},
      }),
    configurable: true,
  });
};

describe('BatteryMeter', () => {
  afterEach(() => {
    delete (navigator as Navigator & { getBattery?: unknown }).getBattery;
  });

  describe('Battery Status API absent (the honest-absence state)', () => {
    it('renders unknown, not a fabricated full-and-unplugged reading', () => {
      const { container } = render(<BatteryMeter />);
      const badge = container.firstElementChild as HTMLElement;
      expect(badge.getAttribute('role')).toBe('status');
      expect(badge.getAttribute('aria-label')).toBe('Battery level: unknown');
      // No live-var-bound fill or bolt — nothing here fakes a reading.
      expect(container.querySelector('[style*="--live-battery-level"]')).toBeNull();
      expect(container.querySelector('svg')).toBeNull();
      expect(badge.textContent).toContain('?');
    });

    it('folds an optional label into the unknown accessible name, distinguishing it from a real reading', () => {
      render(<BatteryMeter label="host" />);
      expect(screen.getByRole('status', { name: 'Battery: host — unknown' })).toBeTruthy();
    });
  });

  describe('Battery Status API present', () => {
    it('fills on the live battery-level var and shows a charging bolt on the charging var', () => {
      mockBatterySupported();
      const { container } = render(<BatteryMeter />);
      const badge = container.firstElementChild as HTMLElement;
      expect(badge.getAttribute('role')).toBe('status');
      expect(badge.getAttribute('aria-label')).toBe('Battery level');

      const fill = container.querySelector('[aria-hidden="true"] span span') as HTMLElement;
      expect(fill.style.width).toContain('var(--live-battery-level, 1)');

      const bolt = container.querySelector('svg') as SVGElement;
      expect(bolt.style.opacity).toContain('var(--live-battery-charging, 0)');
    });

    it('renders an optional label into the accessible name', () => {
      mockBatterySupported();
      render(<BatteryMeter label="host" />);
      expect(screen.getByRole('status', { name: 'Battery: host' }).textContent).toContain('host');
    });
  });
});
