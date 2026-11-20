import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { NetworkBadge } from './network-badge';

/*
 * jsdom (like most non-Chromium browsers) carries no `navigator.connection`
 * — the "unknown" path for the connection-derived bars/save-data is what
 * NetworkBadge renders with zero setup. The "live" path is exercised by
 * stubbing the property present, mirroring prop-for-that's own source check.
 * `navigator.onLine` is universal, so the offline-dim behavior is unaffected
 * either way and isn't covered by this mock.
 */
const mockConnectionSupported = () => {
  Object.defineProperty(navigator, 'connection', {
    value: {
      effectiveType: '4g',
      downlink: 10,
      rtt: 50,
      saveData: false,
      addEventListener() {},
      removeEventListener() {},
    },
    configurable: true,
  });
};

describe('NetworkBadge', () => {
  afterEach(() => {
    delete (navigator as Navigator & { connection?: unknown }).connection;
  });

  describe('Network Information API absent (the honest-absence state)', () => {
    it('announces the connection detail as unknown, not a fabricated full-strength reading', () => {
      render(<NetworkBadge />);
      const badge = screen.getByRole('status', {
        name: 'Network status: network — connection detail unknown',
      });
      expect(badge.textContent).toContain('network');
    });

    it('renders no bars or save-data dot bound to the live var — nothing here fakes a reading', () => {
      const { container } = render(<NetworkBadge />);
      expect(container.querySelector('[style*="--live-net-type"]')).toBeNull();
      expect(container.querySelector('[title="Data saver"]')).toBeNull();
      expect(container.querySelector('span[aria-hidden="true"]')?.textContent).toContain('?');
    });

    it('the online dim stays real regardless — only the connection-derived cluster is unknown', () => {
      const { container } = render(<NetworkBadge />);
      const badge = container.firstElementChild as HTMLElement;
      expect(badge.className).toContain('var(--live-online,1)');
    });
  });

  describe('Network Information API present', () => {
    it('announces as a status and shows the default label', () => {
      mockConnectionSupported();
      render(<NetworkBadge />);
      const badge = screen.getByRole('status', { name: 'Network status: network' });
      expect(badge.textContent).toContain('network');
    });

    it('renders an optional label into the accessible name', () => {
      mockConnectionSupported();
      render(<NetworkBadge label="api uplink" />);
      expect(
        screen.getByRole('status', { name: 'Network status: api uplink' }).textContent,
      ).toContain('api uplink');
    });

    it('lights four decorative bars from the live net-type var', () => {
      mockConnectionSupported();
      const { container } = render(<NetworkBadge />);
      const cluster = container.querySelector('span[aria-hidden="true"]') as HTMLElement;
      const bars = cluster.querySelectorAll('span');
      expect(bars).toHaveLength(4);
      bars.forEach((bar, index) => {
        expect(bar.style.opacity).toContain(`var(--live-net-type, 4) - ${index}`);
      });
    });

    it('carries the save-data dot and dims the whole badge when offline', () => {
      mockConnectionSupported();
      const { container } = render(<NetworkBadge />);
      const dot = container.querySelector('[title="Data saver"]') as HTMLElement;
      expect(dot.className).toContain('var(--live-net-save-data,0)');
      const badge = container.firstElementChild as HTMLElement;
      expect(badge.className).toContain('var(--live-online,1)');
    });
  });
});
