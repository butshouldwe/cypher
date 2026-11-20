import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Link } from './link';

describe('Link', () => {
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
