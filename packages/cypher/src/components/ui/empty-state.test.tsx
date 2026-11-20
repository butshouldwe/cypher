import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EmptyState } from './empty-state';

describe('EmptyState', () => {
  it('renders the status, the title as a heading, and the description', () => {
    render(<EmptyState status="Status: composing" title="Nothing yet." description="By design." />);
    expect(screen.getByRole('heading', { name: 'Nothing yet.' })).toBeDefined();
    expect(screen.getByText('Status: composing')).toBeDefined();
    expect(screen.getByText('By design.')).toBeDefined();
  });

  it('marks the ghost watermark aria-hidden and shows it by default', () => {
    render(<EmptyState title="Nothing yet." />);
    const ghost = screen.getByText('?');
    expect(ghost.getAttribute('aria-hidden')).toBe('true');
  });

  it('omits the ghost when ghost={false}', () => {
    render(<EmptyState ghost={false} title="Nothing yet." />);
    expect(screen.queryByText('?')).toBeNull();
  });

  it('exposes a labelled, keyboard-reachable next move that fires', () => {
    const onClick = vi.fn();
    render(
      <EmptyState
        title="No matching records."
        actions={<button onClick={onClick}>Clear filters</button>}
      />,
    );
    const cta = screen.getByRole('button', { name: 'Clear filters' });
    cta.focus();
    expect(document.activeElement).toBe(cta);
    fireEvent.click(cta);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
