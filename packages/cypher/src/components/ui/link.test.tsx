import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Link } from './link';

describe('Link', () => {
  it('R2: announces a new tab in the external link name', () => {
    render(
      <Link href="https://example.com" external>
        Docs
      </Link>,
    );
    expect(screen.queryByRole('link', { name: 'Docs (opens in a new tab)' })).not.toBeNull();
    expect(screen.getByText('(opens in a new tab)').classList.contains('sr-only')).toBe(true);
  });

  it('R2: localizes the warning only for links opening a new tab', () => {
    render(
      <>
        <Link href="https://example.com" external externalLabel="(nouvel onglet)">
          Guide
        </Link>
        <Link href="/help" externalLabel="(nouvel onglet)">
          Aide
        </Link>
        <Link href="https://example.com" external target="_self">
          Suite
        </Link>
      </>,
    );
    expect(screen.queryByRole('link', { name: 'Guide (nouvel onglet)' })).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Aide' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Suite' })).toBeDefined();
  });

  it('marks external links safely', () => {
    render(
      <Link href="https://x.dev" external>
        out
      </Link>,
    );
    const a = screen.getByRole('link');
    expect(a.getAttribute('rel')).toBe('noreferrer');
    expect(a.getAttribute('target')).toBe('_blank');
    expect(a.textContent).toContain('↗');
  });
  it('removes disabled links from navigation and suppresses activation', () => {
    const onClick = vi.fn<() => void>();
    render(
      <Link href="#destination" disabled onClick={onClick}>
        x
      </Link>,
    );
    const anchor = screen.getByText('x');
    expect(anchor.getAttribute('tabindex')).toBe('-1');
    expect(anchor.getAttribute('href')).toBeNull();
    expect(screen.queryByRole('link', { name: 'x' })).toBeNull();

    fireEvent.keyDown(anchor, { key: 'Enter' });
    expect(fireEvent.click(anchor)).toBe(false);
    expect(onClick).not.toHaveBeenCalled();
  });
});
