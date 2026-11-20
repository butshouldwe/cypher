// TODO(token): allow 44px — fixture and contract values have no semantic token equivalent.
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from './pagination';

describe('Pagination', () => {
  it('marks the current page and pages through', () => {
    const onPageChange = vi.fn<(page: number) => void>();
    render(<Pagination page={7} pageCount={24} onPageChange={onPageChange} />);
    expect(screen.getByRole('button', { name: 'Page 7' }).getAttribute('aria-current')).toBe(
      'page',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(onPageChange).toHaveBeenCalledWith(8);
  });

  it('collapses long ranges with ellipses and disables previous at the first page', () => {
    render(<Pagination page={1} pageCount={24} />);
    expect(screen.getAllByText('…').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: 'Previous page' }).hasAttribute('disabled')).toBe(
      true,
    );
    expect(screen.getByRole('button', { name: 'Next page' }).hasAttribute('disabled')).toBe(false);
  });

  it('disables next at the last page while previous stays active', () => {
    render(<Pagination page={24} pageCount={24} />);
    expect(screen.getByRole('button', { name: 'Next page' }).hasAttribute('disabled')).toBe(true);
    expect(screen.getByRole('button', { name: 'Previous page' }).hasAttribute('disabled')).toBe(
      false,
    );
  });

  it('shows every page with no ellipsis when the range is short', () => {
    render(<Pagination page={1} pageCount={3} />);
    expect(screen.queryByText('…')).toBeNull();
    expect(screen.getByRole('button', { name: 'Page 1' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Page 2' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Page 3' })).toBeTruthy();
  });

  it('windows a mid-range page between the first and last with two ellipses', () => {
    render(<Pagination page={12} pageCount={24} />);
    expect(screen.getByRole('button', { name: 'Page 1' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Page 24' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Page 12' }).getAttribute('aria-current')).toBe(
      'page',
    );
    expect(screen.getAllByText('…')).toHaveLength(2);
  });

  it('gives every control the 44px tap-target floor', () => {
    render(<Pagination page={7} pageCount={24} />);
    for (const name of ['Previous page', 'Next page', 'Page 7']) {
      const el = screen.getByRole('button', { name });
      expect(el.className).toContain('min-h-[var(--cy-target-min)]');
      expect(el.className).toContain('min-w-[var(--cy-target-min)]');
    }
  });
});
