import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { UrlPill } from './url-pill';

describe('UrlPill', () => {
  it('R3: offers breaks after dots without changing the host or link name', () => {
    const host = 'library.collections.archive.example.org:8443';
    const href = `https://${host}/map`;
    render(<UrlPill href={href} variant="site" />);
    const link = screen.getByRole('link', { name: href });
    expect(link.textContent).toBe(host);
    const prefixes = Array.from(link.querySelectorAll('wbr'), (point) => {
      const range = document.createRange();
      range.selectNodeContents(link);
      range.setEndBefore(point);
      return range.toString();
    });
    expect(prefixes).toEqual([
      'library.',
      'library.collections.',
      'library.collections.archive.',
      'library.collections.archive.example.',
    ]);
  });

  it.each([
    'javascript:void(0)',
    'data:text/plain,test',
    'ftp://example.org',
    '/about',
    'not a URL',
    'https://',
    'https://example.org:99999',
  ])('R1: leaves %s as text without controls', (href) => {
    const { container } = render(<UrlPill href={href} />);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.textContent).toBe(href);
  });

  it.each([
    ['http://example.org', 'example.org', 'http://example.org/'],
    [
      'https://example.org@example.net:8443',
      'example.net:8443',
      'https://example.org@example.net:8443/',
    ],
    // The second a is Cyrillic. Keep the ASCII host used for navigation.
    ['https://ex\u0430mple.test', 'xn--exmple-4nf.test', 'https://xn--exmple-4nf.test/'],
    [
      'https://library.catalogue.regional.collections.archive.example.org',
      'library.catalogue.regional.collections.archive.example.org',
      'https://library.catalogue.regional.collections.archive.example.org/',
    ],
  ])('R2: identifies the destination of %s without a trailing slash', (href, host, destination) => {
    render(<UrlPill href={href} />);
    const link = screen.getByRole('link', { name: destination });
    expect(link.getAttribute('href')).toBe(destination);
    expect(link.textContent).toBe(host);
  });

  it.each(['https://example.org', 'https://example.org:8443/'])(
    'R3: omits the redundant disclosure for %s',
    (href) => {
      render(<UrlPill href={href} />);
      expect(screen.getByRole('link').getAttribute('href')).toBe(new URL(href).href);
      expect(screen.queryByRole('button')).toBeNull();
    },
  );

  it.each([
    'http://example.org/',
    'https://reader@example.org/',
    'https://example.org/?page=2',
    'https://example.org/#map',
    'https://example.org/?',
    'https://example.org/#',
    'https://example.org/map',
  ])('R2: keeps the full address available for %s', (href) => {
    render(<UrlPill href={href} />);
    fireEvent.click(screen.getByRole('button', { name: 'Show full address for example.org' }));
    expect(screen.getByText(href)).toBeTruthy();
  });

  it('R2: shortens only the path and keeps the label, icon and site together', () => {
    const href = 'https://docs.example.org/field-notes/winter/shorebirds?year=2025#counts';
    const { rerender } = render(<UrlPill href={href} label="Counts" icon={<span>✦</span>} />);
    const link = screen.getByRole('link', { name: `Counts ${href}` });
    expect(link.textContent).toContain('✦');
    expect(link.textContent).toContain('Counts');
    expect(link.textContent).toContain('docs.example.org/field-notes');
    expect(link.textContent).not.toContain('?year');
    rerender(<UrlPill href={href} variant="site" />);
    expect(screen.getByRole('link').textContent).toBe('docs.example.org');
  });

  it('R2: reveals and hides the complete address without following the link', () => {
    const href = 'https://example.org/library/collections/photographs?sort=date#coast';
    render(<UrlPill href={href} variant="site" />);
    const toggle = screen.getByRole('button', { name: 'Show full address for example.org' });
    expect(screen.queryByText(href)).toBeNull();
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByText(href).closest('a')).toBeNull();
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByText(href)).toBeNull();
  });
});
