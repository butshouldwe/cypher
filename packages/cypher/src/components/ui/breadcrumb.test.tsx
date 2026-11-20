import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Breadcrumb } from './breadcrumb';

const longTrail = [
  { label: 'Home', href: '#' },
  { label: 'Products', href: '#' },
  { label: 'Category', href: '#' },
  { label: 'Subcategory', href: '#' },
  { label: 'Item' },
];

describe('Breadcrumb', () => {
  it('exposes a labelled landmark wrapping an ordered list', () => {
    const { container } = render(<Breadcrumb items={longTrail} />);
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' })).toBeDefined();
    expect(container.querySelector('nav > ol')).not.toBeNull();
  });

  it('marks only the last item as the current page, and never links it', () => {
    render(<Breadcrumb items={[{ label: 'Ledger', href: '#' }, { label: 'ADR-013' }]} />);
    const current = screen.getByText('ADR-013');
    expect(current.getAttribute('aria-current')).toBe('page');
    expect(current.tagName).toBe('SPAN');
    expect(screen.queryByRole('link', { name: 'ADR-013' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Ledger' })).toBeDefined();
  });

  it('renders the whole trail without dropping ancestors (wraps, never collapses)', () => {
    const { container } = render(<Breadcrumb items={longTrail} />);
    for (const { label } of longTrail) {
      expect(screen.getByText(label)).toBeDefined();
    }
    // one separator between each pair, and never a leading separator
    expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(screen.getAllByText('/')).toHaveLength(longTrail.length - 1);
  });

  it('keeps separators out of the accessibility tree', () => {
    render(<Breadcrumb items={longTrail} />);
    for (const sep of screen.getAllByText('/')) {
      expect(sep.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('handles a single item: current page, no link, no separator', () => {
    render(<Breadcrumb items={[{ label: 'Ledger' }]} />);
    const only = screen.getByText('Ledger');
    expect(only.getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByText('/')).toBeNull();
  });

  it('never falsely marks a mid-trail item without href as current', () => {
    const { container } = render(
      <Breadcrumb
        items={[{ label: 'Ledger', href: '#' }, { label: 'Orphan' }, { label: 'ADR-013' }]}
      />,
    );
    expect(screen.getByText('Orphan').getAttribute('aria-current')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Orphan' })).toBeNull();
    expect(container.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
    expect(screen.getByText('ADR-013').getAttribute('aria-current')).toBe('page');
  });

  it('honors a custom separator glyph and keeps it decorative', () => {
    render(
      <Breadcrumb separator="›" items={[{ label: 'Ledger', href: '#' }, { label: 'ADR-013' }]} />,
    );
    const sep = screen.getByText('›');
    expect(sep.getAttribute('aria-hidden')).toBe('true');
  });
});
