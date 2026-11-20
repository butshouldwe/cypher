import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { List } from './list';

describe('List', () => {
  it('renders one listitem per item', () => {
    render(<List items={['a', 'b', 'c']} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('renders a dash glyph for the default marker', () => {
    render(<List items={['only']} />);
    expect(screen.getByRole('list').tagName).toBe('UL');
    expect(screen.getByText('—')).toBeDefined();
  });

  it('renders a check glyph on a ul', () => {
    render(<List marker="check" items={['Sources verified']} />);
    expect(screen.getByRole('list').tagName).toBe('UL');
    expect(screen.getByText('✓')).toBeDefined();
  });

  it('renders a flag glyph on a ul', () => {
    render(<List marker="flag" items={['Benchmark mismatch']} />);
    expect(screen.getByRole('list').tagName).toBe('UL');
    expect(screen.getByText('⚑')).toBeDefined();
  });

  it('numbers items with zero-padded plates on an ol', () => {
    render(<List marker="number" items={['a', 'b']} />);
    expect(screen.getByRole('list').tagName).toBe('OL');
    expect(screen.getByText('01')).toBeDefined();
    expect(screen.getByText('02')).toBeDefined();
  });

  it('marks every glyph decorative so screen readers read only the item text', () => {
    const { container } = render(<List marker="check" items={['x', 'y']} />);
    const glyphs = container.querySelectorAll('li > span[aria-hidden="true"]');
    expect(glyphs).toHaveLength(2);
  });

  it('lets long unbreakable items wrap instead of overflowing', () => {
    const { container } = render(
      <List items={['https://example.com/a/very/long/unbreakable/token']} />,
    );
    const text = container.querySelector('li > span:last-child') as HTMLElement;
    expect(text.className).toContain('break-words');
  });

  it('supports a nested list passed as an item', () => {
    render(
      <List
        items={['Parent claim', <List key="n" marker="check" items={['Nested evidence']} />]}
      />,
    );
    expect(screen.getAllByRole('list')).toHaveLength(2);
    expect(screen.getByText('Nested evidence')).toBeDefined();
  });

  it('merges a caller className onto the list element', () => {
    render(<List className="mt-12" items={['a']} />);
    expect(screen.getByRole('list').className).toContain('mt-12');
  });
});
